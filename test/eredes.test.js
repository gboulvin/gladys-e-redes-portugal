import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient, parseReadings, EredesError } from '../src/eredes.js';

const json = (status, body) => ({ status, ok: status < 400, json: async () => body });

test('parseReadings sorts, converts and drops invalid entries', () => {
  const readings = parseReadings({
    readings: [
      { timestamp: '2026-01-01T00:15:00Z', kwh: '0.2' },
      { timestamp: '2026-01-01T00:00:00Z', value: 0.1 },
      { timestamp: 'garbage', kwh: 1 },
      { timestamp: '2026-01-01T00:30:00Z', kwh: -3 },
      { timestamp: '2026-01-01T00:45:00Z', kwh: null },
    ],
  });
  assert.deepEqual(readings, [
    { time: '2026-01-01T00:00:00.000Z', kwh: 0.1 },
    { time: '2026-01-01T00:15:00.000Z', kwh: 0.2 },
  ]);
});

test('parseReadings rejects an unexpected payload', () => {
  assert.throws(() => parseReadings({ nope: true }), { code: 'data' });
});

test('login returns the token and readings sends it', async () => {
  const seen = [];
  const client = createClient({
    baseUrl: 'https://example.test',
    fetchImpl: async (url, options) => {
      seen.push({ url, options });
      return url.endsWith('/auth/login')
        ? json(200, { access_token: 'tok' })
        : json(200, [{ timestamp: '2026-01-01T00:00:00Z', kwh: 0.1 }]);
    },
  });
  const token = await client.login({ email: 'a@b.pt', password: 'p' });
  assert.equal(token, 'tok');
  const readings = await client.readings({
    token,
    cpe: 'PT1',
    from: new Date('2026-01-01T00:00:00Z'),
    to: new Date('2026-01-02T00:00:00Z'),
  });
  assert.equal(readings.length, 1);
  assert.equal(seen[1].options.headers.Authorization, 'Bearer tok');
  assert.match(seen[1].url, /\/consumption\/PT1\?from=/);
});

test('errors are classified: auth, network', async () => {
  const refused = createClient({ fetchImpl: async () => json(401, {}) });
  await assert.rejects(refused.login({}), { code: 'auth' });
  const down = createClient({ fetchImpl: async () => json(503, {}) });
  await assert.rejects(down.login({}), (e) => e instanceof EredesError && e.code === 'network');
  const offline = createClient({
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(offline.login({}), { code: 'network' });
});
