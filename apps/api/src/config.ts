// The one place the API reads settings from the environment. Everything else asks this module,
// so a missing setting fails here, at startup, with a message that says what to do.
//
// Error messages name a missing or invalid variable but never print its value: values may be
// secrets, and error messages end up in logs.

export class ConfigError extends Error {
  override name = 'ConfigError';
}

type Env = Readonly<Record<string, string | undefined>>;

/** Returns a required variable, or throws a ConfigError naming it. Empty counts as missing. */
export function requireEnv(name: string, env: Env = process.env): string {
  const value = env[name];
  if (value === undefined || value.trim() === '') {
    throw new ConfigError(
      `Missing environment variable ${name}. Copy .env.example to .env and set it there ` +
        '(or in your host’s settings).',
    );
  }
  return value;
}

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
}

/**
 * Where the API listens. Defaults to 127.0.0.1:3000, so a self-hosted install isn't reachable from
 * other machines unless someone sets HOST on purpose.
 */
export function readServerConfig(env: Env = process.env): ServerConfig {
  const host = env['HOST']?.trim() || '127.0.0.1';
  const rawPort = env['PORT']?.trim() || '3000';
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError('Invalid environment variable PORT: expected a whole number from 1 to 65535.');
  }
  return { host, port };
}
