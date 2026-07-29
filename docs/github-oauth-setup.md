# GitHub OAuth Setup & Security Risk Assessment

This document outlines the steps to register a GitHub OAuth application and integrate it with Supabase Auth, along with explicit documentation of current security assumptions and open risks.

## 1. Registering the GitHub OAuth App

1. Go to **GitHub Settings** -> **Developer Settings** -> **OAuth Apps** -> **New OAuth App**.
2. **Application name**: Verdict (or Verdict Local for dev).
3. **Homepage URL**: Your live Vercel production URL (e.g., `https://verdict.vercel.app` or your custom domain). For local development, use `http://localhost:3000`.
4. **Authorization callback URL**:
   - **Local Dev**: `http://localhost:3000/auth/callback` (or `http://localhost:54321/auth/v1/callback` if strictly proxying through local Supabase).
   - **Production (GitHub -> Supabase)**: `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`
   - _Note on Supabase Settings:_ In your production Supabase dashboard under Authentication -> URL Configuration, you MUST set your **Site URL** to your Vercel production URL (e.g., `https://verdict.vercel.app`) so Supabase knows where to redirect the user after the GitHub callback.

## 2. Supabase Provider Configuration

1. In the Supabase Dashboard, navigate to **Authentication** -> **Providers** -> **GitHub**.
2. Enable the provider and paste the **Client ID** and **Client Secret** generated from GitHub.
3. **Crucial Step**: Ensure **Save Provider Tokens** is enabled if you need `session.provider_token` to be returned in the JWT for synchronous API calls.

---

## Security Requirements & Open Risks ⚠️

As per the acceptance criteria, this architecture must be secure by default. Below is the assessment of the current implementation against the prompt's security requirements.

### Scope Minimization (✅ Addressed)

We do **not** request broad repo admin scopes. The scopes are defined in `src/lib/github/scopes.ts` and only include `repo` (minimum required by GitHub OAuth to read private PRs) and `user:email`.

### CSRF Protection (✅ Addressed)

By delegating the OAuth flow entirely to Supabase Auth (`supabase.auth.signInWithOAuth`), the Supabase client automatically generates, sends, and validates the PKCE `code_verifier` and `state` parameters. This provides robust protection against Cross-Site Request Forgery (CSRF) on the login flow without needing custom validation logic.

### Token Storage Security (⚠️ OPEN RISK: NOT YET SOLVED)

Currently, `src/lib/github/client.ts` relies on `session.provider_token` provided dynamically by Supabase.

**The Risk**:
For background jobs (like the pipeline running asynchronously from a webhook), the user's active session is not available. To act on behalf of the user in the background, we must extract and persist the GitHub Access Token in our own database.

**The Requirement**:
GitHub access tokens **MUST NOT** be stored in plaintext in the `User` table.

**Next Steps Required**:
Before implementing background workers, we must implement an Encrypted Column (e.g., using `pgcrypto` or Prisma middleware) or use a Supabase Vault to store the GitHub token at rest. **Do not silently ship a plaintext token column.**
