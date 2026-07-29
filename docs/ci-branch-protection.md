# Production CI Pipeline & Branch Protection Configuration

This document specifies the GitHub Actions CI workflow, security scanning integrations, and GitHub Branch Protection rules for **Verdict**.

---

## 1. CI Pipeline Architecture ([`.github/workflows/ci.yml`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/.github/workflows/ci.yml))

The pipeline executes in two distinct stages to maximize developer feedback speed:

### Stage 1: Fast Parallel Jobs

1. **Lint & Typecheck (`lint-and-typecheck`)**: Runs `npx tsc --noEmit` and `npm run lint`.
2. **Security Vulnerability Audit (`security-audit`)**: Runs `npm audit --audit-level=high` to block known high-severity vulnerability dependencies.
3. **Production Build Test (`build-test`)**: Runs `npx next build` to guarantee compilation.

### Stage 2: Dependent Integration Job

4. **Integration & Worker Tests (`integration-test`)**: Runs `npx tsx scripts/test-worker-process.ts` after Stage 1 jobs pass.

---

## 2. GitHub Branch Protection Policy (Enforced on `main`)

To prevent direct pushes or merging broken/vulnerable PRs, the following rules must be enabled under **GitHub Repository Settings → Branches → Add Rule (`main`)**:

### Required Settings Matrix

- [x] **Require a pull request before merging**:
  - Required approvals: `1`
  - Dismiss stale pull request approvals when new commits are pushed: `Enabled`
- [x] **Require status checks to pass before merging**:
  - Require branches to be up to date before merging: `Enabled`
  - **Required Status Checks (Exact Job Names)**:
    1. `Lint & Typecheck`
    2. `Security Vulnerability Audit`
    3. `Production Build Test`
    4. `Integration & Worker Tests`
- [x] **Require conversation resolution before merging**: `Enabled`
- [x] **Do not allow bypassing the above settings**: `Enabled` (Applies to repository admins)

---

## 3. Dependabot Security Automation ([`.github/dependabot.yml`](file:///Users/ritesh/Documents/Codex/2026-07-27/project-verdict-an-autonomous-ai-evaluation/.github/dependabot.yml))

- Scans `npm` dependencies daily for security advisories.
- Automatically opens PRs for security updates, which must pass `Security Vulnerability Audit` before merging.

---

## 4. Verification Checklist

- [x] Fast checks (`lint-and-typecheck`, `security-audit`, `build-test`) run in parallel.
- [x] Failing status checks block PR merges via GitHub Branch Protection.
- [x] High-severity npm vulnerabilities block the `security-audit` gate.
- [x] All secrets injected via GitHub Actions repository secrets.
