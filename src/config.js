// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST mirror the manifest `default` values.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // CPE: the meter point identifier printed on the electricity bill
  // (PT0002 + 12 digits + 2 letters).
  cpe: '',
  // Seconds between two reads. E-Redes publishes quarter-hour data with a
  // delay, so reading more than every 15 minutes brings nothing.
  poll_frequency: 3600,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    // Spaces and case are noise when the user copies the CPE from a bill.
    cpe: String(raw.cpe ?? '')
      .replace(/\s+/g, '')
      .toUpperCase(),
    poll_frequency: Number.isFinite(poll) && poll >= 900 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the credentials and the CPE needed to reach E-Redes are filled in. */
export function isConfigured(config) {
  return Boolean(config.email && config.password && config.cpe);
}
