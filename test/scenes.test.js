import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { NEW_READING_TRIGGER, refreshMeter } from '../src/devices/meter.js';
import { createMemoryStore } from '../src/store.js';
import { config, fakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('new_reading data only carries keys the trigger declares, as primitives', async () => {
  const gladys = createFakeGladys();
  await refreshMeter(gladys, config, {
    client: fakeClient([{ time: '2026-03-10T10:00:00.000Z', kwh: 0.3 }]),
    store: createMemoryStore(),
    now: new Date('2026-03-10T12:00:00Z'),
  });
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, NEW_READING_TRIGGER);
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const [name, value] of Object.entries(data)) {
    assert.ok(declared.includes(name), `data.${name} is not declared, the core would drop it`);
    assert.ok(value === null || typeof value !== 'object');
  }
});

test('refresh_readings returns the declared outputs', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({
    status: 200,
    ok: true,
    json: async () =>
      String(url).endsWith('/auth/login')
        ? { access_token: 't' }
        : [{ timestamp: new Date().toISOString(), kwh: 0.5 }],
  }));
  const dir = await mkdtemp(path.join(tmpdir(), 'eredes-'));
  process.env.DATA_DIR = dir;
  t.after(async () => {
    delete process.env.DATA_DIR;
    await rm(dir, { recursive: true, force: true });
  });
  const outputs = await SCENE_ACTIONS.refresh_readings(createFakeGladys(), { config });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_readings').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  for (const value of Object.values(outputs)) {
    assert.equal(typeof value, 'number');
  }
});
