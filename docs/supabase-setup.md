# Supabase Setup Guide

This guide walks through configuring a fresh Supabase project for the Verdict application. It ensures you use the correct connection strings for serverless environments (pooled vs. direct) and securely configure the environment.

## 1. Create a Supabase Project

1. Go to [database.new](https://database.new) and create a new project.
2. Store the database password securely (you will need it for the connection string).
3. Wait for the database to provision.

## 2. Obtain Connection Strings

To support Next.js serverless functions without exhausting database connections, you **must** use the connection pooler.

1. In the Supabase Dashboard, go to **Project Settings > Database**.
2. Scroll to the **Connection string** section.
3. Make sure **Use connection pooling** is checked.
4. Copy the connection string (it should look like `postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`). This is your pooled string.
5. Uncheck **Use connection pooling** (or change the port from `6543` to `5432`) to get the direct connection string.

## 3. Configure Local Environment

Create or edit your `.env.local` file and add the following keys.

```bash
# Found in Project Settings > API
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUz...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUz...

# Database Connection
# IMPORTANT: DATABASE_URL must use the POOLED connection (port 6543)
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"

# IMPORTANT: DIRECT_URL must use the DIRECT connection (port 5432)
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

_Note: Replace `[password]` with your database password. The `?pgbouncer=true&connection_limit=1` parameters ensure Prisma behaves nicely with Supabase's transaction pooler._

## 4. Run the Initial Migration

Prisma needs the `DIRECT_URL` to run schema migrations and the `DATABASE_URL` to run standard queries. Ensure both are configured in your `.env` (or run dotenv with `.env.local`).

Execute the migration:

```bash
npx dotenv -e .env.local -- npx prisma migrate dev --name init
```

## 5. Verify Setup

1. Go to the **Table Editor** in the Supabase Dashboard.
2. You should see all 7 tables created: `User`, `Repository`, `PullRequest`, `Claim`, `VerificationRun`, `RetryAttempt`, and `TrustScore`.
3. Check that the columns match the definitions in `prisma/schema.prisma`.

## Security Notes

- **Row Level Security (RLS)**: By default, Prisma creates tables without RLS enabled. RLS policies are now enforced per the Authentication architecture, ensuring tables do not remain exposed without RLS in production.
- **Service Role Key**: The `SUPABASE_SERVICE_ROLE_KEY` bypasses all RLS. It is strictly limited to server-side usage. We structurally enforce this via the `server-only` package in `src/lib/db/supabase-server.ts`.
