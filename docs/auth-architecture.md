# Authentication Architecture

This document describes the authentication flow and the security boundary strategy for the Verdict platform. We use **Supabase Auth** integrated with Next.js App Router.

## Request-to-Response Auth Flow

When a user logs in via GitHub and subsequently requests a protected route, the following precise sequence occurs:

### Phase 1: GitHub OAuth Flow (Supabase Delegated)

1. **User Initiates Login**: The user clicks "Sign in with GitHub" on the client.
2. **Supabase Redirection**: The client calls `supabase.auth.signInWithOAuth({ provider: 'github', scopes: 'repo user:email' })`. Supabase automatically generates PKCE `state` and `code_verifier` parameters to protect against CSRF.
3. **GitHub Consent**: The user is redirected to GitHub, shown exactly the scopes requested, and grants consent.
4. **Callback Processing**: GitHub redirects back to the configured Supabase callback URL (e.g., `https://<project>.supabase.co/auth/v1/callback`) with an authorization code.
5. **Token Exchange**: Supabase securely exchanges the code for a GitHub Access Token, links the GitHub identity to a Supabase User record, and issues a JWT session to the browser (set as an HttpOnly cookie).

### Phase 2: Protected Route Request

1. **Request Hits Middleware**: The incoming request hits `src/middleware.ts` before reaching the Next.js router.
2. **Session Check**: The middleware instantiates `@supabase/ssr` using cookies. It calls `supabase.auth.getSession()` which quickly decodes and validates the local JWT session cookie (fast, no database round-trip).
3. **Routing Decision**:
   - _If the route is public_ (e.g., `/`, `/login`), the middleware allows the request to proceed.
   - _If the route is protected_ (e.g., `app/(dashboard)/**`) and the session is **missing**, the middleware issues a `307 Temporary Redirect` to `/login`.
   - _If the route is `/login`_ and the session is **present**, the middleware redirects to the dashboard.
4. **Server Component Access**: Once passed through middleware, Server Components (and API routes) call `getSession()` from `src/lib/auth/session.ts` to securely retrieve the logged-in user context.
5. **Database Query (The Actual Security Boundary)**: The server queries the database. This query executes under the user's authenticated context (via the anon key and auth token).
6. **Row Level Security (RLS)**: The Postgres database enforces RLS policies. Even if a bug in the application layer attempts to query another user's `Repository` or `PullRequest`, the database engine will reject or filter out those rows because the `auth.uid()` does not match the record owner.

## Why Middleware is Not Enough

Middleware route redirection is a **UX convenience**, not a true security boundary. A determined attacker might find an unguarded API endpoint, or a developer might forget to list a route in the middleware matcher.

The **true security boundary is Row-Level Security (RLS)**.

## Row Level Security (RLS) Baseline

Every table containing user-owned data has RLS enabled. Below is the baseline RLS strategy applied via SQL migrations in Prisma.

### `User` Table

- **SELECT**: Users can only select their own row (`supabaseUserId = auth.uid()`).
- **INSERT/UPDATE/DELETE**: Controlled via service-role only (handled during OAuth sign-in).

### `Repository` Table

- **SELECT / UPDATE / DELETE**: Users can only interact with repositories where `userId` matches their `User.id` (via relational lookup to `auth.uid()`).
- **INSERT**: Users can only insert repositories tied to their own `User.id`.

### `PullRequest`, `Claim`, `VerificationRun`, `RetryAttempt`, `TrustScore`

Since these tables flow hierarchically down from `Repository`:

- **SELECT / INSERT / UPDATE / DELETE**: Allowed only if the parent `Repository` belongs to the authenticated user.
  - E.g., for `PullRequest`, the policy joins against `Repository` to ensure the repository belongs to the `auth.uid()`.

## Explicit SQL Policies (Implemented in Migration)

_See `prisma/migrations/.../migration.sql` for the raw SQL implementation._

A sample policy for `Repository` reads:

```sql
ALTER TABLE "Repository" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only read their own repositories."
  ON "Repository"
  FOR SELECT
  USING (
    "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()
    )
  );
```
