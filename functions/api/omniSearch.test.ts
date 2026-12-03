import assert from "node:assert/strict";
import test from "node:test";
import { detectOmniSearchType, omniSearch } from "./omniSearch.ts";
import { fetchWithTimeout } from "./providerHttp.ts";

test("detectOmniSearchType identifies email, IP, domain, and general web queries", () => {
  assert.deepEqual(detectOmniSearchType("User@Example.COM"), {
    ok: true,
    detectedType: "email",
    normalizedQuery: "user@example.com",
  });
  assert.deepEqual(detectOmniSearchType("8.8.8.8"), {
    ok: true,
    detectedType: "ip",
    normalizedQuery: "8.8.8.8",
  });
  assert.deepEqual(detectOmniSearchType("2001:4860:4860::8888"), {
    ok: true,
    detectedType: "ip",
    normalizedQuery: "2001:4860:4860::8888",
  });
  assert.deepEqual(detectOmniSearchType("Sub.Example.COM"), {
    ok: true,
    detectedType: "domain",
    normalizedQuery: "sub.example.com",
  });
  assert.deepEqual(detectOmniSearchType("latest Cloudflare Workers release"), {
    ok: true,
    detectedType: "web",
    normalizedQuery: "latest Cloudflare Workers release",
  });

  assert.equal(detectOmniSearchType("not-an-ip", "ip").ok, false);
  assert.equal(detectOmniSearchType("not-an-email", "email").ok, false);
  assert.equal(detectOmniSearchType("not a domain", "domain").ok, false);
  assert.equal(detectOmniSearchType("   ", "auto").ok, false);
});

test("omniSearch uses Tavily primarily and falls back to Serper.dev when Tavily fails", async () => {
  const calls: string[] = [];
  const primaryFetch: typeof fetch = async (input, init) => {
    calls.push(String(input));
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    assert.equal(body.api_key, "tavily-secret");
    return Response.json({
      answer: "Primary answer",
      results: [
        { title: "HTTPS Result", url: "https://developers.cloudflare.com/workers/", content: "Docs", score: 0.9 },
        { title: "Insecure Result", url: "http://insecure.example/", content: "Filtered", score: 0.5 },
      ],
    });
  };
  const primary = await omniSearch("Cloudflare Workers news", "auto", {
    TAVILY_API_KEY: "tavily-secret",
    SERPER_API_KEY: "serper-secret",
  }, primaryFetch);
  assert.equal(primary.ok, true);
  if (primary.ok && primary.detectedType === "web") {
    assert.equal(primary.fallbackUsed, false);
    assert.deepEqual(primary.sourcesUsed, ["tavily"]);
    assert.equal(primary.data.provider, "tavily");
    assert.equal(primary.data.results.length, 1);
    assert.equal(primary.data.results[0].url, "https://developers.cloudflare.com/workers/");
  }

  const fallbackCalls: string[] = [];
  const fallbackFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    fallbackCalls.push(url);
    if (url === "https://api.tavily.com/search") {
      return new Response("Rate limit", { status: 429 });
    }
    assert.equal(url, "https://google.serper.dev/search");
    assert.equal(new Headers(init?.headers).get("X-API-KEY"), "serper-secret");
    return Response.json({
      answerBox: { answer: "Fallback answer" },
      organic: [
        { title: "Serper Source", link: "https://example.org/news", snippet: "Fallback snippet" },
        { title: "HTTP Source", link: "http://example.org/bad", snippet: "Should filter" },
      ],
    });
  };
  const fallback = await omniSearch("Cloudflare Workers news", "web", {
    TAVILY_API_KEY: "tavily-secret",
    SERPER_API_KEY: "serper-secret",
  }, fallbackFetch);
  assert.equal(fallback.ok, true);
  assert.deepEqual(fallbackCalls, ["https://api.tavily.com/search", "https://google.serper.dev/search"]);
  if (fallback.ok && fallback.detectedType === "web") {
    assert.equal(fallback.fallbackUsed, true);
    assert.deepEqual(fallback.sourcesUsed, ["serper"]);
    assert.equal(fallback.data.provider, "serper");
    assert.equal(fallback.data.answer, "Fallback answer");
    assert.equal(fallback.data.results.length, 1);
  }
});

test("omniSearch routes IP queries to InternetDB and falls back to Netlas on error", async () => {
  const internetDbFetch: typeof fetch = async (input) => {
    assert.equal(String(input), "https://internetdb.shodan.io/1.1.1.1");
    return Response.json({
      ip: "1.1.1.1",
      ports: [53, 80, 443],
      hostnames: ["one.one.one.one"],
      cpes: ["cpe:/a:cloudflare:dns"],
      vulns: ["CVE-2024-0001"],
      tags: ["cdn"],
    });
  };
  const ipResult = await omniSearch("1.1.1.1", "auto", {}, internetDbFetch);
  assert.equal(ipResult.ok, true);
  if (ipResult.ok && ipResult.detectedType === "ip") {
    assert.equal(ipResult.fallbackUsed, false);
    assert.deepEqual(ipResult.sourcesUsed, ["internetdb"]);
    assert.deepEqual(ipResult.data.ports, [53, 80, 443]);
    assert.deepEqual(ipResult.data.vulns, ["CVE-2024-0001"]);
  }

  const netlasFallbackFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.startsWith("https://internetdb.shodan.io/")) {
      return new Response("Upstream error", { status: 502 });
    }
    assert.equal(url, "https://app.netlas.io/api/host/8.8.8.8/");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer netlas-secret");
    return Response.json({
      ports: [53, 443],
      domains: ["dns.google"],
      whois: { isp: "Google LLC", country: "US", org: "Google" },
    });
  };
  const fallbackIp = await omniSearch("8.8.8.8", "auto", { NETLAS_API_KEY: "netlas-secret" }, netlasFallbackFetch);
  assert.equal(fallbackIp.ok, true);
  if (fallbackIp.ok && fallbackIp.detectedType === "ip") {
    assert.equal(fallbackIp.fallbackUsed, true);
    assert.deepEqual(fallbackIp.sourcesUsed, ["netlas"]);
    assert.deepEqual(fallbackIp.data.ports, [53, 443]);
    assert.equal(fallbackIp.data.netlas?.isp, "Google LLC");
  }
});

test("omniSearch queries crt.sh and AlienVault OTX for domains with Netlas fallback", async () => {
  const domainFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url === "https://crt.sh/?q=example.com&output=json") {
      return Response.json([
        { name_value: "*.api.example.com\nwww.example.com" },
        { name_value: "www.example.com\nother.org" },
      ]);
    }
    if (url === "https://otx.alienvault.com/api/v1/indicators/domain/example.com/general") {
      return Response.json({
        alexa: "https://alexa.com/siteinfo/example.com",
        pulse_info: {
          count: 1,
          pulses: [{
            id: "pulse-1",
            name: "Example Threat Pulse",
            description: "Tracked domain activity",
            tags: ["phishing"],
            adversary: "ActorX",
            malware_families: ["MalwareY"],
            created: "2026-01-01T00:00:00",
          }],
        },
      });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };
  const result = await omniSearch("example.com", "auto", {}, domainFetch);
  assert.equal(result.ok, true);
  if (result.ok && result.detectedType === "domain") {
    assert.deepEqual(result.sourcesUsed, ["crt.sh", "alienvault_otx"]);
    assert.equal(result.fallbackUsed, false);
    assert.deepEqual(result.data.subdomains, ["api.example.com", "www.example.com"]);
    assert.equal(result.data.totalCertificates, 2);
    assert.equal(result.data.threatIntel?.pulseCount, 1);
    assert.equal(result.data.threatIntel?.pulses[0].adversary, "ActorX");
  }

  const netlasDomainFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const { hostname } = new URL(url);
    if (hostname === "crt.sh" || hostname === "otx.alienvault.com") {
      return new Response("Unavailable", { status: 503 });
    }
    assert.equal(url, "https://app.netlas.io/api/host/example.com/");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer netlas-secret");
    return Response.json({ ports: [80, 443], domains: ["example.com"] });
  };
  const fallbackDomain = await omniSearch("example.com", "domain", { NETLAS_API_KEY: "netlas-secret" }, netlasDomainFetch);
  assert.equal(fallbackDomain.ok, true);
  if (fallbackDomain.ok && fallbackDomain.detectedType === "domain") {
    assert.equal(fallbackDomain.fallbackUsed, true);
    assert.deepEqual(fallbackDomain.sourcesUsed, ["netlas"]);
    assert.deepEqual(fallbackDomain.data.netlas?.ports, [80, 443]);
  }
});

test("omniSearch checks BreachDirectory for email leaks without exposing plaintext passwords or secrets", async () => {
  const missingKey = await omniSearch("alice@example.com", "auto", {});
  assert.equal(missingKey.ok, false);
  if (!missingKey.ok) {
    assert.equal(missingKey.error.code, "LEAK_CHECK_NOT_CONFIGURED");
  }

  const leakFetch: typeof fetch = async (input, init) => {
    assert.equal(String(input), "https://breachdirectory.p.rapidapi.com/?func=auto&term=alice%40example.com");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("X-RapidAPI-Key"), "rapid-secret-key");
    assert.equal(headers.get("X-RapidAPI-Host"), "breachdirectory.p.rapidapi.com");
    return Response.json({
      success: true,
      found: 1,
      result: [{
        sources: ["ExampleBreach"],
        password: "super-sensitive-plaintext-pw",
        sha1: "5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8",
      }],
    });
  };
  const result = await omniSearch("alice@example.com", "auto", {
    BREACH_DIRECTORY_API_KEY: "rapid-secret-key",
  }, leakFetch);
  assert.equal(result.ok, true);
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("rapid-secret-key"), false);
  assert.equal(serialized.includes("super-sensitive-plaintext-pw"), false);
  if (result.ok && result.detectedType === "email") {
    assert.equal(result.data.found, 1);
    assert.deepEqual(result.data.breachedSources, ["ExampleBreach"]);
    assert.deepEqual(result.data.entries, [{
      sources: ["ExampleBreach"],
      hasPassword: true,
      hasHash: true,
    }]);
  }
});

test("omniSearch handles invalid types, missing web keys, Serper knowledgeGraph fallback, and provider outages", async () => {
  const badType = await omniSearch("hello", "unknown" as "auto");
  assert.equal(badType.ok, false);
  if (!badType.ok) assert.equal(badType.error.code, "INVALID_OMNI_TYPE");

  const emptyQuery = await omniSearch("   ", "auto");
  assert.equal(emptyQuery.ok, false);
  if (!emptyQuery.ok) assert.equal(emptyQuery.error.code, "INVALID_OMNI_QUERY");

  const noWebKeys = await omniSearch("latest tech news", "web", {});
  assert.equal(noWebKeys.ok, false);
  if (!noWebKeys.ok) assert.equal(noWebKeys.error.code, "WEB_SEARCH_NOT_CONFIGURED");

  const serperKnowledgeFetch: typeof fetch = async (input) => {
    assert.equal(String(input), "https://google.serper.dev/search");
    return Response.json({
      knowledgeGraph: { description: "Cloudflare Workers runs serverless JS." },
      organic: [{ title: "CF", link: "https://cloudflare.com/", snippet: "Edge compute" }],
    });
  };
  const serperOnly = await omniSearch("what is cloudflare workers", "auto", { SERPER_API_KEY: "s-key" }, serperKnowledgeFetch);
  assert.equal(serperOnly.ok, true);
  if (serperOnly.ok && serperOnly.detectedType === "web") {
    assert.equal(serperOnly.fallbackUsed, false);
    assert.equal(serperOnly.data.answer, "Cloudflare Workers runs serverless JS.");
  }

  const failingWebFetch: typeof fetch = async () => new Response("error", { status: 500 });
  const bothWebFailed = await omniSearch("query", "web", {
    TAVILY_API_KEY: "t-key",
    SERPER_API_KEY: "s-key",
  }, failingWebFetch);
  assert.equal(bothWebFailed.ok, false);
  if (!bothWebFailed.ok) {
    assert.equal(bothWebFailed.error.code, "WEB_SEARCH_FAILED");
    assert.equal(bothWebFailed.fallbackUsed, true);
  }
});

test("omniSearch covers IP 404/outage, partial domain OSINT, and BreachDirectory error branches", async () => {
  const notFoundFetch: typeof fetch = async () => new Response("Not Found", { status: 404 });
  const ipClean = await omniSearch("192.0.2.1", "ip", {}, notFoundFetch);
  assert.equal(ipClean.ok, true);
  if (ipClean.ok && ipClean.detectedType === "ip") {
    assert.equal(ipClean.data.found, false);
    assert.deepEqual(ipClean.data.ports, []);
  }

  const netlasOn404Fetch: typeof fetch = async (input) => {
    const { hostname } = new URL(String(input));
    if (hostname === "internetdb.shodan.io") return new Response("Not Found", { status: 404 });
    return Response.json({ ports: [443], domains: ["host.example"], geo: { country: "DE" }, asn: { name: "AS123" } });
  };
  const ipNetlas = await omniSearch("192.0.2.2", "ip", { NETLAS_API_KEY: "n-key" }, netlasOn404Fetch);
  assert.equal(ipNetlas.ok, true);
  if (ipNetlas.ok && ipNetlas.detectedType === "ip") {
    assert.equal(ipNetlas.fallbackUsed, true);
    assert.equal(ipNetlas.data.netlas?.country, "DE");
    assert.equal(ipNetlas.data.netlas?.organization, "AS123");
  }

  const ipOutageFetch: typeof fetch = async () => { throw new Error("network down"); };
  const ipOutage = await omniSearch("8.8.4.4", "ip", { NETLAS_API_KEY: "n-key" }, ipOutageFetch);
  assert.equal(ipOutage.ok, false);
  if (!ipOutage.ok) assert.equal(ipOutage.error.code, "IP_OSINT_UNAVAILABLE");

  const partialDomainFetch: typeof fetch = async (input) => {
    const { hostname } = new URL(String(input));
    if (hostname === "crt.sh") return Response.json({ unexpected: true });
    return Response.json({
      pulse_info: {
        count: 1,
        pulses: [{ id: "p1", name: "Pulse", malware_families: [{ display_name: "AgentTesla" }] }],
      },
    });
  };
  const partialDomain = await omniSearch("example.org", "domain", {}, partialDomainFetch);
  assert.equal(partialDomain.ok, true);
  if (partialDomain.ok && partialDomain.detectedType === "domain") {
    assert.deepEqual(partialDomain.sourcesUsed, ["alienvault_otx"]);
    assert.equal(partialDomain.data.threatIntel?.pulses[0].malwareFamilies[0], "AgentTesla");
  }

  const allDomainFailFetch: typeof fetch = async () => new Response("bad", { status: 503 });
  const domainOutage = await omniSearch("example.org", "domain", { NETLAS_API_KEY: "n-key" }, allDomainFailFetch);
  assert.equal(domainOutage.ok, false);
  if (!domainOutage.ok) assert.equal(domainOutage.error.code, "DOMAIN_OSINT_UNAVAILABLE");

  const leakHttpErr = await omniSearch("a@example.com", "email", { BREACH_DIRECTORY_API_KEY: "b-key" }, async () => new Response("err", { status: 502 }));
  assert.equal(leakHttpErr.ok, false);
  if (!leakHttpErr.ok) assert.equal(leakHttpErr.error.code, "LEAK_CHECK_PROVIDER_ERROR");

  const leakNetErr = await omniSearch("a@example.com", "email", { BREACH_DIRECTORY_API_KEY: "b-key" }, async () => { throw new Error("timeout"); });
  assert.equal(leakNetErr.ok, false);
  if (!leakNetErr.ok) assert.equal(leakNetErr.error.code, "LEAK_CHECK_UNAVAILABLE");
});

/**
 * Returns headers immediately but never finishes the body. Without a body-read
 * timeout the Worker would wait indefinitely, so these responses are the exact
 * regression that PR #161 must prevent.
 */
function hangingResponse(signal: AbortSignal | null | undefined, status = 200): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const fail = () => controller.error(new DOMException("Aborted", "AbortError"));
      if (signal?.aborted) fail();
      else signal?.addEventListener("abort", fail, { once: true });
    },
  });
  return new Response(stream, { status, headers: { "Content-Type": "application/json" } });
}

function warningText(result: { warnings?: string[] }): string {
  return (result.warnings ?? []).join(" ");
}

test("Tavily response body timeout is enforced and Serper fallback succeeds", async () => {
  const calls: string[] = [];
  const result = await omniSearch("latest news", "web", {
    TAVILY_API_KEY: "tavily-secret",
    SERPER_API_KEY: "serper-secret",
  }, async (input, init) => {
    calls.push(String(input));
    if (String(input) === "https://api.tavily.com/search") return hangingResponse(init?.signal);
    return Response.json({ organic: [{ title: "Fallback", link: "https://example.com/news", snippet: "ok" }] });
  }, { timeoutMs: 25 });

  assert.deepEqual(calls, ["https://api.tavily.com/search", "https://google.serper.dev/search"]);
  assert.equal(result.ok, true);
  if (result.ok && result.detectedType === "web") {
    assert.equal(result.data.provider, "serper");
    assert.equal(result.fallbackUsed, true);
    assert.match(warningText(result), /Tavily request timed out after 25 ms/);
  }
});

test("Serper response body timeout fails safely when Tavily is not configured", async () => {
  const result = await omniSearch("latest news", "web", { SERPER_API_KEY: "serper-secret" }, async (_input, init) => {
    return hangingResponse(init?.signal);
  }, { timeoutMs: 25 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, "WEB_SEARCH_FAILED");
    assert.match(warningText(result), /Serper request timed out after 25 ms/);
  }
});

test("InternetDB body timeout is reported without crashing the IP route", async () => {
  const result = await omniSearch("192.0.2.10", "ip", {}, async (_input, init) => {
    return hangingResponse(init?.signal);
  }, { timeoutMs: 25 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, "IP_OSINT_UNAVAILABLE");
    assert.match(warningText(result), /InternetDB request timed out after 25 ms/);
  }
});

test("Netlas body timeout is enforced after InternetDB fails", async () => {
  const result = await omniSearch("192.0.2.11", "ip", { NETLAS_API_KEY: "netlas-secret" }, async (input, init) => {
    if (String(input).startsWith("https://internetdb.shodan.io/")) {
      return new Response("upstream error", { status: 502 });
    }
    return hangingResponse(init?.signal);
  }, { timeoutMs: 25 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, "IP_OSINT_UNAVAILABLE");
    assert.equal(result.fallbackUsed, true);
    assert.match(warningText(result), /Netlas request timed out after 25 ms/);
  }
});

test("crt.sh body timeout still returns partial domain data from AlienVault OTX", async () => {
  const result = await omniSearch("example.com", "domain", {}, async (input, init) => {
    if (new URL(String(input)).hostname === "crt.sh") return hangingResponse(init?.signal);
    return Response.json({ pulse_info: { count: 0, pulses: [] } });
  }, { timeoutMs: 25 });

  assert.equal(result.ok, true);
  if (result.ok && result.detectedType === "domain") {
    assert.deepEqual(result.sourcesUsed, ["alienvault_otx"]);
    assert.equal(result.data.threatIntel?.pulseCount, 0);
    assert.match(warningText(result), /crt\.sh request timed out after 25 ms/);
  }
});

test("AlienVault OTX body timeout still returns partial domain data from crt.sh", async () => {
  const result = await omniSearch("example.com", "domain", {}, async (input, init) => {
    if (new URL(String(input)).hostname === "otx.alienvault.com") return hangingResponse(init?.signal);
    return Response.json([{ name_value: "www.example.com" }]);
  }, { timeoutMs: 25 });

  assert.equal(result.ok, true);
  if (result.ok && result.detectedType === "domain") {
    assert.deepEqual(result.sourcesUsed, ["crt.sh"]);
    assert.deepEqual(result.data.subdomains, ["www.example.com"]);
    assert.match(warningText(result), /AlienVault OTX request timed out after 25 ms/);
  }
});

test("BreachDirectory body timeout returns a dedicated timeout error", async () => {
  const result = await omniSearch("alice@example.com", "email", {
    BREACH_DIRECTORY_API_KEY: "rapid-secret-key",
  }, async (_input, init) => {
    return hangingResponse(init?.signal);
  }, { timeoutMs: 25 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, "LEAK_CHECK_TIMEOUT");
    assert.match(result.error.message, /timed out/);
  }
  assert.equal(JSON.stringify(result).includes("rapid-secret-key"), false);
});

test("invalid JSON and empty provider bodies fall back instead of crashing", async () => {
  const invalidJson = await omniSearch("news", "web", {
    TAVILY_API_KEY: "tavily-secret",
    SERPER_API_KEY: "serper-secret",
  }, async (input) => {
    if (String(input) === "https://api.tavily.com/search") return new Response("{not-json", { status: 200 });
    return Response.json({ organic: [{ title: "Fallback", link: "https://example.com", snippet: "ok" }] });
  });

  assert.equal(invalidJson.ok, true);
  if (invalidJson.ok && invalidJson.detectedType === "web") {
    assert.equal(invalidJson.data.provider, "serper");
    assert.match(warningText(invalidJson), /Tavily returned invalid JSON/);
  }

  const emptyBody = await omniSearch("news", "web", {
    TAVILY_API_KEY: "tavily-secret",
    SERPER_API_KEY: "serper-secret",
  }, async (input) => {
    if (String(input) === "https://api.tavily.com/search") return new Response("", { status: 200 });
    return Response.json({ organic: [{ title: "Fallback", link: "https://example.com", snippet: "ok" }] });
  });

  assert.equal(emptyBody.ok, true);
  if (emptyBody.ok && emptyBody.detectedType === "web") {
    assert.equal(emptyBody.data.provider, "serper");
    assert.match(warningText(emptyBody), /Tavily returned an empty body/);
  }
});

test("provider HTTP helper preserves null-body statuses without throwing", async () => {
  const response = await fetchWithTimeout(
    async () => new Response(null, { status: 204 }),
    "https://provider.test",
    {},
    "Probe",
    1000,
  );
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
});
