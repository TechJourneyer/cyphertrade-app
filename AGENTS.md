# CypherTrade agent instructions

One workflow for Cursor, Claude Code, GitHub Copilot, and any other tool that can read a file in the repo. Do not invent a second process.

Repos:

| Repo | Path | Role |
|------|------|------|
| `cyphertrade-api` | `/Applications/XAMPP/xamppfiles/htdocs/cyphertrade-api` | Laravel API. Active. |
| `cyphertrade-app` | `/Applications/XAMPP/xamppfiles/htdocs/cyphertrade-app` | Next.js app. Active. |

Coding standards stay in each repo's `GUIDELINES.md`. This file is git, release notes, and memory.

## How tools load this

You do not paste this before every prompt when the tool is pointed at the repo.

| Tool | What it reads by itself |
|------|-------------------------|
| Cursor | `.cursor/rules/workflow.mdc` on every chat, plus this file. The skill `.cursor/skills/cyphertrade-workflow/` loads when the task is a feature, bug, hotfix, branch, or release. |
| Claude Code | `CLAUDE.md`, which tells it to follow this file. |
| GitHub Copilot | `.github/copilot-instructions.md` on every chat. Specialist agents in `cyphertrade-app/.github/agents/` must follow the same rules. |
| Other tools | If the product has no instruction file, attach this `AGENTS.md` once to the project. Do not re-paste it each prompt. |

## Read first

On any code change in `cyphertrade-api` or `cyphertrade-app`:

1. Read `KNOWLEDGE.md` in the repo you are about to edit.
2. Create the branch (below) before the first code edit.
3. When the change is ready to ship, prepend `RELEASE_NOTES.md` in that same repo.

## Branches

Date is `YYMMDD` in `Asia/Kolkata`. Title becomes a lowercase slug: spaces to hyphens, drop anything that is not `a-z`, `0-9`, or `-`.

```
feature/261207_order-status-sync
bug/261207_horizon-stuck-after-deploy
```

| Kind | Cut from | Branch | Merge |
|------|----------|--------|-------|
| Feature | `develop` | `feature/YYMMDD_slug` | branch → `develop` → `master` |
| Bug | `develop` | `bug/YYMMDD_slug` | branch → `develop` → `master` |
| Hotfix (user said hotfix or production incident) | `hotfix` | `bug/YYMMDD_slug` | branch → `hotfix` → `master`, then merge `hotfix` into `develop` |

- New feature and bug branches come from `develop` only.
- Hotfix branches come from `hotfix` only.
- Never cut a feature or a normal bug from `main`, `master`, or `hotfix`.
- If one issue touches both api and app, use the exact same branch name in both repos.
- Reuse the branch already created for this task. Do not open a second one for follow-up edits.
- Create the branch locally. Commit only when the user asks. Push and merge only when the user asks.
- Do not create a branch for a question that does not change code.

Before the first edit of a new feature, bug, or hotfix, run `git status --short` in each repo you will change.

- If that command prints anything, stop and ask the user to confirm before you switch branches, pull, or create a branch. Do not stash, reset, commit, or discard those changes unless the user asks.
- If it prints nothing, check out `develop` (or `hotfix` when this is a hotfix), pull, then create the feature or bug branch.

```bash
TZ=Asia/Kolkata date +%y%m%d
git status --short
git fetch origin
git checkout develop          # or hotfix
git pull --ff-only
git checkout -b feature/261207_order-status-sync
```

## Release notes

File: `RELEASE_NOTES.md` in the repo that changed. Newest block goes directly under the title. Never append at the bottom.

Write an entry in the same task as the code change, before you call the task done. If both repos changed, write the same branch name in both files and say what each repo needs.

Every entry has all five operational lines. Use `none` when a line does not apply. Use `unknown — confirm before release` when you are not sure. Do not omit a line.

```markdown
## 2026-12-07 — `feature/261207_order-status-sync` — Order status sync

Short description of what shipped.

- Migrations: none
- Restart: API (Apache, Horizon, scheduler)
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none
```

What those lines mean:

- **Migrations** — name the migration. Production API entrypoint runs `migrate`. Say so when that is enough.
- **Restart** — API container (Apache, Horizon, scheduler), web container, or both. MySQL and Redis stay up unless this change needs them. Local restart is `./setup.sh restart` from `cyphertrade-api`. Production rebuild is `ct-build-api` and/or `ct-build-app`.
- **Directories / permissions** — path, owner, mode. Common cases: `storage`, `bootstrap/cache`, microservice `logs` and `locks`.
- **Seeders** — class name. Auto-deploy does not seed. Local `./setup.sh install` seeds once; later restarts do not.
- **Config** — cockpit, bot, or trading-account settings a person must change. Also `.env` keys. Auto-deploy does not deploy `.env` and must not run `config:cache`.

## Knowledge

File: `KNOWLEDGE.md` in the repo the fact belongs to. If both repos need it, write it in both.

Add a note only when a later change would be wrong without it: invariants, deploy traps, ordering, data assumptions, config that must not be cached. Skip routine fixes the code already explains. Newest first. Keep each note to a few lines: date, branch, what to remember, where it lives, what breaks if ignored.
