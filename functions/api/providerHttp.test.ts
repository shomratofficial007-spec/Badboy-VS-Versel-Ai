import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fetchWithTimeout,
  ProviderResponseError,
  ProviderTimeoutError,
} from "./providerHttp.ts";

function responseOfSize(size: number): Response {
  return new Response(new Uint8Array(size), { headers: { "content-type": "application/json" } });
}

test("fetchWithTimeout reads a normal body inside the deadline", async () => {
  const response = await fetchWithTimeout(
    async () => new Response('{"ok":true}', { headers: { "content-type": "application/json" } }),
    "https://provider.example/test",
    {},
    "Test",
    1_000,
    1_024,
  );
  assert.deepEqual(await response.json(), { ok: true });
});

test("fetchWithTimeout rejects a body above the configured limit", async () => {
  await assert.rejects(
    fetchWithTimeout(
      async () => responseOfSize(64),
      "https://provider.example/test",
      {},
      "Test",
      1_000,
      32,
    ),
    (error: unknown) => error instanceof ProviderResponseError && /oversized body/.test(error.message),
  );
});

test("fetchWithTimeout reports a full-request timeout", async () => {
  await assert.rejects(
    fetchWithTimeout(
      async (_input, init) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      }),
      "https://provider.example/test",
      {},
      "Test",
      5,
      1_024,
    ),
    ProviderTimeoutError,
  );
});

test("fetchWithTimeout propagates a caller abort instead of relabeling it as a timeout", async () => {
  const controller = new AbortController();
  const request = fetchWithTimeout(
    async (_input, init) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    }),
    "https://provider.example/test",
    { signal: controller.signal },
    "Test",
    1_000,
    1_024,
  );
  controller.abort();
  await assert.rejects(request, (error: unknown) => !(error instanceof ProviderTimeoutError));
});
