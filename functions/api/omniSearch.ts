/**
 * All-in-One Web Search and OSINT routing adapter for the Cloudflare Worker backend.
 * Provider API keys are read strictly from Worker `env` and never hardcoded.
 */

export type OmniSearchType = "auto" | "web" | "ip" | "domain" | "email";
export type OmniSearchDetectedType = "web" | "ip" | "domain" | "email";

export interface OmniSearchEnv {
  TAVILY_API_KEY?: string;
  SERPER_API_KEY?: string;
  NETLAS_API_KEY?: string;
  BREACH_DIRECTORY_API_KEY?: string;
}

export interface WebSearchResultItem {
  title: string;
  url: string;
  content: string;
  score: number | null;
}

export interface OmniWebData {
  provider: "tavily" | "serper";
  answer: string | null;
  results: WebSearchResultItem[];
  sourceCount: number;
}

export interface OmniNetlasSummary {
  host: string;
  ports: number[];
  domains: string[];
  isp: string | null;
  country: string | null;
  organization: string | null;
}

export interface OmniIpData {
  ip: string;
  found: boolean;
  ports: number[];
  hostnames: string[];
  cpes: string[];
  vulns: string[];
  tags: string[];
  netlas?: OmniNetlasSummary;
  note?: string;
}

export interface OmniDomainData {
  domain: string;
  subdomains: string[];
  totalSubdomains: number;
  totalCertificates: number;
  threatIntel: {
    pulseCount: number;
    pulses: Array<{
      id: string;
      name: string;
      description: string;
      tags: string[];
      adversary: string | null;
      malwareFamilies: string[];
      created: string | null;
    }>;
    alexa: string | null;
    whois: string | null;
  } | null;
  netlas?: OmniNetlasSummary;
}

export interface OmniEmailLeakEntry {
  sources: string[];
  hasPassword: boolean;
  hasHash: boolean;
}

export interface OmniEmailData {
  email: string;
  found: number;
  breachedSources: string[];
  entries: OmniEmailLeakEntry[];
}

export type OmniSearchPayload =
  | {
      ok: true;
      query: string;
      requestedType: OmniSearchType;
      detectedType: "web";
      sourcesUsed: string[];
      fallbackUsed: boolean;
      data: OmniWebData;
      warnings?: string[];
      retrievedAt: string;
    }
  | {
      ok: true;
      query: string;
      requestedType: OmniSearchType;
      detectedType: "ip";
      sourcesUsed: string[];
      fallbackUsed: boolean;
      data: OmniIpData;
      warnings?: string[];
      retrievedAt: string;
    }
  | {
      ok: true;
      query: string;
      requestedType: OmniSearchType;
      detectedType: "domain";
      sourcesUsed: string[];
      fallbackUsed: boolean;
      data: OmniDomainData;
      warnings?: string[];
      retrievedAt: string;
    }
  | {
      ok: true;
      query: string;
      requestedType: OmniSearchType;
      detectedType: "email";
      sourcesUsed: string[];
      fallbackUsed: boolean;
      data: OmniEmailData;
      warnings?: string[];
      retrievedAt: string;
    }
  | {
      ok: false;
      query: string;
      requestedType: OmniSearchType;
      detectedType: OmniSearchDetectedType;
      sourcesUsed: string[];
      fallbackUsed: boolean;
      error: { code: string; message: string };
      warnings?: string[];
      retrievedAt: string;
    };

type Fetcher = typeof fetch;

export const REQUEST_TIMEOUT_MS = 10_000;
const MAX_QUERY_CHARS = 500;
const MAX_WEB_RESULTS = 5;
const MAX_SUBDOMAINS = 100;
const MAX_PULSES = 10;
const MAX_LEAK_ENTRIES = 25;
const NULL_BODY_STATUS = new Set([101, 204, 205, 304]);

export interface OmniSearchOptions {
  /**
   * Upper bound in milliseconds for the complete provider exchange: connection,
   * response headers, and draining the response body. Exposed so tests can
   * exercise the timeout path without waiting for the production default.
   */
  timeoutMs?: number;
}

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

// Non-backtracking regex patterns for IP, email, and domain label checks.
const IPV4_REGEX = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63})+$/;
const DOMAIN_LABEL_REGEX = /^[A-Za-z0-9]{1,63}$|^[A-Za-z0-9][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/;
const DOMAIN_TLD_REGEX = /^[A-Za-z]{2,63}$/;

export function isIpQuery(value: string): boolean {
  if (IPV4_REGEX.test(value)) return true;
  if (!value.includes(":") || /\s/.test(value) || value.length > 45) return false;
  try {
    const parsed = new URL(`http://[${value}]`);
    return parsed.hostname.startsWith("[") && parsed.hostname.endsWith("]");
  } catch {
    return false;
  }
}

export function isEmailQuery(value: string): boolean {
  if (value.length > 254 || !EMAIL_REGEX.test(value)) return false;
  const atIndex = value.indexOf("@");
  if (atIndex <= 0) return false;
  return isDomainQuery(value.slice(atIndex + 1));
}

export function isDomainQuery(value: string): boolean {
  if (value.length < 3 || value.length > 253 || /\s/.test(value) || value.includes("/") || value.includes(":")) {
    return false;
  }
  const normalized = value.endsWith(".") ? value.slice(0, -1) : value;
  const labels = normalized.split(".");
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1];
  if (!DOMAIN_TLD_REGEX.test(tld)) return false;
  return labels.every((label) => DOMAIN_LABEL_REGEX.test(label));
}

export function detectOmniSearchType(
  query: string,
  requestedType: OmniSearchType = "auto",
): { ok: true; detectedType: OmniSearchDetectedType; normalizedQuery: string } | { ok: false; code: string; message: string } {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length > MAX_QUERY_CHARS) {
    return { ok: false, code: "INVALID_OMNI_QUERY", message: "query must contain 1–500 characters." };
  }
  if (requestedType === "auto") {
    if (isEmailQuery(trimmed)) return { ok: true, detectedType: "email", normalizedQuery: trimmed.toLowerCase() };
    if (isIpQuery(trimmed)) return { ok: true, detectedType: "ip", normalizedQuery: trimmed };
    if (isDomainQuery(trimmed)) return { ok: true, detectedType: "domain", normalizedQuery: trimmed.toLowerCase() };
    return { ok: true, detectedType: "web", normalizedQuery: trimmed };
  }
  if (requestedType === "ip") {
    if (!isIpQuery(trimmed)) {
      return { ok: false, code: "INVALID_IP_QUERY", message: "Query must be a valid IPv4 or IPv6 address for type 'ip'." };
    }
    return { ok: true, detectedType: "ip", normalizedQuery: trimmed };
  }
  if (requestedType === "email") {
    if (!isEmailQuery(trimmed)) {
      return { ok: false, code: "INVALID_EMAIL_QUERY", message: "Query must be a valid email address for type 'email'." };
    }
    return { ok: true, detectedType: "email", normalizedQuery: trimmed.toLowerCase() };
  }
  if (requestedType === "domain") {
    if (!isDomainQuery(trimmed)) {
      return { ok: false, code: "INVALID_DOMAIN_QUERY", message: "Query must be a valid domain name for type 'domain'." };
    }
    return { ok: true, detectedType: "domain", normalizedQuery: trimmed.toLowerCase() };
  }
  if (requestedType === "web") {
    return { ok: true, detectedType: "web", normalizedQuery: trimmed };
  }
  return { ok: false, code: "INVALID_OMNI_TYPE", message: "type must be one of auto, web, ip, domain, or email." };
}

function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = (error as { name?: unknown }).name;
  return name === "AbortError" || name === "TimeoutError";
}

function resolveTimeoutMs(options?: OmniSearchOptions): number {
  const value = options?.timeoutMs;
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.min(Math.floor(value), 60_000);
  }
  return REQUEST_TIMEOUT_MS;
}

/**
 * Fetch a provider response and drain its body inside the same timeout window.
 * The timer is only cleared once the complete body has been read, so a slow or
 * lying `Content-Length` cannot keep the Worker waiting after headers arrive.
 */
async function fetchWithTimeout(
  fetcher: Fetcher,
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

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function readJsonResponse(response: Response, provider: string): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) throw new ProviderResponseError(provider, "an empty body");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ProviderResponseError(provider, "invalid JSON");
  }
}

function sanitizeHttpsUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function stringList(value: unknown, limit: number, maxLength = 200): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .slice(0, limit)
    .map((item) => item.trim().slice(0, maxLength));
}

function numberList(value: unknown, limit: number): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is number => typeof item === "number" && Number.isInteger(item) && item >= 0 && item <= 65535)
    .slice(0, limit);
}

async function queryTavily(
  query: string,
  apiKey: string,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniWebData> {
  const response = await fetchWithTimeout(fetcher, "https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "basic",
      max_results: MAX_WEB_RESULTS,
      include_answer: true,
    }),
  }, "Tavily", timeoutMs);
  if (!response.ok) {
    throw new Error(`Tavily returned HTTP ${response.status}.`);
  }
  const payload = asRecord(await readJsonResponse(response, "Tavily"));
  const rawResults = Array.isArray(payload.results) ? payload.results : [];
  const results = rawResults.flatMap((entry) => {
    const item = asRecord(entry);
    const url = sanitizeHttpsUrl(item.url);
    if (!url || typeof item.title !== "string") return [];
    return [{
      title: item.title.slice(0, 240),
      url,
      content: typeof item.content === "string" ? item.content.slice(0, 2000) : "",
      score: typeof item.score === "number" && Number.isFinite(item.score) ? item.score : null,
    }];
  }).slice(0, MAX_WEB_RESULTS);
  return {
    provider: "tavily",
    answer: typeof payload.answer === "string" ? payload.answer.slice(0, 4000) : null,
    results,
    sourceCount: results.length,
  };
}

async function querySerper(
  query: string,
  apiKey: string,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniWebData> {
  const response = await fetchWithTimeout(fetcher, "https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ q: query, num: MAX_WEB_RESULTS }),
  }, "Serper", timeoutMs);
  if (!response.ok) {
    throw new Error(`Serper returned HTTP ${response.status}.`);
  }
  const payload = asRecord(await readJsonResponse(response, "Serper"));
  const answerBox = asRecord(payload.answerBox);
  const knowledgeGraph = asRecord(payload.knowledgeGraph);
  const answerCandidate =
    typeof answerBox.answer === "string"
      ? answerBox.answer
      : typeof answerBox.snippet === "string"
        ? answerBox.snippet
        : typeof knowledgeGraph.description === "string"
          ? knowledgeGraph.description
          : null;
  const rawOrganic = Array.isArray(payload.organic) ? payload.organic : [];
  const results = rawOrganic.flatMap((entry) => {
    const item = asRecord(entry);
    const url = sanitizeHttpsUrl(item.link);
    if (!url || typeof item.title !== "string") return [];
    return [{
      title: item.title.slice(0, 240),
      url,
      content: typeof item.snippet === "string" ? item.snippet.slice(0, 2000) : "",
      score: null,
    }];
  }).slice(0, MAX_WEB_RESULTS);
  return {
    provider: "serper",
    answer: answerCandidate ? answerCandidate.slice(0, 4000) : null,
    results,
    sourceCount: results.length,
  };
}

async function queryNetlasHost(
  host: string,
  apiKey: string,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniNetlasSummary> {
  const response = await fetchWithTimeout(fetcher, `https://app.netlas.io/api/host/${encodeURIComponent(host)}/`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
  }, "Netlas", timeoutMs);
  if (!response.ok) {
    throw new Error(`Netlas returned HTTP ${response.status}.`);
  }
  const payload = asRecord(await readJsonResponse(response, "Netlas"));
  const whois = asRecord(payload.whois);
  const geo = asRecord(payload.geo);
  const asn = asRecord(payload.asn);
  return {
    host,
    ports: numberList(payload.ports, 50),
    domains: stringList(payload.domains, 50, 253),
    isp: typeof whois.isp === "string" ? whois.isp.slice(0, 160) : null,
    country: typeof whois.country === "string"
      ? whois.country.slice(0, 80)
      : typeof geo.country === "string"
        ? geo.country.slice(0, 80)
        : null,
    organization: typeof whois.org === "string"
      ? whois.org.slice(0, 160)
      : typeof asn.name === "string"
        ? asn.name.slice(0, 160)
        : null,
  };
}

async function handleWebSearch(
  query: string,
  requestedType: OmniSearchType,
  env: OmniSearchEnv,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniSearchPayload> {
  const retrievedAt = new Date().toISOString();
  const tavilyKey = env.TAVILY_API_KEY?.trim();
  const serperKey = env.SERPER_API_KEY?.trim();
  const warnings: string[] = [];

  if (!tavilyKey && !serperKey) {
    return {
      ok: false,
      query,
      requestedType,
      detectedType: "web",
      sourcesUsed: [],
      fallbackUsed: false,
      error: {
        code: "WEB_SEARCH_NOT_CONFIGURED",
        message: "Neither TAVILY_API_KEY nor SERPER_API_KEY is configured on the server.",
      },
      retrievedAt,
    };
  }

  if (tavilyKey) {
    try {
      const data = await queryTavily(query, tavilyKey, fetcher, timeoutMs);
      return {
        ok: true,
        query,
        requestedType,
        detectedType: "web",
        sourcesUsed: ["tavily"],
        fallbackUsed: false,
        data,
        retrievedAt,
      };
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "Tavily search failed.");
    }
  }

  if (serperKey) {
    try {
      const data = await querySerper(query, serperKey, fetcher, timeoutMs);
      return {
        ok: true,
        query,
        requestedType,
        detectedType: "web",
        sourcesUsed: ["serper"],
        fallbackUsed: Boolean(tavilyKey),
        data,
        ...(warnings.length ? { warnings } : {}),
        retrievedAt,
      };
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "Serper search failed.");
    }
  }

  return {
    ok: false,
    query,
    requestedType,
    detectedType: "web",
    sourcesUsed: [],
    fallbackUsed: Boolean(tavilyKey && serperKey),
    error: {
      code: "WEB_SEARCH_FAILED",
      message: "Web search providers failed or are temporarily unavailable.",
    },
    ...(warnings.length ? { warnings } : {}),
    retrievedAt,
  };
}

async function handleIpLookup(
  ip: string,
  requestedType: OmniSearchType,
  env: OmniSearchEnv,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniSearchPayload> {
  const retrievedAt = new Date().toISOString();
  const warnings: string[] = [];
  const netlasKey = env.NETLAS_API_KEY?.trim();

  let internetDbNotFound = false;
  try {
    const response = await fetchWithTimeout(fetcher, `https://internetdb.shodan.io/${encodeURIComponent(ip)}`, {
      headers: { Accept: "application/json" },
    }, "InternetDB", timeoutMs);
    if (response.ok) {
      const payload = asRecord(await readJsonResponse(response, "InternetDB"));
      return {
        ok: true,
        query: ip,
        requestedType,
        detectedType: "ip",
        sourcesUsed: ["internetdb"],
        fallbackUsed: false,
        data: {
          ip: typeof payload.ip === "string" ? payload.ip : ip,
          found: true,
          ports: numberList(payload.ports, 100),
          hostnames: stringList(payload.hostnames, 50, 253),
          cpes: stringList(payload.cpes, 50, 200),
          vulns: stringList(payload.vulns, 100, 60),
          tags: stringList(payload.tags, 30, 80),
        },
        retrievedAt,
      };
    }
    if (response.status === 404) {
      internetDbNotFound = true;
      warnings.push("InternetDB returned no indexed records for this IP.");
    } else {
      warnings.push(`InternetDB returned HTTP ${response.status}.`);
    }
  } catch (error) {
    warnings.push(error instanceof Error ? error.message : "InternetDB request timed out or failed.");
  }

  if (netlasKey) {
    try {
      const netlas = await queryNetlasHost(ip, netlasKey, fetcher, timeoutMs);
      return {
        ok: true,
        query: ip,
        requestedType,
        detectedType: "ip",
        sourcesUsed: ["netlas"],
        fallbackUsed: true,
        data: {
          ip,
          found: true,
          ports: netlas.ports,
          hostnames: netlas.domains,
          cpes: [],
          vulns: [],
          tags: [],
          netlas,
        },
        warnings,
        retrievedAt,
      };
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "Netlas IP lookup failed.");
    }
  }

  if (internetDbNotFound) {
    return {
      ok: true,
      query: ip,
      requestedType,
      detectedType: "ip",
      sourcesUsed: ["internetdb"],
      fallbackUsed: false,
      data: {
        ip,
        found: false,
        ports: [],
        hostnames: [],
        cpes: [],
        vulns: [],
        tags: [],
        note: "No open ports or vulnerability records found in InternetDB.",
      },
      retrievedAt,
    };
  }

  return {
    ok: false,
    query: ip,
    requestedType,
    detectedType: "ip",
    sourcesUsed: [],
    fallbackUsed: Boolean(netlasKey),
    error: {
      code: "IP_OSINT_UNAVAILABLE",
      message: "IP OSINT providers are unavailable.",
    },
    warnings,
    retrievedAt,
  };
}

async function queryCrtShSubdomains(
  domain: string,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<{ subdomains: string[]; totalCertificates: number }> {
  const response = await fetchWithTimeout(fetcher, `https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`, {
    headers: { Accept: "application/json" },
  }, "crt.sh", timeoutMs);
  if (!response.ok) {
    throw new Error(`crt.sh returned HTTP ${response.status}.`);
  }
  const payload = await readJsonResponse(response, "crt.sh");
  if (!Array.isArray(payload)) {
    throw new ProviderResponseError("crt.sh", "an unexpected payload");
  }
  const uniqueSubdomains = new Set<string>();
  for (const entry of payload) {
    if (!entry || typeof entry !== "object") continue;
    const rawName = (entry as Record<string, unknown>).name_value;
    if (typeof rawName !== "string") continue;
    for (const line of rawName.split("\n")) {
      const cleaned = line.trim().toLowerCase().replace(/^\*\./, "");
      if (cleaned && (cleaned === domain || cleaned.endsWith(`.${domain}`)) && isDomainQuery(cleaned)) {
        uniqueSubdomains.add(cleaned);
      }
    }
  }
  return {
    subdomains: Array.from(uniqueSubdomains).sort((a, b) => a.localeCompare(b)).slice(0, MAX_SUBDOMAINS),
    totalCertificates: payload.length,
  };
}

async function queryAlienVaultOtx(
  domain: string,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<NonNullable<OmniDomainData["threatIntel"]>> {
  const response = await fetchWithTimeout(
    fetcher,
    `https://otx.alienvault.com/api/v1/indicators/domain/${encodeURIComponent(domain)}/general`,
    { headers: { Accept: "application/json" } },
    "AlienVault OTX",
    timeoutMs,
  );
  if (!response.ok) {
    throw new Error(`AlienVault OTX returned HTTP ${response.status}.`);
  }
  const payload = asRecord(await readJsonResponse(response, "AlienVault OTX"));
  const pulseInfo = asRecord(payload.pulse_info);
  const pulses = (Array.isArray(pulseInfo.pulses) ? pulseInfo.pulses : []).slice(0, MAX_PULSES).flatMap((entry) => {
    const pulse = asRecord(entry);
    if (typeof pulse.name !== "string") return [];
    const families = Array.isArray(pulse.malware_families)
      ? pulse.malware_families.flatMap((family) => {
          if (typeof family === "string") return [family.slice(0, 80)];
          const nested = asRecord(family);
          if (typeof nested.display_name === "string") return [nested.display_name.slice(0, 80)];
          return [];
        }).slice(0, 10)
      : [];
    return [{
      id: typeof pulse.id === "string" ? pulse.id.slice(0, 64) : "",
      name: pulse.name.slice(0, 180),
      description: typeof pulse.description === "string" ? pulse.description.slice(0, 300) : "",
      tags: stringList(pulse.tags, 10, 40),
      adversary: typeof pulse.adversary === "string" && pulse.adversary.trim() ? pulse.adversary.trim().slice(0, 120) : null,
      malwareFamilies: families,
      created: typeof pulse.created === "string" ? pulse.created.slice(0, 40) : null,
    }];
  });
  return {
    pulseCount: typeof pulseInfo.count === "number" && Number.isFinite(pulseInfo.count)
      ? pulseInfo.count
      : pulses.length,
    pulses,
    alexa: sanitizeHttpsUrl(payload.alexa) ?? (typeof payload.alexa === "string" ? payload.alexa.slice(0, 240) : null),
    whois: sanitizeHttpsUrl(payload.whois) ?? (typeof payload.whois === "string" ? payload.whois.slice(0, 240) : null),
  };
}

async function handleDomainLookup(
  domain: string,
  requestedType: OmniSearchType,
  env: OmniSearchEnv,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniSearchPayload> {
  const retrievedAt = new Date().toISOString();
  const warnings: string[] = [];
  const sourcesUsed: string[] = [];

  const [crtResult, otxResult] = await Promise.allSettled([
    queryCrtShSubdomains(domain, fetcher, timeoutMs),
    queryAlienVaultOtx(domain, fetcher, timeoutMs),
  ]);

  let subdomains: string[] = [];
  let totalCertificates = 0;
  if (crtResult.status === "fulfilled") {
    sourcesUsed.push("crt.sh");
    subdomains = crtResult.value.subdomains;
    totalCertificates = crtResult.value.totalCertificates;
  } else {
    warnings.push(crtResult.reason instanceof Error ? crtResult.reason.message : "crt.sh lookup failed.");
  }

  let threatIntel: OmniDomainData["threatIntel"] = null;
  if (otxResult.status === "fulfilled") {
    sourcesUsed.push("alienvault_otx");
    threatIntel = otxResult.value;
  } else {
    warnings.push(otxResult.reason instanceof Error ? otxResult.reason.message : "AlienVault OTX lookup failed.");
  }

  let netlas: OmniNetlasSummary | undefined;
  let fallbackUsed = false;
  const netlasKey = env.NETLAS_API_KEY?.trim();
  if ((crtResult.status === "rejected" || otxResult.status === "rejected") && netlasKey) {
    try {
      netlas = await queryNetlasHost(domain, netlasKey, fetcher, timeoutMs);
      sourcesUsed.push("netlas");
      fallbackUsed = true;
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "Netlas domain lookup failed.");
    }
  }

  if (sourcesUsed.length === 0) {
    return {
      ok: false,
      query: domain,
      requestedType,
      detectedType: "domain",
      sourcesUsed: [],
      fallbackUsed: Boolean(netlasKey),
      error: {
        code: "DOMAIN_OSINT_UNAVAILABLE",
        message: "Domain OSINT providers are unavailable.",
      },
      warnings,
      retrievedAt,
    };
  }

  return {
    ok: true,
    query: domain,
    requestedType,
    detectedType: "domain",
    sourcesUsed,
    fallbackUsed,
    data: {
      domain,
      subdomains,
      totalSubdomains: subdomains.length,
      totalCertificates,
      threatIntel,
      ...(netlas ? { netlas } : {}),
    },
    ...(warnings.length ? { warnings } : {}),
    retrievedAt,
  };
}

async function handleEmailLeakCheck(
  email: string,
  requestedType: OmniSearchType,
  env: OmniSearchEnv,
  fetcher: Fetcher,
  timeoutMs: number,
): Promise<OmniSearchPayload> {
  const retrievedAt = new Date().toISOString();
  const apiKey = env.BREACH_DIRECTORY_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      query: email,
      requestedType,
      detectedType: "email",
      sourcesUsed: [],
      fallbackUsed: false,
      error: {
        code: "LEAK_CHECK_NOT_CONFIGURED",
        message: "BREACH_DIRECTORY_API_KEY is not configured on the server.",
      },
      retrievedAt,
    };
  }

  try {
    const url = `https://breachdirectory.p.rapidapi.com/?func=auto&term=${encodeURIComponent(email)}`;
    const response = await fetchWithTimeout(fetcher, url, {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "breachdirectory.p.rapidapi.com",
        Accept: "application/json",
      },
    }, "BreachDirectory", timeoutMs);
    if (!response.ok) {
      return {
        ok: false,
        query: email,
        requestedType,
        detectedType: "email",
        sourcesUsed: [],
        fallbackUsed: false,
        error: {
          code: "LEAK_CHECK_PROVIDER_ERROR",
          message: `BreachDirectory returned HTTP ${response.status}.`,
        },
        retrievedAt,
      };
    }

    const payload = asRecord(await readJsonResponse(response, "BreachDirectory"));
    const rawEntries = Array.isArray(payload.result) ? payload.result : [];
    const sourceSet = new Set<string>();
    const entries: OmniEmailLeakEntry[] = rawEntries.slice(0, MAX_LEAK_ENTRIES).map((rawEntry) => {
      const entry = asRecord(rawEntry);
      const sources = stringList(entry.sources, 10, 120);
      for (const source of sources) sourceSet.add(source);
      // Do not echo raw leaked passwords into model context or logs.
      const hasPassword = typeof entry.password === "string" && entry.password.length > 0;
      const hasHash =
        (typeof entry.hash === "string" && entry.hash.length > 0) ||
        (typeof entry.sha1 === "string" && entry.sha1.length > 0);
      return { sources, hasPassword, hasHash };
    });
    const found = typeof payload.found === "number" && Number.isFinite(payload.found) ? payload.found : entries.length;

    return {
      ok: true,
      query: email,
      requestedType,
      detectedType: "email",
      sourcesUsed: ["breachdirectory"],
      fallbackUsed: false,
      data: {
        email,
        found,
        breachedSources: Array.from(sourceSet).slice(0, 50),
        entries,
      },
      retrievedAt,
    };
  } catch (error) {
    const timedOut = error instanceof ProviderTimeoutError;
    const malformed = error instanceof ProviderResponseError;
    return {
      ok: false,
      query: email,
      requestedType,
      detectedType: "email",
      sourcesUsed: [],
      fallbackUsed: false,
      error: {
        code: timedOut ? "LEAK_CHECK_TIMEOUT" : malformed ? "LEAK_CHECK_PROVIDER_ERROR" : "LEAK_CHECK_UNAVAILABLE",
        message: timedOut
          ? "BreachDirectory request timed out."
          : malformed
            ? "BreachDirectory returned an unreadable response."
            : "BreachDirectory request timed out or could not connect.",
      },
      retrievedAt,
    };
  }
}

/**
 * Single All-in-One routing function for Web Search, IP/Domain OSINT, and Email Leak Check.
 */
export async function omniSearch(
  query: string,
  type: OmniSearchType = "auto",
  env: OmniSearchEnv = {},
  fetcher: Fetcher = fetch,
  options: OmniSearchOptions = {},
): Promise<OmniSearchPayload> {
  const detection = detectOmniSearchType(query, type);
  if (!detection.ok) {
    return {
      ok: false,
      query: typeof query === "string" ? query.trim().slice(0, MAX_QUERY_CHARS) : "",
      requestedType: type,
      detectedType: "web",
      sourcesUsed: [],
      fallbackUsed: false,
      error: { code: detection.code, message: detection.message },
      retrievedAt: new Date().toISOString(),
    };
  }

  const timeoutMs = resolveTimeoutMs(options);
  const { detectedType, normalizedQuery } = detection;
  if (detectedType === "ip") return handleIpLookup(normalizedQuery, type, env, fetcher, timeoutMs);
  if (detectedType === "domain") return handleDomainLookup(normalizedQuery, type, env, fetcher, timeoutMs);
  if (detectedType === "email") return handleEmailLeakCheck(normalizedQuery, type, env, fetcher, timeoutMs);
  return handleWebSearch(normalizedQuery, type, env, fetcher, timeoutMs);
}
