# Local Development Setup

Follow these exact steps to go from a fresh `git clone` to a fully functioning local development environment for Verdict. This process should take approximately 10-15 minutes on a fresh machine.

## Prerequisites

Before starting, ensure you have the following installed:

- [Node.js (v20+)](https://nodejs.org/)
- [Docker & Docker Compose](https://www.docker.com/) (Required for local Supabase, Redis, and the execution Sandbox)
- Git

---

## Step-by-Step Setup

### 1. Clone and Install

Clone the repository and install the Node dependencies:

```bash
git clone <your-repo-url> verdict
cd verdict
npm install
```

### 2. Configure Environment Variables

Create your local `.env.local` file by copying the provided example:

```bash
cp .env.example .env.local
```

You must now populate `.env.local` with valid credentials:

- **Supabase URLs & Keys**: You will get these in Step 3 when you start Supabase locally.
- **Redis URL**: Set this to `redis://localhost:6379` (provided by Docker in Step 4).
- **OpenAI API Key**: Obtain a valid API key from your [OpenAI Dashboard](https://platform.openai.com).
- **GitHub App Credentials**: Follow the [GitHub OAuth Setup Guide](github-oauth-setup.md) to create your local GitHub App and retrieve the Client ID, Client Secret, App ID, Private Key, and Webhook Secret.
- **Sandbox Configuration**:
  - `SANDBOX_IMAGE=verdict-sandbox:latest`
  - `SANDBOX_TIMEOUT_MS=30000`

### 3. Start Local Supabase (Database & Auth)

We use the Supabase CLI to run a full local stack (PostgreSQL, GoTrue for Auth, etc.). Start the Supabase container stack (make sure Docker is running):

```bash
npx supabase start
```

When the command completes, copy the printed values into your `.env.local` file:

- `NEXT_PUBLIC_SUPABASE_URL` = (API URL)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (anon key)
- `SUPABASE_SERVICE_ROLE_KEY` = (service_role key)
- `DATABASE_URL` = (DB URL)
- `DIRECT_URL` = (The exact same printed DB URL)

### 4. Start Local Redis

In a new terminal window, start the Redis dependency required for the BullMQ background queues using Docker Compose:

```bash
cd docker
docker-compose -f docker-compose.local.yml up -d
cd ..
```

### 5. Build the Docker Sandbox Image

The Verdict worker relies on a secure, network-isolated Docker container to evaluate untrusted code. Build the sandbox image locally:

```bash
docker build -t verdict-sandbox:latest -f docker/sandbox.Dockerfile .
```

### 6. Run Database Migrations

With Supabase running and your `.env.local` populated with the `DIRECT_URL`, apply the Prisma schema to create the tables in your local database:

```bash
npx prisma migrate dev
```

### 7. Start the Background Worker

Verdict's architecture requires a dedicated worker process to consume jobs from the Redis queue and orchestrate the LLM agents and Sandbox execution. Open a new terminal and run:

```bash
npm run worker
```

_(Leave this terminal running. The worker will process verification jobs.)_

### 8. Start the Next.js Development Server

Finally, run the Next.js development server in your main terminal:

```bash
npm run dev
```

### 9. Verification

1. Open your browser to `http://localhost:3000`.
2. You should see the public landing page load without errors.
3. Click **Log in with GitHub**. You should be taken through the GitHub OAuth flow and successfully redirected back to the `/dashboard` route.
4. Try connecting a repository and submitting a PR—you should see the worker process in your terminal pick up the job and spin up a sandbox container!

---

## Troubleshooting

- **Environment Errors**: The app will refuse to start if any variable in `.env.local` is missing or invalid. Check the terminal output for strict Zod validation errors.
- **Database Connection Failed**: Ensure `npx supabase start` finished successfully and Docker is running.
- **Worker/Redis Errors**: Ensure the Redis container is running (`docker ps`) and the worker process is running in a separate terminal.
- **Sandbox Execution Fails**: Verify you successfully built the `verdict-sandbox:latest` image and that the Docker daemon is responsive.
- **OAuth Callback Fails**: Double-check that your GitHub App has `http://localhost:3000/auth/callback` registered as the Authorization callback URL.

For deeper architectural context, please refer to the main [Contributing Guide](../CONTRIBUTING.md).
