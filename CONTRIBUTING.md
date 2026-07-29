# Contributing to Verdict

Welcome to the **Verdict** project! This document serves as the single canonical entry point for all contributors. Instead of duplicating information, this guide aggregates and links out to the specialized documentation covering our architecture, conventions, and infrastructure.

Whether you are a human developer or an AI coding assistant, **read through the linked documents** before proposing major changes. They establish the foundational constraints of the project.

---

## 1. Environment Setup

Before writing any code, you need a functioning local environment. Our stack relies on Next.js, Supabase (for database/auth), Redis (for queueing), and Docker (for the evaluation sandbox).

- **[Environment Setup Guide](docs/environment-setup.md)**: Start here. This covers the required Node.js version, global dependencies, and how to configure `.env.local`.
- **[Supabase Setup Guide](docs/supabase-setup.md)**: Explains how to spin up the local Supabase container, apply Prisma schema migrations, and generate the Prisma Client.

---

## 2. Architecture & Data Model

We use the Next.js App Router and a strictly separated directory structure to ensure testability and clear boundaries between UI, API, and core logic.

- **[Project Architecture](docs/architecture.md)**: Details the folder structure (e.g., why `src/agents/` is strictly separated from `app/`).
- **[Data Model](docs/data-model.md)**: Outlines the primary database entities (`User`, `Repository`, `PullRequest`, `EvaluationJob`, etc.) and their relationships.

---

## 3. Coding Standards & Conventions

To maintain a high-quality, readable codebase, we mechanically enforce formatting and linting alongside strict coding conventions.

- **[Coding Standards](docs/coding-standards.md)**: The definitive list of rules covering naming conventions, TypeScript strictness, error handling, accessibility, and security boundaries.
- **[Logging Conventions](docs/logging-conventions.md)**: How to use our structured logger instead of raw `console.log`. Covers appropriate log levels (`debug`, `info`, `warn`, `error`) and the requirement for context strings.

**Formatting Note**: We use Prettier (`npm run format`) and ESLint (`npm run lint`). The project is configured with a Husky pre-commit hook via `lint-staged` to enforce this formatting mechanically on commit.

---

## 4. UI & Design System

The project relies on a bespoke, Nike-inspired design system. We do not use Tailwind’s default utility classes indiscriminately.

- **[Design Token Mapping](docs/design-token-mapping.md)**: Defines the core aesthetics (monochrome palette, stark contrast, sharp 2px radii, 8px rhythm, fluid typography). **Never invent your own colors or spacing values.**
- **[Component Inventory](docs/component-inventory.md)**: A catalog of our existing, approved UI primitives (Buttons, Cards, Badges, Tables, etc.). Always reuse these components rather than writing custom HTML/div soup.

---

## 5. Security, Auth & The Sandbox

Given that Verdict autonomously executes AI-generated code, security is paramount.

- **[Authentication Architecture](docs/auth-architecture.md)**: Explains the Next.js middleware, session handling, and protected route strategies.
- **[GitHub OAuth Setup](docs/github-oauth-setup.md)**: How we securely request the minimum required GitHub scopes and instantiate our authenticated Octokit client.
- **[Sandbox Security](docs/sandbox-security.md)**: Details the threat model and the isolated, unprivileged Docker container used by the Sandbox Runner agent to execute untrusted code.

---

## 6. Git Workflow & CI/CD

Our CI pipeline guarantees that broken code does not reach the `main` branch.

### Git Conventions

We follow a structured Git workflow:

- **Branch Naming**:
  - `feat/description-of-feature` (e.g., `feat/github-webhook`)
  - `fix/description-of-bug` (e.g., `fix/auth-redirect`)
  - `chore/description` (e.g., `chore/dependency-updates`)
- **Commit Messages**: We use [Conventional Commits](https://www.conventionalcommits.org/).
  - Format: `<type>(<scope>): <subject>`
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
  - Example: `feat(api): add webhook signature validation`

### Continuous Integration / Continuous Deployment

- **[CI/CD Pipeline](docs/ci-cd.md)**: Explains the GitHub Actions workflow that runs `npx tsc --noEmit`, ESLint, and Prettier checks on every PR. It also details Vercel's automatic Preview and Production deployments.
