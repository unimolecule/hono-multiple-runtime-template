import { resetClientProvider } from "./client";
import { resetEnvProvider } from "./env";
import { resetLoggerProvider } from "./logger";

/**
 * Dispose every typed provider slot.
 * Call this during application shutdown or test teardown.
 */
export async function providersDispose(): Promise<void> {
  resetClientProvider();
  await resetLoggerProvider();
  resetEnvProvider();
}

export * from "./client";
export * from "./env";
export * from "./logger";
