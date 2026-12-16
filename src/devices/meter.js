// -----------------------------------------------------------------------------
// Device type: E-REDES SMART METER (one per CPE).
//
// Cloud polling: each refresh logs in, reads the quarter-hours published since
// the last one and publishes them with their own timestamp, so Gladys history
// charts the real curve even though E-Redes data arrives late.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { createClient } from '../eredes.js';
import { createFileStore } from '../store.js';

const DEVICE_TYPE = 'smart-meter';
const logger = createLogger({ name: DEVICE_TYPE });

// Scene trigger key (declared in the manifest). Keys are forever.
export const NEW_READING_TRIGGER = 'new_reading';

// Feature keys: forever too (Gladys keys the history on them).
export const FEATURE = {
  QUARTER_HOUR: 'quarter-hour-energy',
  POWER: 'average-power',
  DAILY: 'daily-energy',
};

// First read: go back one day to fill the history.
const FIRST_WINDOW_MS = 24 * 3600 * 1000;

// What the widget shows about the last refresh (memory only).
export const meterStatus = { lastReadingAt: null, lastSuccessAt: null, error: null };

// The day boundary is the Portuguese one, whatever the container time zone.
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' });
export const lisbonDay = (iso) => dayFormat.format(new Date(iso));

export const meter = {
  key: DEVICE_TYPE,

  sceneTriggers: [NEW_READING_TRIGGER],

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, config.cpe).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, config.cpe);
    const base = { min: 0, read_only: true, has_feedback: false, keep_history: true };
    return {
      name: `E-Redes ${config.cpe}`,
      external_id: ids.device,
      // Gladys polls once a minute at most: the user interval is applied by
      // createPoller (see ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          ...base,
          name: 'Quarter-hour consumption',
          external_id: ids.feature(FEATURE.QUARTER_HOUR),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.ENERGY,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          max: 100,
        },
        {
          ...base,
          name: 'Average power',
          external_id: ids.feature(FEATURE.POWER),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.KILOWATT,
          max: 400,
        },
        {
          ...base,
          name: 'Consumption today',
          external_id: ids.feature(FEATURE.DAILY),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          max: 10000,
        },
      ],
    };
  },

  async onPoll(gladys, config) {
    await refreshMeter(gladys, config);
  },

  actions: {
    async test_connection(gladys, { config }) {
      if (!isConfigured(config)) {
        throw new Error('Fill in the e-mail, the password and the CPE first.');
      }
      const client = createClient();
      const token = await client.login(config);
      const now = new Date();
      const readings = await client.readings({
        token,
        cpe: config.cpe,
        from: new Date(now.getTime() - FIRST_WINDOW_MS),
        to: now,
      });
      return {
        en: `E-Redes OK: ${readings.length} quarter-hours received over the last 24 h.`,
        fr: `E-Redes OK : ${readings.length} quarts d'heure reçus sur les dernières 24 h.`,
        de: `E-Redes OK: ${readings.length} Viertelstunden in den letzten 24 h erhalten.`,
        es: `E-Redes OK: ${readings.length} cuartos de hora recibidos en las últimas 24 h.`,
      };
    },
  },
};

/**
 * Read the new quarter-hours, publish them and fire the scene trigger.
 * Resolves `{ count, latestKwh, latestPowerKw }`. Throws on failure, after
 * recording the error for the widget.
 */
export async function refreshMeter(
  gladys,
  config,
  { client = createClient(), store = createFileStore(), now = new Date() } = {},
) {
  if (!isConfigured(config)) {
    meterStatus.error = 'not_configured';
    throw new Error('E-Redes is not configured: e-mail, password and CPE are required.');
  }
  const ids = gladys.externalIds(DEVICE_TYPE, config.cpe);
  try {
    const state = await store.load();
    const from = state.lastReadingAt
      ? new Date(new Date(state.lastReadingAt).getTime() + 1)
      : new Date(now.getTime() - FIRST_WINDOW_MS);
    const token = await client.login(config);
    const fetched = await client.readings({ token, cpe: config.cpe, from, to: now });
    const fresh = fetched.filter((r) => !state.lastReadingAt || r.time > state.lastReadingAt);

    meterStatus.lastSuccessAt = now.toISOString();
    meterStatus.error = null;
    if (fresh.length === 0) {
      return { count: 0, latestKwh: null, latestPowerKw: null };
    }

    let { day, dayKwh = 0 } = state;
    const states = [];
    for (const { time, kwh } of fresh) {
      if (lisbonDay(time) !== day) {
        day = lisbonDay(time);
        dayKwh = 0;
      }
      dayKwh += kwh;
      const created_at = time;
      // A quarter-hour of `kwh` is an average power of 4 × kwh kW.
      states.push(
        { device_feature_external_id: ids.feature(FEATURE.QUARTER_HOUR), state: kwh, created_at },
        { device_feature_external_id: ids.feature(FEATURE.POWER), state: kwh * 4, created_at },
        {
          device_feature_external_id: ids.feature(FEATURE.DAILY),
          state: Math.round(dayKwh * 1000) / 1000,
          created_at,
        },
      );
    }
    // Batches of 100 states at most.
    for (let i = 0; i < states.length; i += 100) {
      await gladys.publishStates(states.slice(i, i + 100));
    }

    const latest = fresh.at(-1);
    await store.save({ lastReadingAt: latest.time, day, dayKwh });
    meterStatus.lastReadingAt = latest.time;
    logger.info(`Published ${fresh.length} quarter-hour(s), latest at ${latest.time}`);

    // One event per refresh (not per quarter-hour): the core admits 300
    // events a minute and a first read can bring 96 quarter-hours.
    await gladys.publishSceneEvent(NEW_READING_TRIGGER, {
      device: ids.device,
      kwh: latest.kwh,
      power_kw: latest.kwh * 4,
      day_kwh: Math.round(dayKwh * 1000) / 1000,
      readings: fresh.length,
    });
    return { count: fresh.length, latestKwh: latest.kwh, latestPowerKw: latest.kwh * 4 };
  } catch (err) {
    meterStatus.error = err.code ?? 'error';
    // Never log the credentials: only the message of the error.
    logger.error(`Refresh failed: ${err.message}`);
    throw err;
  }
}
