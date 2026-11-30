export function normalizeProviderBaseUrl(value: string): string {
  const input = value.trim();
  if (!input) throw new Error('Provider API Base URL দিন।');
  let parsed: URL;
  try { parsed = new URL(input); } catch { throw new Error('সঠিক absolute HTTPS URL দিন।'); }
  if (parsed.protocol !== 'https:') throw new Error('নিরাপত্তার জন্য HTTPS endpoint ব্যবহার করুন।');
  if (parsed.username || parsed.password || parsed.search || parsed.hash) throw new Error('Base URL-এ username, password, query বা fragment রাখা যাবে না।');
  if (parsed.port) throw new Error('Cloudflare Worker provider endpoints must use HTTPS port 443.');
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  const blockedHost = !hostname.includes('.') ||
    hostname.includes(':') ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) ||
    ['localhost', '.localhost', '.local', '.internal', '.test', '.invalid', '.example', '.onion']
      .some((suffix) => hostname === suffix || hostname.endsWith(suffix));
  if (blockedHost) throw new Error('Cloudflare Worker থেকে public HTTPS hostname ব্যবহার করুন; localhost ও IP endpoint সমর্থিত নয়।');
  return parsed.toString().replace(/\/+$/, '');
}

/**
 * Tarmac is reachable only from the Android device running the local service.
 * Permit the known loopback HTTP endpoint, never arbitrary cleartext hosts.
 */
export function normalizeTarmacBaseUrl(value: string): string {
  const input = value.trim();
  let parsed: URL;
  try { parsed = new URL(input); } catch { throw new Error('Tarmac Base URL সঠিক নয়।'); }
  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1', '[::1]'].includes(host) ||
    parsed.port !== '8000' || parsed.username || parsed.password || parsed.search || parsed.hash ||
    parsed.pathname.replace(/\/+$/, '') !== '/v1') {
    throw new Error('Tarmac-এর জন্য শুধু http://127.0.0.1:8000/v1 local endpoint অনুমোদিত।');
  }
  return 'http://127.0.0.1:8000/v1';
}

export type TarmacConnectionState = 'idle' | 'checking' | 'connected' | 'failed';

export function getTarmacConnectionStatusMessage(
  state: TarmacConnectionState,
  keyConfigured: boolean,
  modelCount: number,
): string {
  if (!keyConfigured) return 'Tarmac API Key Secure Storage-এ সংরক্ষিত নেই। আগে Save API Key করুন।';
  if (state === 'checking') return 'Tarmac local service পরীক্ষা করা হচ্ছে…';
  if (state === 'connected') {
    const count = Number.isFinite(modelCount) ? Math.max(0, Math.floor(modelCount)) : 0;
    return `Tarmac connected · ${count} model(s) available.`;
  }
  if (state === 'failed') {
    return 'Tarmac connection failed. একই ফোনে Termux Tarmac service চালু আছে কি না এবং API Key সঠিক কি না যাচাই করুন।';
  }
  return 'Tarmac connection এখনো পরীক্ষা করা হয়নি। Test connection চাপুন।';
}

export function getTarmacConnectionFailureMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/401|403|unauthori[sz]ed|invalid.{0,20}key|api key/i.test(message)) {
    return 'Tarmac service সাড়া দিয়েছে, কিন্তু API Key গ্রহণ করেনি। Provider Manager-এ সংরক্ষিত Key ও Tarmac server configuration যাচাই করুন।';
  }
  if (/abort|timeout|network|fetch failed|connection refused|econnrefused|unreachable|cleartext/i.test(message)) {
    return 'Tarmac local service-এ সংযোগ পাওয়া যায়নি। একই ফোনের Termux-এ Tarmac server চালু করুন এবং http://127.0.0.1:8000/v1 endpoint যাচাই করুন।';
  }
  return 'Tarmac connection check ব্যর্থ হয়েছে। Local service, endpoint, API Key এবং OpenAI-compatible /v1/models response যাচাই করুন।';
}

export function parseProviderModelIds(payload: unknown): string[] {
  if (typeof payload !== 'object' || payload === null || !('data' in payload) || !Array.isArray((payload as { data?: unknown }).data)) {
    throw new Error('Provider OpenAI-compatible /models response দেয়নি।');
  }
  const data = (payload as { data: Array<{ id?: unknown }> }).data;
  return [...new Set(data.map((item) => item?.id).filter((id): id is string => typeof id === 'string' && /^[\w./:-]{1,200}$/.test(id)))].sort((a, b) => a.localeCompare(b)).slice(0, 500);
}

export interface SecureKeyStorageAdapter {
  isAvailableAsync(): Promise<boolean>;
  setItemAsync(key: string, value: string): Promise<void>;
  getItemAsync(key: string): Promise<string | null>;
  deleteItemAsync(key: string): Promise<void>;
}

export function createProviderKeyStore(adapter: SecureKeyStorageAdapter) {
  const keyFor = (providerId: string) => `badboy-ai-provider-key-v1-${providerId}`;
  return {
    async save(providerId: string, apiKey: string): Promise<void> {
      const clean = apiKey.trim();
      if (!clean) throw new Error('API Key ফাঁকা রাখা যাবে না।');
      if (clean.length > 4096 || /[\r\n]/.test(clean)) throw new Error('API Key-এর ফরম্যাট সঠিক নয়।');
      if (!(await adapter.isAvailableAsync())) throw new Error('এই ডিভাইসে Secure Storage পাওয়া যাচ্ছে না; API Key সংরক্ষণ করা হয়নি।');
      await adapter.setItemAsync(keyFor(providerId), clean);
    },
    async get(providerId: string): Promise<string | null> {
      if (!(await adapter.isAvailableAsync())) return null;
      return adapter.getItemAsync(keyFor(providerId));
    },
    async delete(providerId: string): Promise<void> {
      if (!(await adapter.isAvailableAsync())) throw new Error('এই ডিভাইসে Secure Storage পাওয়া যাচ্ছে না।');
      await adapter.deleteItemAsync(keyFor(providerId));
    },
  };
}
