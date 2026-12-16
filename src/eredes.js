// -----------------------------------------------------------------------------
// E-Redes cloud client (Balcão Digital).
//
// Kept apart from the Gladys code so the network details live in ONE place:
// login, then the quarter-hour consumption of one meter point (CPE). `fetch` is
// injectable, the tests never touch the network.
//
// NOTE: E-Redes publishes no official public API for consumers. The endpoints
// below follow the Balcão Digital web app and must be checked against a real
// account; only this file needs to change if they differ.
// -----------------------------------------------------------------------------

export const DEFAULT_BASE_URL = 'https://balcaodigital.e-redes.pt/api';
const TIMEOUT_MS = 20_000;

export class EredesError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'EredesError';
    // 'auth' | 'network' | 'data'
    this.code = code;
  }
}

/**
 * Normalize what the service returns into `{ time, kwh }`, oldest first.
 * Entries that are not a finite, non-negative number are dropped.
 * @param {unknown} payload
 */
export function parseReadings(payload) {
  const list = Array.isArray(payload) ? payload : payload?.readings;
  if (!Array.isArray(list)) {
    throw new EredesError('data', 'Unexpected consumption payload');
  }
  return list
    .map((item) => ({
      time: new Date(item.timestamp ?? item.date ?? item.time),
      kwh: Number(item.kwh ?? item.value),
    }))
    .filter(({ time, kwh }) => !Number.isNaN(time.getTime()) && Number.isFinite(kwh) && kwh >= 0)
    .map(({ time, kwh }) => ({ time: time.toISOString(), kwh }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function createClient({ fetchImpl = fetch, baseUrl = DEFAULT_BASE_URL } = {}) {
  async function request(path, options) {
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        ...options,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new EredesError('network', `E-Redes unreachable: ${err.message}`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new EredesError('auth', 'E-Redes refused the credentials');
    }
    if (!response.ok) {
      throw new EredesError('network', `E-Redes answered HTTP ${response.status}`);
    }
    return response.json();
  }

  return {
    async login({ email, password }) {
      const body = await request('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!body?.access_token) {
        throw new EredesError('auth', 'No access token in the login answer');
      }
      return body.access_token;
    },

    /** Quarter-hour consumption (kWh) of `cpe` between two dates. */
    async readings({ token, cpe, from, to }) {
      const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
      const body = await request(`/consumption/${encodeURIComponent(cpe)}?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return parseReadings(body);
    },
  };
}
