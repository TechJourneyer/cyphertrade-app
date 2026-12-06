---
name: cyphertrade-workflow
description: Creates CypherTrade feature, bug, and hotfix branches, prepends release notes, and records durable knowledge. Use when starting a feature, bug, hotfix, or issue, creating a git branch, preparing a release, writing release notes, or changing deploy, migration, seeder, permission, Horizon, scheduler, cockpit, bot, or trading-account configuration in cyphertrade-api or cyphertrade-app.
---

# CypherTrade workflow

Full rules: [AGENTS.md](../../../AGENTS.md) at the repo root. Read `KNOWLEDGE.md` before editing.

## 1. Classify

- User asked for a feature → `feature/`, base `develop`
- User asked for a bug or issue, and did not say hotfix → `bug/`, base `develop`
- User said hotfix, production incident, or fix on the live branch → `bug/`, base `hotfix`

If feature vs bug is obvious from the request, do not ask. Ask only when hotfix vs a normal bug would change the base branch and the user did not say.

## 2. Name

```bash
TZ=Asia/Kolkata date +%y%m%d
```

Slug: lowercase, hyphens, no spaces. Pattern: `{feature|bug}/YYMMDD_slug`

Examples:

- `feature/261207_order-status-sync`
- `bug/261207_horizon-stuck-after-deploy`

One issue in both repos uses this exact name in both:

- `/Applications/XAMPP/xamppfiles/htdocs/cyphertrade-api`
- `/Applications/XAMPP/xamppfiles/htdocs/cyphertrade-app`

Reuse the name if this task already has a branch.

## 3. Create

```bash
git status --short
git fetch origin
git checkout develop    # hotfix when this is a hotfix
git pull --ff-only
git checkout -b feature/261207_order-status-sync
```

Stop if the worktree is dirty on another branch. Do not stash, reset, commit, or push unless the user asks.

## 4. Release note

Prepend under the title in `RELEASE_NOTES.md`. Do not append.

```markdown
## 2026-12-07 — `feature/261207_order-status-sync` — Order status sync

One or two sentences.

- Migrations:
- Restart:
- Directories / permissions:
- Seeders:
- Config (cockpit / bot / trading account):
```

Fill every line with `none`, a concrete action, or `unknown — confirm before release`.

Restart values that match this system: `API (Apache, Horizon, scheduler)`, `web`, `both`, or `none`. Production rebuild commands are `ct-build-api` and `ct-build-app`. Auto-deploy already migrates on API container start, does not seed, does not run `config:cache`, and does not deploy `.env`.

## 5. Knowledge

Prepend to `KNOWLEDGE.md` only when a future change would be wrong without the note. Skip ordinary bugfixes.

```markdown
### 2026-12-07 — title (`feature/261207_order-status-sync`)
What to remember. File or config where it lives. What breaks if ignored.
```
