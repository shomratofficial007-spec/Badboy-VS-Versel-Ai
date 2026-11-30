import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeProviderBaseUrl, normalizeTarmacBaseUrl, parseProviderModelIds } from './providerSettingsCore';

test('provider base URLs require HTTPS and strip trailing slashes', () => {
  assert.equal(normalizeProviderBaseUrl('https://api.example.com/v1/'), 'https://api.example.com/v1');
  assert.throws(() => normalizeProviderBaseUrl('http://api.example.com/v1'), /HTTPS/);
  assert.throws(() => normalizeProviderBaseUrl('http://localhost:8787/v1'), /HTTPS/);
  assert.throws(() => normalizeProviderBaseUrl('https://localhost/v1'), /public HTTPS hostname/);
  assert.throws(() => normalizeProviderBaseUrl('https://127.0.0.1/v1'), /public HTTPS hostname/);
  assert.throws(() => normalizeProviderBaseUrl('https://api.example.com:8443/v1'), /port 443/);
  assert.throws(() => normalizeProviderBaseUrl('https://user:pass@api.example.com/v1'), /username/);
});

test('Tarmac accepts only the configured on-device loopback endpoint', () => {
  assert.equal(normalizeTarmacBaseUrl('http://127.0.0.1:8000/v1/'), 'http://127.0.0.1:8000/v1');
  assert.equal(normalizeTarmacBaseUrl('http://localhost:8000/v1'), 'http://127.0.0.1:8000/v1');
  assert.equal(normalizeTarmacBaseUrl('http://[::1]:8000/v1'), 'http://127.0.0.1:8000/v1');
  assert.throws(() => normalizeTarmacBaseUrl('http://192.168.1.2:8000/v1'), /local endpoint/);
  assert.throws(() => normalizeTarmacBaseUrl('http://example.com:8000/v1'), /local endpoint/);
  assert.throws(() => normalizeTarmacBaseUrl('https://127.0.0.1:8000/v1'), /local endpoint/);
});

test('provider model parser filters invalid IDs, removes duplicates and caps output', () => {
  const ids = parseProviderModelIds({
    data: [
      { id: 'gpt-4o-mini' },
      { id: 'gpt-4o-mini' },
      { id: 'gemini/2.5-flash' },
      { id: 'invalid model id' },
      { id: 42 },
      null,
    ],
  });
  assert.deepEqual(ids, ['gemini/2.5-flash', 'gpt-4o-mini']);
  assert.throws(() => parseProviderModelIds({ models: [] }), /OpenAI-compatible/);
});

test('Tarmac connection status distinguishes missing key, untested, checking and connected states', () => {
  const { getTarmacConnectionStatusMessage } = require('./providerSettingsCore') as typeof import('./providerSettingsCore');
  assert.match(getTarmacConnectionStatusMessage('idle', false, 0), /API Key Secure Storage/);
  assert.match(getTarmacConnectionStatusMessage('idle', true, 0), /এখনো পরীক্ষা করা হয়নি/);
  assert.match(getTarmacConnectionStatusMessage('checking', true, 0), /পরীক্ষা করা হচ্ছে/);
  assert.equal(getTarmacConnectionStatusMessage('connected', true, 3), 'Tarmac connected · 3 model(s) available.');
});

test('Tarmac connection failures provide actionable local-service or credential guidance', () => {
  const { getTarmacConnectionFailureMessage } = require('./providerSettingsCore') as typeof import('./providerSettingsCore');
  assert.match(getTarmacConnectionFailureMessage(new Error('HTTP 401 Unauthorized')), /API Key/);
  assert.match(getTarmacConnectionFailureMessage(new Error('Network request failed')), /Termux/);
  assert.match(getTarmacConnectionFailureMessage(new Error('Unexpected response')), /\/v1\/models/);
});
