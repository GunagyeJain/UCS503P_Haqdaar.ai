import { z } from "zod";

/**
 * Boot-time env validation. Fails fast with a readable error instead of a
 * runtime crash on first use — matches the "config, not code" goal from
 * Phase 1 for swappable LLM/STT/TTS providers.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),

  // Provider config is optional at boot — required only once Phase 3 wires
  // the voice layer in. Left unset, those features report unavailable
  // rather than crashing the API.
  LLM_BASE_URL: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().optional(),
  VOICE_LLM_MODEL: z.string().optional(),
  VOICE_LLM_TIMEOUT_MS: z.coerce.number().int().positive().optional(),
  SARVAM_API_KEY: z.string().optional(),

  SCRAPE_TARGET_SCHEMES: z.coerce.number().int().positive().default(150),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}
