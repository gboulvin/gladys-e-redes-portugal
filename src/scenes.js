// Scene actions (manifest `scene_actions`), keyed by the manifest key.
// Throwing fails THIS action only; outputs are scalars declared in the manifest.

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshMeter } from './devices/meter.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_readings(gladys, { config }) {
    logger.info('Scene action refresh_readings');
    const { count, latestKwh, latestPowerKw } = await refreshMeter(gladys, config);
    return {
      new_readings: count,
      // Outputs are scalars: 0 when there is nothing new.
      latest_kwh: latestKwh ?? 0,
      latest_power_kw: latestPowerKw ?? 0,
    };
  },
};
