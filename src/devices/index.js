// -----------------------------------------------------------------------------
// Device registry. One device type here: the smart meter, one device per CPE.
// A blueprint exposes `key`, `deviceExternalId(gladys, config)`,
// `buildDevice(gladys, config)`, and optionally `onPoll`, `actions` (manifest
// action handlers) and `sceneTriggers` (keys fired with publishSceneEvent).
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { meter } from './meter.js';

export const DEVICE_BLUEPRINTS = [meter];

// Every scene trigger key the devices fire: each must be in the manifest.
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Discovery payload: nothing until the CPE and the credentials are filled in. */
export function buildDiscoveredDevices(gladys, config) {
  if (!isConfigured(config)) {
    return [];
  }
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

export function findBlueprintByDevice(gladys, device, config) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys, config) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: Gladys polls once a minute, the read runs at
 * the interval the user chose (`poll_frequency`). Resolves `true` when read,
 * `false` when skipped. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device, config);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
