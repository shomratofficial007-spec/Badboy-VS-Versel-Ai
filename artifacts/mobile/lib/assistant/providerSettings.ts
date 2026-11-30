import * as SecureStore from 'expo-secure-store';
import { fetch as expoFetch } from 'expo/fetch';
import { apiUrl } from './ownerJsonRequest';
import { getOwnerToken } from './ownerAuth';
import { normalizeLocalOmniRouteBaseUrl } from './localOmniRouteCore';
import {
  createProviderKeyStore,
  normalizeProviderBaseUrl,
  normalizeTarmacBaseUrl,
  parseProviderModelIds,
} from './providerSettingsCore';

export { normalizeProviderBaseUrl, normalizeTarmacBaseUrl } from './providerSettingsCore';

export type AIProviderId = 'server' | 'tarmac' | 'openai' | 'openrouter' | 'gemini' | 'groq' | 'together' | 'cerebras' | 'sambanova' | 'mistral' | 'cloudflare' | 'cohere' | 'nvidia' | 'custom';
export interface AIProviderPreset { id: Exclude<AIProviderId, 'server'>; label: string; baseUrl: string; }
export const AI_PROVIDER_PRESETS: AIProviderPreset[] = [
  { id: 'tarmac', label: 'Tarmac AI (On-device)', baseUrl: 'http://127.0.0.1:8000/v1' },
  { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1' },
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1' },
  { id: 'together', label: 'Together AI', baseUrl: 'https://api.together.xyz/v1' },
  { id: 'cerebras', label: 'Cerebras', baseUrl: 'https://api.cerebras.ai/v1' },
  { id: 'sambanova', label: 'SambaNova', baseUrl: 'https://api.sambanova.ai/v1' },
  { id: 'mistral', label: 'Mistral', baseUrl: 'https://api.mistral.ai/v1' },
  { id: 'cloudflare', label: 'Cloudflare Workers AI', baseUrl: '' },
  { id: 'cohere', label: 'Cohere', baseUrl: 'https://api.cohere.ai/compatibility/v1' },
  { id: 'nvidia', label: 'NVIDIA NIM', baseUrl: 'https://integrate.api.nvidia.com/v1' },
  { id: 'custom', label: 'Custom / Proxy', baseUrl: '' },
];

const providerKeyStore = createProviderKeyStore(SecureStore);
export const saveProviderApiKey = (providerId: AIProviderId, apiKey: string) => providerKeyStore.save(providerId, apiKey);
export const getProviderApiKey = (providerId: AIProviderId) => providerKeyStore.get(providerId);
export const deleteProviderApiKey = (providerId: AIProviderId) => providerKeyStore.delete(providerId);

const LOCAL_OMNIROUTE_KEY = 'badboy-ai-local-omniroute-key-v1';

/** Local router credentials stay in device SecureStore and never pass through the Worker. */
export async function saveLocalOmniRouteApiKey(apiKey: string): Promise<void> {
  const clean = apiKey.trim();
  if (!clean || clean.length > 4096 || /[\r\n]/.test(clean)) {
    throw new Error('Local OmniRoute API Key-এর ফরম্যাট সঠিক নয়।');
  }
  if (!(await SecureStore.isAvailableAsync())) {
    throw new Error('এই ডিভাইসে Secure Storage পাওয়া যাচ্ছে না; Local OmniRoute Key সংরক্ষণ করা হয়নি।');
  }
  await SecureStore.setItemAsync(LOCAL_OMNIROUTE_KEY, clean);
}

export async function getLocalOmniRouteApiKey(): Promise<string | null> {
  if (!(await SecureStore.isAvailableAsync())) return null;
  return SecureStore.getItemAsync(LOCAL_OMNIROUTE_KEY);
}

export async function deleteLocalOmniRouteApiKey(): Promise<void> {
  if (!(await SecureStore.isAvailableAsync())) {
    throw new Error('এই ডিভাইসে Secure Storage পাওয়া যাচ্ছে না।');
  }
  await SecureStore.deleteItemAsync(LOCAL_OMNIROUTE_KEY);
}

/** Local OmniRoute model discovery is a direct phone-to-Termux request; its key never reaches the Worker. */
export async function fetchLocalOmniRouteModels(baseUrl: string, apiKey: string): Promise<string[]> {
  const normalizedBaseUrl = normalizeLocalOmniRouteBaseUrl(baseUrl);
  const cleanApiKey = apiKey.trim();
  if (!cleanApiKey) throw new Error('Local OmniRoute Bearer API Key SecureStore-এ সংরক্ষণ করুন।');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await expoFetch(normalizedBaseUrl + '/models', {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: 'Bearer ' + cleanApiKey },
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({})) as { data?: unknown; error?: string };
    if (!response.ok) throw new Error(payload.error ?? 'Local OmniRoute model list failed (HTTP ' + response.status + ').');
    return parseProviderModelIds(payload);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch provider models. Remote HTTPS providers use the authenticated Worker;
 * Tarmac is queried directly on-device and its key never leaves the device.
 */
export async function fetchProviderModels(
  baseUrl: string,
  apiKey: string,
  providerId: Exclude<AIProviderId, 'server'>,
): Promise<string[]> {
  const normalizedBaseUrl = providerId === 'tarmac' ? normalizeTarmacBaseUrl(baseUrl) : normalizeProviderBaseUrl(baseUrl);
  const cleanApiKey = apiKey.trim();
  if (!cleanApiKey) throw new Error('প্রথমে API Key সংরক্ষণ করুন।');

  if (providerId === 'tarmac') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await expoFetch(normalizedBaseUrl + '/models', {
        method: 'GET',
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + cleanApiKey },
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => ({})) as { data?: unknown; error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Tarmac model list failed (HTTP ' + response.status + ').');
      return parseProviderModelIds(payload);
    } finally {
      clearTimeout(timeout);
    }
  }

  const ownerToken = await getOwnerToken();
  if (!ownerToken) {
    throw new Error('Owner login is required. Enter your Badboy Owner Token to continue.');
  }

  const response = await expoFetch(apiUrl('/assistant/provider-models'), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + ownerToken,
      'X-Provider-Key': cleanApiKey,
    },
    body: JSON.stringify({ providerId, baseUrl: normalizedBaseUrl }),
  });
  const payload = await response.json().catch(() => ({})) as {
    data?: unknown;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error ?? 'Provider model list failed (HTTP ' + response.status + ').');
  }
  return parseProviderModelIds(payload);
}
