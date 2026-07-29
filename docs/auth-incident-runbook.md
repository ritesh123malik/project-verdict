# Production Auth Session Lifecycle, Refresh & Compromised Token Incident Runbook

This runbook documents Supabase Auth session refresh behavior, session TTL configuration, server-side revocation enforcement, and emergency response procedures for compromised GitHub OAuth tokens in **Verdict**.

---

## 1. Supabase Auth Session & Refresh Configuration

- **JWT Access Token TTL**: **1 Hour** (3600 seconds).
- **Refresh Token TTL**: **30 Days** (2,592,000 seconds), sliding window renewal.
- **Transparent Refresh Flow**:
  - `src/middleware.ts` intercepts incoming requests, calls `supabase.auth.getUser()`, and automatically refreshes expiring access tokens via HTTP-only cookie rotation without user UI flickering or disruption.
- **Concurrent Session Policy**:
  - Multi-tab and multi-device sessions share sliding refresh tokens; revoking via `supabase.auth.admin.signOut(userId, 'global')` immediately invalidates all active refresh tokens server-side.

---

## 2. Server-Side Session Revocation Protocol

When a session is revoked server-side:

1. Supabase invalidates the refresh token in `auth.refresh_tokens`.
2. The next API request hitting `middleware.ts` or an API route calling `supabase.auth.getUser()` receives a `401 Unauthorized` response.
3. The server immediately drops the user's scope and blocks database queries, preventing unauthorized data access even if the client UI has not yet reloaded.

---

## 3. Compromised GitHub OAuth Token Incident Response Runbook

In the event of a suspected or confirmed compromise of a user's GitHub OAuth token:

### Step 1: Immediate Server-Side Revocation (Verdict)

Run the emergency revocation script via `npx tsx scripts/revoke-user-session.ts --user-id=<SUPABASE_USER_ID>`:

```typescript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// Revoke all active sessions for the compromised user server-side
await supabase.auth.admin.signOut(userId, "global");
```

### Step 2: Invalidate Stored OAuth Tokens in Verdict DB

Delete or clear encrypted OAuth token records associated with the user in the database:

```sql
UPDATE "User" SET "encryptedAccessToken" = NULL WHERE "supabaseUserId" = '<SUPABASE_USER_ID>';
```

### Step 3: User Guidance for GitHub-Side Revocation

Instruct the user to immediately revoke Verdict's OAuth App access on GitHub:

1. Navigate to **GitHub Settings → Applications → Authorized OAuth Apps**.
2. Locate **Verdict Evaluation Pipeline** and click **Revoke access**.
3. Re-authenticate on Verdict to issue a fresh, secure token pair.
