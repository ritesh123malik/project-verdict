# CI/CD Pipeline

This document explains the Continuous Integration (CI) and Continuous Deployment (CD) pipeline configured for the Verdict project.

Our goal is to establish an automated quality gate _before_ the bulk of the feature code is written, ensuring every single commit maintains a high bar of quality.

## Continuous Integration (CI)

Our CI pipeline runs on **every Pull Request (PR)** and every push to the `main` branch. It executes via GitHub Actions (`.github/workflows/ci.yml`).

### What Runs on PRs?

When a PR is opened or updated, the CI workflow checks out the code, installs dependencies, and executes the following checks:

1. **Type Checking**: Runs `npx tsc --noEmit`.
   - **Requirement**: This step is strictly enforced. A TypeScript compilation error will result in a failed job (Red X on your PR) and block the merge.
2. **Linting & Formatting**: Runs `npm run lint` and `npm run format`.
   - **Requirement**: Code must comply with ESLint and Prettier rules as defined in `docs/coding-standards.md`.
3. **Tests**: A placeholder step is configured. It gracefully succeeds if no tests exist (using `--passWithNoTests`), but is structurally wired to fail if tests are present and they fail.

### How to Fix a Failing CI Check

If you see a red X on your PR, the quickest way to diagnose it is to reproduce the failure locally. Run the same commands the CI pipeline runs:

- **Typecheck Failure**: Run `npx tsc --noEmit` in your terminal. This will surface exactly which files contain type errors. Fix the errors, commit, and push.
- **Lint Failure (Future)**: Run `npm run lint`.
- **Test Failure (Future)**: Run `npm run test`.

_Remember to push your fixes to your PR branch to re-trigger the workflow._

## Continuous Deployment (CD)

We rely on **Vercel's Native GitHub Integration** for Continuous Deployment, eliminating the need to maintain redundant, hand-rolled `.github/workflows/deploy.yml` configurations.

### What Happens When You Open a PR?

Vercel automatically listens for the PR event and spins up a **Preview Deployment**. You will get a unique, live URL for your PR where reviewers can test UI and functionality in an environment mirroring production.

### What Happens On Merge to Main?

When a PR is merged into the `main` branch (and assuming the CI workflow passes), Vercel automatically initiates a **Production Deployment**. Your code goes live instantly without any manual triggers.

## Common Issues & Tradeoffs

- **Caching**: The `actions/setup-node` step leverages the `npm` cache parameter. This caches `~/.npm` across runs to prevent downloading the internet on every PR, ensuring the CI completes in under 3 minutes.
- **Secrets**: If future tests require hitting a real database instance, secrets will be securely pulled from GitHub Actions Secrets and injected as environment variables. They are never hardcoded in `ci.yml`.
