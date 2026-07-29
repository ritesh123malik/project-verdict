# Coding standards

These rules apply to all production and test TypeScript unless a more specific project instruction says otherwise. Formatting details owned by a formatter are intentionally not repeated here.

## Naming (Mechanically Enforced)

Use kebab-case filenames, PascalCase React component names, camelCase functions and variables, and PascalCase names for types, interfaces, and enums. Name booleans as a question or state, and name functions for the action they perform. (Note: Naming formats are mechanically enforced by ESLint's `@typescript-eslint/naming-convention`, though semantic naming like booleans as questions remain convention).

- Good: `claim-summary.tsx` exports `ClaimSummary`; `isComplete` is a boolean; `collectEvidence()` performs collection.
- Bad: `ClaimSummary.tsx` exports `claim_summary`; `complete` is an ambiguous boolean; `doStuff()` hides its action.

## Types and interfaces (Mechanically Enforced)

Use an `interface` for an object shape intended to be implemented or extended across a module boundary. Use a `type` for unions, intersections, primitives, mapped types, and local object compositions. Do not use `any`; an unavoidable external boundary must use `unknown` first and include a comment explaining the narrow, documented exception. (Note: `no-explicit-any` and `no-empty-object-type` are mechanically enforced by ESLint).

- Good: `interface VerificationPlan { claims: Claim[] }` and `type JobStatus = "queued" | "running" | "complete"`.
- Bad: `type VerificationPlan = { claims: Claim[] }` when consumers must extend it, or `const payload: any = body` without a documented boundary reason.

## Imports and exports (Mechanically Enforced)

Use named exports for modules. Default exports are allowed only where Next.js requires them: `page.tsx`, `layout.tsx`, and route-handler files. Import from a module's direct public file unless an approved barrel is present. (Note: `import/no-default-export` and `import/order` are mechanically enforced by ESLint).

- Good: `export function collectEvidence() {}` and `import { collectEvidence } from "@/src/agents/collector"`.
- Bad: `export default function collectEvidence() {}` in a library module, or importing from an internal implementation path when its public module is available.

## Barrel files

Avoid barrel files by default. Introduce an `index.ts` only after a folder has five or more deliberate public exports and the barrel presents a stable public boundary; it must not re-export private implementation modules.

- Good: `src/agents/index.ts` exports five documented agent contracts used by other folders.
- Bad: adding `src/lib/index.ts` to re-export two unrelated helpers merely to shorten imports.

## Asynchronous code

Use `async`/`await` for asynchronous control flow. Return or await every promise, and keep concurrent work explicit with `Promise.all` when the tasks are independent. Do not use `.then()`, `.catch()`, or floating promises in application code.

- Good: `const installation = await getInstallation(installationId);`.
- Bad: `getInstallation(installationId).then(saveInstallation);`.

## Errors

All expected and unexpected errors in application code must be thrown as a subclass of `AppError` (defined in `src/lib/errors.ts`) or handled using the standardized wrapper.

- **API Routes:** Must be wrapped in `withErrorHandler` from `src/lib/api-error-handler.ts`. This ensures all unhandled throws are logged via `logger` with context and returned to the client as structurally consistent JSON (e.g., `{ "error": { "code": "NOT_FOUND", "message": "..." } }`) without leaking stack traces.
- **Error Boundaries:** Next.js client error boundaries (e.g. `app/error.tsx`, `app/(dashboard)/error.tsx`) must provide a fallback UI with an accessible `role="alert"` and an option to recover or retry.
- **Logging & Swallowing:** Never swallow an error silently. Every catch block must either recover fully, rethrow as a typed `AppError`, or log the error via `logger.error` before gracefully degrading.

- Good: `throw new NotFoundError("User not found");`
- Bad: `throw new Error("User not found");` (Returns 500 without specificity)
- Bad: `try { await doWork(); } catch { return null; }` (Swallows error completely)

## TypeScript strictness

Keep `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, and `exactOptionalPropertyTypes` enabled. Code must account for missing indexed values, mark inherited overrides, and distinguish an omitted optional property from a property explicitly set to `undefined`.

- Good: `const firstClaim = claims[0]; if (firstClaim !== undefined) evaluate(firstClaim);`, `override run() {}`, and `const options: { retry?: number } = {};`.
- Bad: `evaluate(claims[0]);`, redefining a base method without `override`, or `const options: { retry?: number } = { retry: undefined };`.

## Comments

Comments explain why a non-obvious choice, constraint, or trade-off exists; they never narrate what the following code already states. Remove comments that become untrue after a change.

- Good: `// GitHub retries webhook delivery, so this key makes processing idempotent.`
- Bad: `// Process the webhook.` immediately above `processWebhook(event)`.

## Logging

Do not use raw `console.log`, `console.error`, `console.warn`, or `console.info` in application code. Always use the structured logger imported from `src/lib/logger.ts`, which requires a context string to trace the log to its emitting module and supports `LOG_LEVEL` environment-driven filtering.

- Good: `logger.info("github-webhook", "Received pull_request event", { pr: payload.number });`
- Bad: `console.log("Got webhook payload", payload);`

## Security and untrusted input

The rule is: never trust GitHub webhook payloads or PR content as safe input. Treat them as untrusted data: authenticate webhook delivery, validate structure before use, avoid interpolating them into shell commands, and execute candidate code only through the sandbox boundary.

- Good: `const event = parseWebhookPayload(requestBody);` before reading `event.repository`.
- Bad: `await exec(\`git clone ${payload.repository.clone_url}\`);` using unvalidated payload content in a shell command.

## Environment configuration (Mechanically Enforced)

Read environment variables only through `src/lib/env.ts`; no other module may read `process.env` directly. Next.js loads that module through `next.config.ts` at startup. Consume its exported object only from server code; no client component may import it, and only `NEXT_PUBLIC_` values may ever be exposed to the client bundle. (Note: `no-process-env` is mechanically enforced by ESLint).

- Good: `import { env } from "@/src/lib/env"; await createClient(env.REDIS_URL);`.
- Bad: `await createClient(process.env.REDIS_URL);` in a queue module.

## UI design tokens

When component work begins, use only values and tokens defined by the project's design specification; do not invent colors, spacing, typography, radius, shadows, or other visual values in a component. Prefer an existing token or request a design decision when none fits.

- Good: `className="rounded-[var(--rounded-lg)]"` when `--rounded-lg` is defined by the design system.
- Bad: `className="rounded-[17px] bg-[#123456]"` because neither value is an approved design token.

## Accessibility

Use semantic HTML first: landmarks, headings, buttons, links, lists, tables, and form controls must express their native meaning. Add ARIA only when semantic HTML cannot represent the interaction, and never replace a native control with div-soup.

- Good: `<button type="button" aria-expanded={isOpen}>Filters</button>` for an interactive disclosure control.
- Bad: `<div role="button" onClick={toggleFilters}>Filters</div>` for a standard button.

## Testing boundaries

Each module must be independently testable: inject or pass external dependencies at its boundary, keep side effects at edges, and test observable behavior rather than private implementation details.

- Good: `createGitHubClient({ fetch })` accepts its transport dependency for a unit test.
- Bad: a module imports a live global client internally and requires network access to test one branch.
