import {
  DEFAULT_APP_DATABASE_PROVIDERS,
  DEFAULT_ENVS,
  DEFAULT_RUNTIMES,
} from "@unimolecule/hono-multiple-runtime-template-envs";
import { throwError } from "../utils";
import {
  DEVELOPMENT_ENTRY_PATH,
  PRODUCTION_ENTRY_PATH,
  type WranglerFileConfig,
} from "./constants";

interface WranglerConfig {
  compatibility_date: string;
  compatibility_flags: string[];
  observability: {
    enabled: boolean;
  };
  upload_source_maps: boolean;
  env: Record<string, WranglerEnvironmentConfig>;
}

interface WranglerEnvironmentConfig {
  name?: string;
  main?: string;
  d1_databases?: D1DatabaseBinding[];
}

interface D1DatabaseBinding {
  binding: string;
  database_name: string;
  database_id: string;
  migrations_dir: string;
  remote?: boolean;
}

/**
 * Render a Wrangler config for the active APP_ENV only.
 */
export function renderWranglerConfig(
  config: WranglerFileConfig,
): WranglerConfig {
  const envName = config.APP_ENV;
  const environment = renderWranglerEnvironment(config);

  return {
    compatibility_date: "2026-07-01",
    compatibility_flags: ["nodejs_compat"],
    observability: {
      enabled: true,
    },
    upload_source_maps: true,
    env: {
      [envName]: environment,
    },
  };
}

function renderWranglerEnvironment(
  config: WranglerFileConfig,
): WranglerEnvironmentConfig {
  const databaseProvider = getDatabaseProvider(config);
  const environment: WranglerEnvironmentConfig = {};

  environment.name = config.APP_CLOUDFLARE_WORKER_NAME;

  if (config.APP_ENV === DEFAULT_ENVS.DEVELOPMENT) {
    environment.main = DEVELOPMENT_ENTRY_PATH;
  }

  if (config.APP_ENV === DEFAULT_ENVS.PRODUCTION) {
    environment.main = PRODUCTION_ENTRY_PATH;
  }

  if (
    config.APP_RUNTIME === DEFAULT_RUNTIMES.CLOUDFLARE &&
    databaseProvider === DEFAULT_APP_DATABASE_PROVIDERS.D1
  ) {
    environment.d1_databases = [getD1DatabaseBinding(config)];
  }

  validateDatabaseProvider(config, databaseProvider);

  return environment;
}

function getDatabaseProvider(config: WranglerFileConfig) {
  if (config.APP_DATABASE_PROVIDER) return config.APP_DATABASE_PROVIDER;

  return config.APP_RUNTIME === DEFAULT_RUNTIMES.CLOUDFLARE
    ? DEFAULT_APP_DATABASE_PROVIDERS.D1
    : DEFAULT_APP_DATABASE_PROVIDERS.POSTGRES;
}

function getD1DatabaseBinding(config: WranglerFileConfig): D1DatabaseBinding {
  const binding: D1DatabaseBinding = {
    binding: requireConfigValue(
      config.APP_DATABASE_D1_BINDING,
      "APP_DATABASE_D1_BINDING",
    ),
    database_name: requireConfigValue(
      config.APP_DATABASE_D1_NAME,
      "APP_DATABASE_D1_NAME",
    ),
    database_id: requireConfigValue(
      config.APP_DATABASE_D1_ID,
      "APP_DATABASE_D1_ID",
    ),
    migrations_dir: "drizzle.d1",
  };

  if (config.APP_ENV !== DEFAULT_ENVS.PRODUCTION) {
    binding.remote = true;
  }

  return binding;
}

function validateDatabaseProvider(
  config: WranglerFileConfig,
  databaseProvider: WranglerFileConfig["APP_DATABASE_PROVIDER"],
) {
  if (
    config.APP_RUNTIME === DEFAULT_RUNTIMES.NODE &&
    databaseProvider !== DEFAULT_APP_DATABASE_PROVIDERS.POSTGRES
  ) {
    throwError(
      "write-wrangler-file",
      "Node runtime only supports postgres database",
    );
  }

  if (
    config.APP_RUNTIME === DEFAULT_RUNTIMES.CLOUDFLARE &&
    databaseProvider !== DEFAULT_APP_DATABASE_PROVIDERS.D1
  ) {
    throwError(
      "write-wrangler-file",
      "Cloudflare runtime only supports d1 database",
    );
  }
}

function requireConfigValue(value: string | undefined, key: string) {
  if (value) return value;

  throwError("write-wrangler-file", `${key} is required`);
}
