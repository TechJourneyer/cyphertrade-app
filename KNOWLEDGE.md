# Knowledge

Read this before changing code. Add a note only when a later change would be wrong without it. Do not log every fix. Newest first, under Notes.

### YYYY-MM-DD — title (`branch-name`)
What to remember. Where it lives. What breaks if ignored.

## Notes

### 2026-12-06 — active repos only (`feature/261206_agent-workflow-instructions`)
Product work is only in `cyphertrade-api` and `cyphertrade-app`. Do not read or edit the old monolith for behavior. MySQL and Redis start with `cyphertrade-api`.

### 2026-12-05 — shipping baseline
- Features and ordinary bugs branch from `develop` and promote `develop` → `master`. Hotfixes branch from `hotfix` and promote `hotfix` → `master`, then `hotfix` merges back into `develop`.
- One issue that touches api and app uses the same branch name in both repos.
- Production auto-deploy pulls `main` only, outside market hours, rebuilds the repo that changed, and migrates inside the API container entrypoint. It does not seed, does not run `config:cache`, and does not deploy `.env`. `APP_KEY` must stay the same or stored Upstox credentials become unreadable. See `docs/deploy.md`.
- API runtime that must come back after an API change: Apache, Horizon, Laravel scheduler. Web is a separate container. MySQL and Redis stay up unless the change is about them.
- Local seeders run on `./setup.sh install` only. Later `./setup.sh start` or `restart` does not seed.
- Upstox token on the trading account is treated as expired around 03:30 IST. Connect from the UI before 09:15.
