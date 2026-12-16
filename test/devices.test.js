import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createMemoryStore } from '../src/store.js';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import { meter, meterStatus, refreshMeter, NEW_READING_TRIGGER } from '../src/devices/meter.js';
import { normalizeConfig } from '../src/config.js';
import { config, fakeClient } from './helpers.js';

const NOW = new Date('2026-03-10T12:00:00Z');
const quarter = (time, kwh) => ({ time, kwh });

test('no device is published until the account is configured', () => {
  const gladys = createFakeGladys();
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
  assert.equal(buildDiscoveredDevices(gladys, config).length, DEVICE_BLUEPRINTS.length);
});

test('Gladys accepts the discovery payload, identified by the CPE', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(
    gladys.fake.discoveredDevices[0].external_id,
    gladys.externalIds('smart-meter', config.cpe).device,
  );
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the meter is polled every minute, the user interval is applied by the poller', () => {
  const device = meter.buildDevice(createFakeGladys(), config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const reads = t.mock.method(meter, 'onPoll', async () => {});
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: meter.deviceExternalId(gladys, config) };
  const hourly = normalizeConfig({ ...config, poll_frequency: 3600 });

  assert.equal(await pollDevice(gladys, device, hourly), true);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES * 30);
  assert.equal(await pollDevice(gladys, device, hourly), false);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES * 30);
  assert.equal(await pollDevice(gladys, device, hourly), true);
  assert.equal(reads.mock.callCount(), 2);
  assert.equal(await pollDevice(gladys, { external_id: 'other' }, hourly), false);
});

test('refreshMeter publishes each quarter-hour with its timestamp and the daily total', async () => {
  const gladys = createFakeGladys();
  const ids = gladys.externalIds('smart-meter', config.cpe);
  const client = fakeClient([
    quarter('2026-03-10T10:00:00.000Z', 0.1),
    quarter('2026-03-10T10:15:00.000Z', 0.25),
  ]);
  const result = await refreshMeter(gladys, config, {
    client,
    store: createMemoryStore(),
    now: NOW,
  });
  assert.deepEqual(result, { count: 2, latestKwh: 0.25, latestPowerKw: 1 });
  const states = gladys.fake.states;
  assert.equal(states.length, 6);
  const last = (key) =>
    states.filter((s) => s.device_feature_external_id === ids.feature(key)).at(-1);
  assert.equal(last('quarter-hour-energy').state, 0.25);
  assert.equal(last('average-power').state, 1);
  assert.equal(last('daily-energy').state, 0.35);
  assert.equal(last('daily-energy').created_at, '2026-03-10T10:15:00.000Z');
  assert.equal(gladys.fake.sceneEvents.length, 1, 'one event per refresh');
  assert.equal(gladys.fake.sceneEvents[0].key, NEW_READING_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.device, ids.device);
  assert.equal(meterStatus.error, null);
});

test('refreshMeter does not republish what was already read, and resets the day', async () => {
  const gladys = createFakeGladys();
  const store = createMemoryStore();
  const readings = [
    quarter('2026-03-10T23:45:00.000Z', 0.5),
    quarter('2026-03-11T00:00:00.000Z', 0.2),
  ];
  await refreshMeter(gladys, config, { client: fakeClient(readings), store, now: NOW });
  const before = gladys.fake.states.length;
  const again = await refreshMeter(gladys, config, {
    client: fakeClient(readings),
    store,
    now: NOW,
  });
  assert.equal(again.count, 0);
  assert.equal(gladys.fake.states.length, before, 'nothing republished');
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no event without new data');
  const ids = gladys.externalIds('smart-meter', config.cpe);
  const daily = gladys.fake.states.filter(
    (s) => s.device_feature_external_id === ids.feature('daily-energy'),
  );
  assert.equal(daily.at(-1).state, 0.2, 'a new Lisbon day restarts the daily total');
});

test('refreshMeter records an authentication failure without leaking the password', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(
    refreshMeter(gladys, config, {
      client: fakeClient([], { failLogin: true }),
      store: createMemoryStore(),
      now: NOW,
    }),
    (err) => !err.message.includes(config.password),
  );
  assert.equal(meterStatus.error, 'auth');
});

test('refreshMeter refuses an unconfigured account', async () => {
  await assert.rejects(
    refreshMeter(createFakeGladys(), normalizeConfig(), { client: fakeClient([]) }),
    /not configured/,
  );
});

test('test_connection reports the number of quarter-hours', async (t) => {
  await assert.rejects(
    meter.actions.test_connection(createFakeGladys(), { config: normalizeConfig() }),
    /Fill in/,
  );
  t.mock.method(globalThis, 'fetch', async (url) => ({
    status: 200,
    ok: true,
    json: async () =>
      String(url).endsWith('/auth/login')
        ? { access_token: 't' }
        : [{ timestamp: '2026-03-10T10:00:00Z', kwh: 0.1 }],
  }));
  const message = await meter.actions.test_connection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /1/);
  }
});
