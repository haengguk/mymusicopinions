---
name: wavespace-deploy
description: Prepare and deploy this Wavespace Spring Boot, React, and PostgreSQL repository to Cloudflare Pages, Render, and Neon. Use for release checks, migrations, smoke tests, and rollback; not ordinary feature work.
---

# Wavespace Deploy

Deploy this repository without losing user data or exposing secrets.

## Required context

Read these files before planning or changing deployment state:

1. `../../../AGENTS.md`
2. `../../../docs/deployment.md`
3. The current `application*.properties`, `Dockerfile`, `.env.example`, and `frontend/.env.example`

Treat `docs/deployment.md` as the provider and runbook source of truth. If code and the runbook differ,
report the mismatch and fix it only within the user's requested scope.

## Decide the operating mode

- For design or review requests, perform read-only inspection and return blockers and the safe order of work.
- For deployment preparation, edit local configuration and run local checks, but stop before mutating a live service.
- For an explicitly requested live deployment, confirm the exact target environment and backup state immediately
  before the first external mutation. Approval for one provider does not authorize changes to another provider or DNS.

## Preflight

Before deployment:

- Inspect the branch, worktree, remote, and intended production commit.
- Run the backend test suite and frontend lint and production build.
- Confirm Flyway owns the production schema and Hibernate uses `validate`.
- Confirm migrations succeed from an empty PostgreSQL database and validate against a restored production copy.
- Confirm production seed data, H2 Console, detailed error messages, and stacktraces are disabled.
- Check tracked files and diffs for `.env` files, database files, dumps, credentials, and generated artifacts.
- Confirm the frontend API URL and backend CORS origin match the exact deployed domains.
- Recheck current free-plan limits using official provider documentation.

Do not describe the release as ready while a required check is failing or unverified.

## Database safety

- Back up an existing database and test the restore before migrating it.
- Use Flyway V1 normally for an empty database.
- Baseline a non-empty imported database only once, after verifying its schema matches V1.
- Never enable `baseline-on-migrate` as a permanent shortcut.
- Never edit an applied migration or run `flyway clean` against shared or production data.
- Use a new migration and forward-fix for rollback-sensitive schema changes.

## Deployment order

Use this dependency order unless the runbook documents a safer exception:

1. Prepare and verify Neon PostgreSQL.
2. Deploy and verify the Render backend.
3. Configure and deploy Cloudflare Pages.
4. Tighten Render CORS to the final frontend origin.
5. Run the documented smoke tests, including an idle cold-start check.

Stop after the first failed stage. Keep the last known-good frontend, backend, and database state available;
do not continue changes in the hope that later stages will repair an earlier failure.

## Secret handling

- Show environment variable names and masked values only.
- Do not print provider connection strings, passwords, JWT keys, tokens, or full environment exports.
- Do not write real values to repository files or command history.
- If a secret appears in tracked content or tool output, stop deployment, report the exposure without repeating the
  value, and recommend rotation before continuing.

## Completion report

Report:

- Deployed environment, branch, and commit
- Frontend and backend public URLs
- Flyway version and whether backup restoration was verified
- Tests and smoke checks actually run, with failures separated from passes
- Remaining free-tier limitations and rollback point
- A concise Korean commit message when local files changed

Never claim that a provider mutation, test, migration, or rollback succeeded unless its result was observed.
