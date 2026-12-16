import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig cleans the CPE copied from a bill', () => {
  const config = normalizeConfig({ cpe: ' pt0002 0000 1234 5678 ab ' });
  assert.equal(config.cpe, 'PT0002000012345678AB');
});

test('normalizeConfig coerces the interval and refuses less than 15 minutes', () => {
  assert.equal(normalizeConfig({ poll_frequency: '1800' }).poll_frequency, 1800);
  assert.equal(
    normalizeConfig({ poll_frequency: 60 }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
  assert.equal(
    normalizeConfig({ poll_frequency: 'x' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});

test('isConfigured needs the e-mail, the password and the CPE', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ email: 'a@b.pt', password: 'x' })), false);
  assert.equal(isConfigured(normalizeConfig({ email: 'a@b.pt', password: 'x', cpe: 'PT1' })), true);
});
