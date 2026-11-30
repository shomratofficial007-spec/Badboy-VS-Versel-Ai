import assert from "node:assert/strict";
import test from "node:test";
import {
  MISSING_API_DOMAIN_MESSAGE,
  MissingApiDomainError,
  apiBaseUrl,
  configuredApiDomain,
  resolveApiUrl,
} from "./apiDomain";

test("configuredApiDomain trims input, strips trailing slashes, and rejects blanks", () => {
  assert.equal(configuredApiDomain("  worker.example/  "), "worker.example");
  assert.equal(configuredApiDomain("https://worker.example///"), "https://worker.example");
  assert.equal(configuredApiDomain(""), null);
  assert.equal(configuredApiDomain("   "), null);

  const originalDomain = process.env.EXPO_PUBLIC_DOMAIN;
  delete process.env.EXPO_PUBLIC_DOMAIN;
  try {
    assert.equal(configuredApiDomain(undefined), null);
  } finally {
    if (originalDomain !== undefined) process.env.EXPO_PUBLIC_DOMAIN = originalDomain;
  }
});

test("apiBaseUrl adds https when the scheme is missing and keeps an explicit scheme", () => {
  assert.equal(apiBaseUrl("worker.example"), "https://worker.example");
  assert.equal(apiBaseUrl("https://worker.example/"), "https://worker.example");
  assert.equal(apiBaseUrl("http://127.0.0.1:8787"), "http://127.0.0.1:8787");
});

test("apiBaseUrl fails with an actionable message instead of guessing a deployment", () => {
  assert.throws(
    () => apiBaseUrl(""),
    (error: unknown) =>
      error instanceof MissingApiDomainError && error.message === MISSING_API_DOMAIN_MESSAGE,
  );
  assert.match(MISSING_API_DOMAIN_MESSAGE, /EXPO_PUBLIC_DOMAIN/);
});

test("resolveApiUrl keeps same-origin web requests and uses the configured domain on native", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  try {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { location: { origin: "https://app.example" } },
    });
    assert.equal(resolveApiUrl("/health"), "https://app.example/api/health");

    Object.defineProperty(globalThis, "window", { configurable: true, value: undefined });
    assert.equal(resolveApiUrl("/health", "worker.example"), "https://worker.example/api/health");
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete (globalThis as { window?: unknown }).window;
  }
});
