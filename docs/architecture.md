# Architecture boundaries

`app/` contains Next.js App Router entry points, root layout assets, and route-segment files only; it does not contain reusable business logic, database access, queue workers, or shared UI components.

`app/(dashboard)/` contains authenticated dashboard route segments only; it does not contain API handlers, shared layout infrastructure, or agent implementation.

`app/api/` contains Next.js route handlers and their request/response boundary code only; it does not contain reusable GitHub clients, database queries, or evaluation logic.

`src/agents/` contains independently testable evaluation-agent orchestration and agent-specific prompts or contracts; it does not contain HTTP route handlers, React components, or database-client setup.

`src/lib/` contains focused shared infrastructure modules whose home is not one of its named subdirectories; it is not a generic `utils` dumping ground and does not contain feature UI or agent behavior.

`src/lib/db/` contains Prisma client setup and database query helpers; it does not contain schema files, migrations, API handlers, or unrelated persistence abstractions.

`src/lib/queue/` contains BullMQ queue definitions plus producers and consumers; it does not contain agent decision logic, database queries, or Docker execution code.

`src/lib/github/` contains GitHub REST and GraphQL clients plus webhook-handling helpers; it does not contain API route files, UI, or provider-agnostic evaluation logic.

`src/lib/sandbox/` contains Docker sandbox execution and isolation helpers; it does not contain Docker image definitions, queue producers, or agent policy.

`src/types/` contains shared TypeScript types and interfaces; it does not contain runtime validation, application services, or component-specific props that are used nowhere else.

`src/hooks/` contains reusable dashboard-side React hooks; it does not contain server-only code, route handlers, or standalone components.

`components/` contains reusable React presentation components only; it does not contain route files, server integrations, or domain services.

`components/ui/` contains shadcn-generated UI primitives; it does not contain hand-authored Verdict compositions or business logic.

`components/verdict/` contains Verdict-specific composed React components; it does not contain generic primitives, route handlers, or agent implementation.

`prisma/` contains the Prisma schema and generated migration history; it does not contain Prisma client code, query helpers, or application domain logic.

`docker/` contains sandbox Dockerfiles and checked-in container configuration; it does not contain runtime execution logic, credentials, or local override files such as `*.local.yml`.

`.github/workflows/` contains GitHub Actions workflow definitions only; it does not contain application source code, reusable shell tooling, or secrets.

`tests/` contains automated tests only; it does not contain production modules, fixtures that carry real secrets, or CI workflow definitions.

`tests/unit/` contains isolated unit tests for single modules; it does not contain cross-service, database, queue, or Docker integration tests.

`tests/integration/` contains tests that exercise interactions across modules or services; it does not contain single-module unit tests or production fixtures.

`docs/` contains durable project documentation; it does not contain runtime configuration, source code, or generated build artifacts.
