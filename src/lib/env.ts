import { z } from "zod";

/**
 * Validated, typed access to build-time env vars. Fails fast with a readable
 * error at startup instead of a confusing runtime crash the first time a
 * Supabase call fires.
 */
const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url({
    message: "VITE_SUPABASE_URL is missing or not a valid URL — check .env.local",
  }),
  VITE_SUPABASE_ANON_KEY: z.string().min(1, {
    message: "VITE_SUPABASE_ANON_KEY is missing — check .env.local",
  }),
  VITE_APP_ENV: z.string().optional().default("development"),
});

function loadEnv() {
  const parsed = envSchema.safeParse(import.meta.env);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `  - ${issue.message}`).join("\n");
    throw new Error(
      `Invalid environment configuration:\n${issues}\n\nCopy .env.example to .env.local and fill in your Supabase project values.`,
    );
  }

  return parsed.data;
}

export const env = loadEnv();
