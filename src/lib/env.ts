import { z } from "zod";

const requiredString = z.string({ required_error: "is required" }).trim().min(1, "is required");
const requiredUrl = requiredString.pipe(z.string().url("must be a valid URL"));
const requiredPositiveInteger = requiredString.pipe(
  z.coerce
    .number()
    .int("must be an integer number of milliseconds")
    .positive("must be greater than zero"),
);

const envSchema = z.object({
  // Runtime
  NODE_ENV: z.enum(["development", "test", "production"]),

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: requiredUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: requiredString,
  SUPABASE_SERVICE_ROLE_KEY: requiredString,

  // PostgreSQL
  DATABASE_URL: requiredUrl,
  DIRECT_URL: requiredUrl,

  // Redis
  REDIS_URL: requiredUrl,

  // OpenAI
  OPENAI_API_KEY: requiredString,

  // GitHub App
  GITHUB_APP_ID: requiredString.regex(/^\d+$/, "must be a numeric GitHub App ID"),
  GITHUB_APP_PRIVATE_KEY: requiredString,
  GITHUB_WEBHOOK_SECRET: requiredString,
  GITHUB_CLIENT_ID: requiredString,
  GITHUB_CLIENT_SECRET: requiredString,

  // Docker sandbox
  SANDBOX_IMAGE: requiredString,
  SANDBOX_TIMEOUT_MS: requiredPositiveInteger,
});

const environment = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  REDIS_URL: process.env.REDIS_URL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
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
