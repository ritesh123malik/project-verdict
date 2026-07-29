import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null || value === undefined ? undefined : value;

const requiredString = z.string({ required_error: "is required" }).trim().min(1, "is required");
const requiredUrl = requiredString.pipe(z.string().url("must be a valid URL"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  LOG_LEVEL: z.preprocess(
    emptyToUndefined,
    z.enum(["debug", "info", "warn", "error"]).default("info"),
  ),

  NEXT_PUBLIC_SUPABASE_URL: requiredUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: requiredString,
  SUPABASE_SERVICE_ROLE_KEY: requiredString,

  DATABASE_URL: requiredUrl,
  DIRECT_URL: requiredUrl,

  REDIS_URL: requiredUrl,

  OPENAI_API_KEY: requiredString,
  OPENAI_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  OPENAI_MODEL: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).default("gpt-4o-2024-08-06"),
  ),

  NEXT_PUBLIC_APP_URL: z.preprocess(
    emptyToUndefined,
    z.string().url("must be a valid URL").default("https://verdict-demo.vercel.app"),
  ),

  // Optional for Judge Mode UI deploys; required for live webhooks
  GITHUB_APP_ID: z.preprocess(
    emptyToUndefined,
    z.string().regex(/^\d+$/, "must be a numeric GitHub App ID").default("0"),
  ),
  GITHUB_APP_PRIVATE_KEY: z.preprocess(
    emptyToUndefined,
    z.string().default("-----BEGIN RSA PRIVATE KEY-----\nDEMO\n-----END RSA PRIVATE KEY-----"),
  ),
  GITHUB_WEBHOOK_SECRET: z.preprocess(emptyToUndefined, z.string().default("demo-webhook-secret")),
  GITHUB_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().default("demo-github-client-id")),
  GITHUB_CLIENT_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().default("demo-github-client-secret"),
  ),

  SANDBOX_IMAGE: z.preprocess(emptyToUndefined, z.string().default("verdict-sandbox:local")),
  SANDBOX_TIMEOUT_MS: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int("must be an integer number of milliseconds")
      .positive("must be greater than zero")
      .default(120000),
  ),
});

const environment = {
  NODE_ENV: process.env.NODE_ENV,
  LOG_LEVEL: process.env.LOG_LEVEL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  REDIS_URL: process.env.REDIS_URL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
  OPENAI_MODEL: process.env.OPENAI_MODEL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  GITHUB_APP_ID: process.env.GITHUB_APP_ID,
  GITHUB_APP_PRIVATE_KEY: process.env.GITHUB_APP_PRIVATE_KEY,
  GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET,
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
  SANDBOX_IMAGE: process.env.SANDBOX_IMAGE,
  SANDBOX_TIMEOUT_MS: process.env.SANDBOX_TIMEOUT_MS,
};

const parsedEnvironment = envSchema.safeParse(environment);

if (!parsedEnvironment.success) {
  const problems = parsedEnvironment.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment configuration:\n${problems}`);
}

export const env = parsedEnvironment.data;
