# CypherTrade — Copilot instructions

Follow [AGENTS.md](../AGENTS.md) and [GUIDELINES.md](../GUIDELINES.md). Read [KNOWLEDGE.md](../KNOWLEDGE.md) before editing.

Specialist agents in `.github/agents/` still follow this file: create the branch, prepend release notes, and record durable knowledge. Do not skip those steps because a specialist agent was selected.


## Branch before the first code edit

Before the first edit, run `git status --short` in each repo you will change. If it prints anything, ask the user to confirm before switching branches, pulling, or creating a branch. Do not stash, reset, commit, or discard those changes unless the user asks. If it prints nothing, check out `develop` (or `hotfix` for a hotfix), pull, then create the branch.

Date is `YYMMDD` in Asia/Kolkata. Slug is lowercase with hyphens.

- Feature: `feature/261207_slug` from `develop` → `develop` → `master`
- Bug: `bug/261207_slug` from `develop` → `develop` → `master`
- Hotfix: `bug/261207_slug` from `hotfix` → `hotfix` → `master`, then merge `hotfix` into `develop`

Same branch name in `cyphertrade-api` and `cyphertrade-app` when one issue touches both. Reuse this task's branch. Commit, push, and merge only when the user asks.

## Release notes and knowledge

Prepend [RELEASE_NOTES.md](../RELEASE_NOTES.md). Never append. Every entry includes branch, date, a short description, and these lines: Migrations, Restart, Directories / permissions, Seeders, Config (cockpit / bot / trading account). Use `none` or `unknown — confirm before release`.

Prepend [KNOWLEDGE.md](../KNOWLEDGE.md) only for invariants and deploy traps. Do not log every fix.

When the API side of a task changes, keep routes under `/api/v1/` and update `cyphertrade-api/docs/api-doc/` or `cyphertrade-api/docs/crons/` in the same task.
