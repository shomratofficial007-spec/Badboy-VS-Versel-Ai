/**
 * Shared provider HTTP helpers. Keeping the timeout lifecycle in one module
 * guarantees that every adapter reads response bodies inside the same deadline
 * and reports provider failures with the same typed errors.
 */

export const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Provider responses are parsed in memory. A slow or hostile upstream must not
 * be able to exhaust the Worker's 128 MB isolate (crt.sh, for example, can
 * return many megabytes of certificate JSON for a large domain).
 */
export const MAX_PROVIDER_BODY_BYTES = 10 * 1024 * 1024;

const NULL_BODY_STATUS = new Set([101, 204, 205, 304]);

/** Raised when a provider exchange exceeds its full-request deadline. */
export class ProviderTimeoutError extends Error {
  readonly provider: string;
  readonly timeoutMs: number;

  constructor(provider: string, timeoutMs: number) {
    super(`${provider} request timed out after ${timeoutMs} ms.`);
    this.name = "ProviderTimeoutError";
    this.provider = provider;
    this.timeoutMs = timeoutMs;
  }
}

/** Raised when a provider response cannot be parsed or has the wrong shape. */
export class ProviderResponseError extends Error {
  readonly provider: string;

  constructor(provider: string, reason: "invalid JSON" | "an empty body" | "an unexpected payload" | "an oversized body") {
    super(`${provider} returned ${reason}.`);
    this.name = "ProviderResponseError";
    this.provider = provider;
  }
}

function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = (error as { name?: unknown }).name;
  return name === "AbortError" || name === "TimeoutError";
}

async function readBodyWithLimit(
  response: Response,
  provider: string,
  maxBodyBytes: number,
): Promise<ArrayBuffer | null> {
  if (NULL_BODY_STATUS.has(response.status) || !response.body) return null;

  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) {
    await response.body.cancel().catch(() => undefined);
    throw new ProviderResponseError(provider, "an oversized body");
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBodyBytes) {
        await reader.cancel().catch(() => undefined);
        throw new ProviderResponseError(provider, "an oversized body");
      }
      chunks.push(value);
    }
  } finally {
    try { reader.releaseLock(); } catch { /* already cancelled */ }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer as ArrayBuffer;
}

/**
 * Fetch a provider response and drain its body inside the same timeout window.
 * The timer is only cleared once the complete body has been read, so slow or
 * misleading `Content-Length` headers cannot keep the Worker waiting after
 * headers arrive. Bodies above `maxBodyBytes` fail with a typed error instead
 * of exhausting Worker memory. Aborts are converted to a typed timeout error,
 * and a caller's own abort signal still cancels the upstream request.
 */
export async function fetchWithTimeout(
  fetcher: typeof fetch,
  input: RequestInfo | URL,
  init: RequestInit = {},
  provider = "Provider",
  timeoutMs = REQUEST_TIMEOUT_MS,
  maxBodyBytes = MAX_PROVIDER_BODY_BYTES,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  let externallyAborted = false;
  const externalSignal = init.signal;
  const onExternalAbort = () => {
    externallyAborted = true;
    controller.abort();
  };
  if (externalSignal) {
    if (externalSignal.aborted) {
      externallyAborted = true;
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetcher(input, { ...init, signal: controller.signal });
    const body = await readBodyWithLimit(response, provider, maxBodyBytes);
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } catch (error) {
    if (externallyAborted && !timedOut) throw error;
    if (timedOut || isAbortError(error)) {
      throw new ProviderTimeoutError(provider, timeoutMs);
    }
    throw error;
  } finally {
    externalSignal?.removeEventListener("abort", onExternalAbort);
    clearTimeout(timeout);
  }
}

/** Safely narrow an unknown JSON value to a plain object. */
export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Parse a provider JSON body without leaking parser details into API responses.
 * Empty bodies and invalid JSON become typed ProviderResponseErrors.
 */
export async function readJsonResponse(response: Response, provider: string): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) throw new ProviderResponseError(provider, "an empty body");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ProviderResponseError(provider, "invalid JSON");
  }
}
