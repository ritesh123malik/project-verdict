# Production Deployment Checklist

Run through this checklist before and after every production deploy to Vercel to ensure the full stack (App, Supabase, GitHub OAuth, and Environment Variables) is functioning securely and correctly outside of localhost.

## Pre-Deployment Verification

- [ ] **CI Passing:** Confirm that the CI pipeline (`tsc --noEmit`, ESLint, Prettier) passed successfully for the target commit. Do not deploy manually bypassing CI.
- [ ] **Environment Variables Audit:** Review the `.env.example` file and ensure every required variable is configured in the Vercel Dashboard for the Production environment.
  - Required Vercel Env Vars:
    - `NODE_ENV` (automatically set to `production` by Vercel)
    - `LOG_LEVEL` (set to `info` or `warn` for production)
    - `NEXT_PUBLIC_SUPABASE_URL`
    - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    - `SUPABASE_SERVICE_ROLE_KEY`
    - `DATABASE_URL` (connection pooling URL for runtime)
    - `DIRECT_URL` (direct connection URL for Prisma migrations, if applicable)
    - `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
    - `OPENAI_API_KEY`
- [ ] **Database Migrations:** Ensure the production Supabase instance is up to date with the latest Prisma migrations (`npx prisma migrate deploy`).
- [ ] **RLS Policies:** Verify that Row Level Security (RLS) is active on all production tables.
- [ ] **Dev Bypasses:** Check for any accidental `if (process.env.NODE_ENV !== 'production')` shortcuts that might have leaked insecure auth bypasses into production code.

## Post-Deployment Verification

- [ ] **Public Landing Page:** Visit the live production URL in an incognito window. The landing page should load with zero authentication required.
- [ ] **GitHub OAuth Flow:** Click "Log in with GitHub".
  - Ensure you are redirected to GitHub and back successfully.
  - _Note: The Vercel URL must be added to the GitHub OAuth App's "Homepage URL" and Supabase must have the correct "Callback URL" registered._
- [ ] **Dashboard Access:** Confirm you are successfully routed to the protected dashboard (`/dashboard`) after login.
- [ ] **Logs Check:** Check the Vercel Function Logs for any immediate runtime errors or unhandled exceptions during the OAuth flow.
- [ ] **Accessibility (A11y):** Perform a quick keyboard navigation and screen reader check on the live site to ensure production build optimizations didn't strip ARIA roles or break semantic HTML.
- [ ] **Cold-Start Latency:** Note any significant delays in serverless functions (like the OAuth callback or Dashboard data fetch). If latency is unacceptable, document it for future warm-up configurations.
