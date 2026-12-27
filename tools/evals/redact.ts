import { redactSecrets } from '../../server/security/secrets';

const HIDDEN = '[REDACTED]';
const secretName = /KEY|TOKEN|SECRET|PASS|CREDENTIAL|AUTH|DSN|DATABASE_URL/i;
const personal = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi, // e-mail
  /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, // IBAN
];

/**
 * The only way text from a tested app or a tool may leave the evals: into stdout, JSON, or an error.
 * It is hidden first and shortened afterwards; a value cut in half would no longer be recognized.
 */
export function publicOutput(text: string, { limit = 12_000, tail = false }: { limit?: number; tail?: boolean } = {}): string {
  let result = text;
  for (const [name, value] of Object.entries(process.env)) {
    if (value && value.length >= 8 && secretName.test(name)) result = result.replaceAll(value, HIDDEN);
  }
  result = redactSecrets(result).replace(/:\/\/[^\s/@]+@/g, `://${HIDDEN}@`);
  for (const pattern of personal) result = result.replace(pattern, HIDDEN);
  if (result.length <= limit) return result;
  return tail ? `(shortened) ${result.slice(-limit)}` : `${result.slice(0, limit)} (shortened)`;
}

export const publicError = (error: unknown) => publicOutput(error instanceof Error ? error.message : String(error));

const needed = ['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'SystemRoot'];
const forNetwork = ['HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'http_proxy', 'https_proxy', 'no_proxy', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'npm_config_cache', 'npm_config_registry'];

/** Environment for code of a tested app. It runs its own scripts, so it gets no variable it does not need. */
export function childEnv({ network = false }: { network?: boolean } = {}): NodeJS.ProcessEnv {
  const names = network ? [...needed, ...forNetwork] : needed;
  return { ...Object.fromEntries(names.flatMap(name => process.env[name] === undefined ? [] : [[name, process.env[name]]])), NO_COLOR: '1' } as NodeJS.ProcessEnv;
}
