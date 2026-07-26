# Environment setup

Copy `.env.example` to `.env.local` and replace every empty value. Never commit `.env.local`; it is intentionally ignored. Start with `NODE_ENV=development` for local development. Next.js sets this value for its standard development and production commands, but keeping it in the local file makes the required runtime mode visible.

## Supabase and PostgreSQL

1. Create or select the Verdict project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **Project Settings → API**. Copy **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`, the **anon/public** key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the **service_role** key into `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is server-only and must never be exposed in browser code.
3. Open **Connect** in the project dashboard. Copy the transaction-pooler PostgreSQL URI into `DATABASE_URL` for Prisma runtime queries. Copy the direct PostgreSQL URI into `DIRECT_URL` for Prisma migrations. Replace the displayed password placeholders with the database password from **Project Settings → Database**.

## Redis

1. Provision a Redis database with the team's chosen hosted Redis provider or a local development Redis instance.
2. In that provider's database connection page, copy the TLS connection URI into `REDIS_URL`. It must include the protocol, host, port, and credentials when the provider supplies them; BullMQ uses this single URL for producers and workers.

## OpenAI

1. Open the [OpenAI API Keys page](https://platform.openai.com/api-keys) for the project that will run Verdict.
2. Create a restricted server-side key for the evaluation service and copy it immediately into `OPENAI_API_KEY`. The full key is shown once; do not put it in a client-prefixed variable.

## GitHub App

1. Create or select the Verdict GitHub App under **GitHub → Settings → Developer settings → GitHub Apps**. Use the app's **General** page as the source for the following values.
2. Copy the numeric **App ID** into `GITHUB_APP_ID`. Generate a private key under **Private keys**, download it, and paste its complete PEM contents into `GITHUB_APP_PRIVATE_KEY` (use escaped `\\n` if the hosting provider requires a one-line value).
3. Set a new random webhook secret in the app's **Webhook** section and copy that exact value into `GITHUB_WEBHOOK_SECRET`. Configure the app webhook URL after the public webhook route is implemented.
4. Copy the app's **Client ID** into `GITHUB_CLIENT_ID`. Under **Client secrets**, generate a client secret and copy it immediately into `GITHUB_CLIENT_SECRET`.

## Docker sandbox

1. Build or obtain the isolated sandbox image specified by the project's Docker setup.
2. Set `SANDBOX_IMAGE` to its immutable image name and tag, such as `verdict-sandbox:latest` during local development.
3. Set `SANDBOX_TIMEOUT_MS` to a positive whole-number millisecond limit, such as `300000` for five minutes. Do not set it to zero or leave it empty.

## Validate the configuration

Run `npm run dev`. Next.js loads `src/lib/env.ts` through `next.config.ts` at server startup, so missing or malformed values stop the application with errors that name only the relevant variable, never its secret value. For a production deployment, configure these same values in the deployment provider's environment-variable settings rather than uploading `.env.local`.
