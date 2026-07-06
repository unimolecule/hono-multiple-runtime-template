import { serve } from "@hono/node-server";
import { DEFAULT_ENVS } from "@unimolecule/hono-multiple-runtime-template-envs";
import { getLocalhostAddress } from "@unimolecule/utils/node";
import { bootstrapApp } from "@/app/bootstrap";
import { registerProcessExceptions } from "@/app/runtime/process/node/register-process-exceptions";
import { registerProcessExits } from "@/app/runtime/process/node/register-process-exits";
import { runtimeCapabilityNode } from "@/app/runtime/process/node/runtime-capabilities";
import { setupProcessLogger } from "@/infra/logger/process";
import { getEnvProvider, getLoggerProvider } from "@/infra/provider";
import { registerProcessLoggerSetup } from "@/infra/provider/logger";
import { name } from "../../../../../package.json";

const listenInaddrAny = true;

export async function bootstrap() {
  registerProcessLoggerSetup(setupProcessLogger);

  // error catch first
  await registerProcessExceptions();

  const env = getEnvProvider();
  const port = env.APP__SERVER_PORT;
  const logger = await getLoggerProvider(env);
  runtimeCapabilityNode({
    runtimeEnv: env,
  });
  const app = await bootstrapApp({
    createRuntimeCapabilities: (c) => {
      const runtimeEnv = getEnvProvider(c.get("runtimeEnv") ?? c.env);

      return runtimeCapabilityNode({
        runtimeEnv,
      });
    },
    registerOpenApi: env.APP_ENV !== DEFAULT_ENVS.PRODUCTION,
  });
  const nodeApp = serve({
    fetch: app.fetch,
    hostname: listenInaddrAny ? "::" : "127.0.0.1",
    port,
  });
  await registerProcessExits(nodeApp);

  logger.info(
    `🎉 ${name} is running on port ${env.APP__SERVER_PORT}! OpenAPI Route: 👉 /openapi`,
  );
  const hostIPList = getLocalhostAddress();
  for (const ip of hostIPList) {
    if (ip === "[::]") {
      logger.info(`🔗 Local: 👉 http://localhost:${port}`);
    } else {
      logger.info(`🔗 Network: 👉 http://${ip}:${port}`);
    }
  }
}

bootstrap();
