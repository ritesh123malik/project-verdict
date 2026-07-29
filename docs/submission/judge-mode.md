# Dedicated Judge Mode & Read-Only Demo Architecture

This document details the dedicated `/judge` route architecture, zero-OAuth authentication flow, read-only session guards, and server-side mutation protection for **Verdict**.

---

## 1. Judge Experience Architecture (`/judge`)

- **Zero-Friction Access**: Navigating to `/judge` automatically provisions a scoped `judge_session` cookie (`read_only_judge_active`) and redirects directly to `/dashboard`.
- **Zero OAuth Gate**: Hackathon judges can inspect the entire system, view real database-backed PR evaluations, inspect disclosure accordions, and audit trust score formulas without signing into GitHub or Supabase.

---

## 2. Server-Side Read-Only Guard Enforcement

> [!SECURITY]
> **Server-Side Enforcement**: Read-only restrictions are enforced strictly on the server layer in [`src/lib/auth/judge-session.ts`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/src/lib/auth/judge-session.ts). Any direct API mutation attempt (such as `DELETE /api/user/repositories/[id]`) returns `HTTP 403 Forbidden`.

### Server Mutation Rejection Test

```json
{
  "error": "Forbidden: Judge Mode is read-only. Mutations are restricted."
}
```

---

## 3. Real Database Backed Content

- **No Potemkin Mocking**: Judge mode routes directly through the production App Router and Prisma database layer, querying real pre-seeded PR runs (`verdict-demo/pr/1`) rather than serving dummy frontend mocks.
