import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({
  email: 'user@example.com',
  password: 'secret',
  cpe: 'PT0002000012345678AB',
});

// A fake E-Redes client: same shape as createClient(), no network.
export function fakeClient(readings, { failLogin = false } = {}) {
  const calls = { login: 0, readings: [] };
  return {
    calls,
    async login() {
      calls.login += 1;
      if (failLogin) {
        const { EredesError } = await import('../src/eredes.js');
        throw new EredesError('auth', 'refused');
      }
      return 'token';
    },
    async readings(args) {
      calls.readings.push(args);
      return readings.filter((r) => r.time >= args.from.toISOString());
    },
  };
}
