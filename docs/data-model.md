# Verdict Data Model

This document outlines the core entities in the Verdict platform, explaining their roles in the verification pipeline and how they relate to one another. The database schema uses Prisma ORM and is backed by PostgreSQL.

## Entities

### `User`

Represents a GitHub user interacting with the platform.

- **Role**: Allows users to log in, view repositories, and check PR statuses.
- **Fields**: Captures basic identity details (`githubId`, `login`, `name`, `email`, `avatarUrl`).
- **Security Note**: Plaintext OAuth tokens and secrets are explicitly NOT stored here. Token storage is handled in the secure session layer via Supabase Auth GitHub provider tokens.

### `Repository`

Represents a GitHub repository that Verdict is tracking.

- **Role**: Scopes pull requests so we can analyze them on a per-repo basis.
- **Fields**: Tracks the `owner`, `name`, and combined `fullName` (e.g., `owner/name`), alongside a unique `githubId`.
- **Relationships**: Has many `PullRequest`s.

### `PullRequest`

Represents an individual pull request opened in a repository.

- **Role**: The central artifact of the verification pipeline.
- **Fields**: Tracks the `number`, `title`, `authorLogin`, and current `status`.
- **Relationships**:
  - Belongs to a `Repository` (`onDelete: Cascade` — if a repo is deleted, its PRs are deleted).
  - Has many `Claim`s.
  - Has one `TrustScore` (the aggregated result of verification).
- **Indexing**: Includes an index on `repositoryId` to optimize fetching all PRs for a specific repository.

### `Claim`

Represents a single verifiable statement extracted from a pull request.

- **Role**: The atomic unit of work that the LLM pipeline attempts to verify.
- **Fields**: Contains the extracted `content` statement.
- **Relationships**:
  - Belongs to a `PullRequest` (`onDelete: Cascade` — if a PR is deleted, its extracted claims are deleted).
  - Has many `VerificationRun`s.
- **Indexing**: Includes an index on `pullRequestId` for efficient retrieval of all claims tied to a PR.

### `VerificationRun`

Represents a single execution of the LLM pipeline attempting to verify a specific claim.

- **Role**: Tracks the status and outcome of verifying a claim.
- **Fields**: Captures the execution `status` (e.g., pending, completed) and the final `result` outcome.
- **Relationships**:
  - Belongs to a `Claim` (`onDelete: Cascade` — if a claim is removed, its verification history is cleared).
  - Has many `RetryAttempt`s.
- **Indexing**: Includes an index on `claimId` to rapidly pull the history of runs for a claim.

### `RetryAttempt`

Represents an attempt to re-run or recover a failed `VerificationRun`.

- **Role**: Useful for tracking flaky LLM calls or transient failures in the verification pipeline.
- **Fields**: Tracks the `attemptNumber` and any associated `log` output.
- **Relationships**:
  - Belongs to a `VerificationRun` (`onDelete: Cascade` — if the run is deleted, its retry logs are discarded).
- **Indexing**: Includes an index on `verificationRunId` to group retries efficiently.

### `TrustScore`

Represents the final computed score for a PR based on its claims and their verification outcomes.

- **Role**: The high-level signal shown to developers to indicate whether a PR is trustworthy.
- **Fields**: Contains the numerical `score` and a text `details` summary.
- **Relationships**:
  - Belongs to a `PullRequest` (`onDelete: Cascade` — if the PR is deleted, its score is dropped).
- **Indexing**: Because `pullRequestId` has a unique constraint ensuring a strict 1-to-1 relationship, the database natively creates a fast unique index here. No explicit `@@index` is necessary.

---

**Note on Relationships and Indexes**:
Every foreign key in the system uses `onDelete: Cascade`. Because the lifecycle of the data strictly flows downward (Repo -> PR -> Claim -> Run -> Retry), deleting a parent entity safely removes its dependent downstream workflow artifacts without leaving orphaned data.
Every foreign key involved in a one-to-many relationship (`repositoryId`, `pullRequestId`, `claimId`, `verificationRunId`) is explicitly indexed (`@@index`) because querying "fetch all X for Y" is the primary read pattern of this system.
