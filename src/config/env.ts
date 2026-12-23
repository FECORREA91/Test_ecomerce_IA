import * as dotenv from 'dotenv';

dotenv.config({ quiet: true });

/** Closed set: a typo in `ENV_NAME` must not silently disable the `prod` guards. */
export const ENV_NAMES = ['demo', 'qa', 'staging', 'prod'] as const;

export type EnvName = (typeof ENV_NAMES)[number];

function read(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name} (see .env.example)`);
  }
  return value;
}

function readEnvName(): EnvName {
  const value = read('ENV_NAME', 'demo');
  const match = ENV_NAMES.find((name) => name === value);
  if (match === undefined) {
    throw new Error(`ENV_NAME="${value}" no es válido: usa uno de ${ENV_NAMES.join(', ')}`);
  }
  return match;
}

function readUrl(name: string, fallback: string): string {
  const value = read(name, fallback);
  try {
    new URL(value);
  } catch {
    throw new Error(`${name}="${value}" no es una URL absoluta válida (ej. https://example.test)`);
  }
  return value;
}

export const env = Object.freeze({
  envName: readEnvName(),
  baseUrl: readUrl('BASE_URL', 'https://luma.enablementadobe.com'),
  issueTrackerUrl: read('ISSUE_TRACKER_URL', 'https://jira.example.com/browse'),
  tmsUrl: read('TMS_URL', 'https://tms.example.com/case'),
  /** Password for users created by tests. Luma keeps it in localStorage, so it protects nothing real. */
  testPassword: read('LUMA_TEST_PASSWORD', 'Test-Password-123!'),
});
