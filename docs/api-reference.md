# Verdict API Reference

This document catalogs every API endpoint built across the Verdict platform (Volumes 1-4).

## General Principles

- **Authentication**: Unless otherwise specified, all endpoints require a valid Supabase session. If the user is authenticated in "Judge Mode" (via the `/judge` route), any endpoint performing a mutation (POST, PATCH, DELETE) will return a `403 Forbidden` response to ensure a read-only environment.
- **Data Format**: All endpoints consume and return JSON payloads.

---

## 1. Webhooks & Health

### `GET /api/health`

- **Introduced**: Volume 4
- **Auth Required**: No
- **Description**: Lightweight health check for uptime monitoring.
- **Response**: `{ status: "ok", timestamp: string }`

### `POST /api/webhooks/github`

- **Introduced**: Volume 2
- **Auth Required**: GitHub Webhook Signature Verification (`x-hub-signature-256`)
- **Description**: Entry point for all pipeline execution. Receives pull request events from GitHub, verifies the signature, and enqueues a verification job to Redis if the PR is opened, reopened, or synchronized.
- **Response**: `{ success: true, message: string }`

---

## 2. Repositories

### `GET /api/repositories`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns a list of repositories connected to the authenticated user.
- **Response**: Array of Repository objects.

### `DELETE /api/user/repositories/[id]`

- **Introduced**: Volume 3
- **Auth Required**: Yes (Blocked in Judge Mode)
- **Description**: Disconnects a repository from the user's account and deletes associated pipeline runs if cascaded.
- **Response**: `204 No Content` or `{ success: true }`

---

## 3. Pipeline Runs

### `GET /api/pipeline-runs`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns a paginated list of all pipeline runs for the user's connected repositories. Supports filtering by `repoId` and `status`.
- **Response**: `{ data: PipelineRun[], error?: string }`

### `GET /api/pipeline-runs/[id]`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns the core metadata for a specific pipeline run.

### `GET /api/pipeline-runs/[id]/full`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns a comprehensive view of the pipeline run, including all claims, evidence, retries, and the final trust score.

### `GET /api/pipeline-runs/[id]/evidence`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns the evidence bundle associated with the final evaluation of the pipeline run.

### `GET /api/pipeline-runs/[id]/trust-score`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns just the trust score breakdown and reasoning.

### `GET /api/pipeline-runs/[id]/logs`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns the raw execution logs from the sandbox worker for this run.

### `GET /api/pipeline-runs/[id]/retries`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns the history of Codex retry loops for this run, including failed attempts and the diffs generated.

---

## 4. Claims & Evidence

### `GET /api/claims/[claimId]`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Retrieves a specific testable claim extracted from a pull request.

### `GET /api/evidence-bundles/[id]`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Retrieves a specific evidence bundle, including test results, coverage changes, and static analysis findings.

---

## 5. Search

### `GET /api/search`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Global search endpoint for finding repositories, pipeline runs, and specific pull requests by name or ID.
- **Request**: Query parameter `q=<search_term>`
- **Response**: `{ results: SearchResult[] }`

---

## 6. Notifications

### `GET /api/notifications`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Retrieves the list of recent notifications for the authenticated user (e.g. completed pipeline runs).

### `PATCH /api/notifications/[id]/read`

- **Introduced**: Volume 3
- **Auth Required**: Yes (Blocked in Judge Mode)
- **Description**: Marks a specific notification as read.
- **Response**: `{ success: true }`

### `GET /api/user/notification-preferences`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Retrieves the user's notification settings.

### `PATCH /api/user/notification-preferences`

- **Introduced**: Volume 3
- **Auth Required**: Yes (Blocked in Judge Mode)
- **Description**: Updates the user's notification settings.

---

## 7. Telemetry & Analytics

### `GET /api/telemetry/pipeline-cost`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns aggregated token usage and estimated OpenAI API costs across pipeline runs.

### `GET /api/telemetry/retry-effectiveness`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns statistics on how often Codex successfully fixes a PR during a retry loop vs exhausting the retry cap.

### `GET /api/telemetry/stage-timing`

- **Introduced**: Volume 3
- **Auth Required**: Yes
- **Description**: Returns P50/P90 duration metrics for each pipeline stage (Analysis, Sandbox Execution, Evaluation).
