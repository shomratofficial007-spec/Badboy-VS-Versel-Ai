/**
 * Shared provider HTTP helpers. Keeping the timeout lifecycle in one module
 * guarantees that every adapter reads response bodies inside the same deadline
 * and reports provider failures with the same typed errors.
 */

export const REQUEST_TIMEOUT_MS = 10_000;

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

  constructor(provider: string, reason: "invalid JSON" | "an empty body" | "an unexpected payload") {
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

/**
 * Fetch a provider response and drain its body inside the same timeout window.
 * The timer is only cleared once the complete body has been read, so slow or
 * misleading `Content-Length` headers cannot keep the Worker waiting after
 * headers arrive. Aborts are converted to a typed ProviderTimeoutError.
 */
export async function fetchWithTimeout(
  fetcher: typeof fetch,
  input: RequestInfo | URL,
  init: RequestInit = {},
  provider = "Provider",
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetcher(input, { ...init, signal: controller.signal });
    const body = await response.arrayBuffer();
    return new Response(NULL_BODY_STATUS.has(response.status) ? null : body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } catch (error) {
    if (timedOut || isAbortError(error)) {
      throw new ProviderTimeoutError(provider, timeoutMs);
    }
    throw error;
  } finally {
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
