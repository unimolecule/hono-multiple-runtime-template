import { DEFAULT_ENVS } from "@unimolecule/hono-multiple-runtime-template-envs";
import { bootstrapApp } from "@/app/bootstrap";
import { getEnvProvider } from "@/infra/provider";
import { runtimeCapabilityCloudflare } from "./runtime-capabilities";
import type { AppEnv, RuntimeAppEnv } from "@/typings";
import type { Context } from "hono";

const cloudflareApp = bootstrapApp({
  createRuntimeCapabilities: (c: Context<AppEnv>) => {
    const runtimeEnv = getEnvProvider(c.get("runtimeEnv") ?? c.env);

    return runtimeCapabilityCloudflare({
      env: c.env as Record<string, unknown>,
      runtimeEnv,
    });
  },
  registerOpenApi: getEnvProvider().APP_ENV !== DEFAULT_ENVS.PRODUCTION,
});

export default {
  async fetch(request, env, ctx) {
    const app = await cloudflareApp;
    return app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<RuntimeAppEnv<"cloudflare">["Bindings"]>;
