import assert from "node:assert/strict";
import { test } from "node:test";
import {
  OPENROUTER_FALLBACK_MODELS,
  OPENROUTER_FREE_MODELS,
  OPENROUTER_FREE_ROUTER,
  RETIRED_OPENROUTER_MODEL_IDS,
} from "./openrouterModels.ts";

test("free router and every fallback model id is well formed", () => {
  assert.equal(OPENROUTER_FREE_ROUTER, "openrouter/free");
  assert.ok(OPENROUTER_FREE_MODELS.length > 0);
  for (const model of OPENROUTER_FREE_MODELS) {
    // OpenRouter free model IDs are `vendor/model` and end with `:free`.
    assert.match(model, /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*:free$/);
  }
});

test("fallback chain has no duplicates and starts with the free router", () => {
  assert.equal(OPENROUTER_FALLBACK_MODELS[0], OPENROUTER_FREE_ROUTER);
  assert.equal(
    new Set(OPENROUTER_FALLBACK_MODELS).size,
    OPENROUTER_FALLBACK_MODELS.length,
  );
});

test("retired catalog IDs never return to the fallback chain", () => {
  const active = new Set<string>(OPENROUTER_FALLBACK_MODELS);
  for (const retired of RETIRED_OPENROUTER_MODEL_IDS) {
    assert.ok(
      !active.has(retired),
      `${retired} was removed from the OpenRouter catalog but is listed again; replace it with a live :free model ID.`,
    );
  }
});

test("retired list documents only ids that are absent from the catalog snapshot", () => {
  // Guards the regression test itself: the retired list must not contain an ID
  // that is currently an intended fallback.
  for (const retired of RETIRED_OPENROUTER_MODEL_IDS) {
    assert.ok(!(OPENROUTER_FREE_MODELS as readonly string[]).includes(retired));
  }
});
