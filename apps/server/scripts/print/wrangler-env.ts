const envKeys = [
  "APP_ENV",
  "APP_RUNTIME",
  "APP__SERVER_PORT",
  "APP__WEB_PORT",
] as const;

const isRealWranglerCli = process.argv[1]?.includes("wrangler-dist/cli.js");

if (isRealWranglerCli) {
  // eslint-disable-next-line no-console
  console.log("[wrangler process env]", {
    pid: process.pid,
    cwd: process.cwd(),
    argv: process.argv,
    env: Object.fromEntries(
      envKeys.map((key) => [key, formatEnvValue(key, process.env[key])]),
    ),
  });
}

/**
 * Redact secret values while preserving whether they were provided.
 */
function formatEnvValue(key: string, value: string | undefined) {
  if (value === undefined) return "<missing>";
  if (key.includes("SECRET")) return `<set:${value.length}>`;
  return value;
}
