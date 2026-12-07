import { describe, expect, it } from 'vitest';
import { ConfigError, readServerConfig, requireEnv } from './config.ts';

// Synthetic values only. The "secret" below is an obviously fake marker, used to prove that error
// messages never echo a value.
const FAKE_SECRET = 'FAKE-SECRET-VALUE-FOR-TESTS';

describe('requireEnv', () => {
  it('returns a variable that is set', () => {
    expect(requireEnv('EXAMPLE_KEY', { EXAMPLE_KEY: FAKE_SECRET })).toBe(FAKE_SECRET);
  });

  it('fails with a message naming a missing variable', () => {
    expect(() => requireEnv('EXAMPLE_KEY', {})).toThrow(ConfigError);
    expect(() => requireEnv('EXAMPLE_KEY', {})).toThrow(/Missing environment variable EXAMPLE_KEY/);
  });

  it('treats an empty or blank value as missing', () => {
    expect(() => requireEnv('EXAMPLE_KEY', { EXAMPLE_KEY: '' })).toThrow(ConfigError);
    expect(() => requireEnv('EXAMPLE_KEY', { EXAMPLE_KEY: '   ' })).toThrow(ConfigError);
  });
});

describe('readServerConfig', () => {
  it('defaults to localhost only, port 3000', () => {
    expect(readServerConfig({})).toEqual({ host: '127.0.0.1', port: 3000 });
  });

  it('treats a blank HOST or PORT as unset', () => {
    expect(readServerConfig({ HOST: '  ', PORT: ' ' })).toEqual({ host: '127.0.0.1', port: 3000 });
  });

  it('reads HOST and PORT', () => {
    expect(readServerConfig({ HOST: '0.0.0.0', PORT: '8080' })).toEqual({ host: '0.0.0.0', port: 8080 });
  });

  it('never puts an invalid value in its error message', () => {
    let message = '';
    try {
      readServerConfig({ PORT: FAKE_SECRET });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toMatch(/PORT/);
    expect(message).not.toContain(FAKE_SECRET);
  });

  it.each(['0', '65536', '80.5', 'eighty', '-1'])('rejects PORT=%s', (port) => {
    expect(() => readServerConfig({ PORT: port })).toThrow(/Invalid environment variable PORT/);
  });
});
