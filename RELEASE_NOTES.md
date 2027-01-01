# Release notes

Newest entry first. Put the next `##` block directly under this paragraph. Do not append at the bottom.

## 2027-01-01 — `feature/270101_analytics-token-expiry-alert` — Show analytics token expiry

Admin Analytics token shows the expiry date and days remaining from the API. The date turns to a warning when 4 days or fewer remain, when the token has expired, or when the expiry cannot be read.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-30 — `feature/261230_admin-ops-convenience` — Owner labels, profile, and admin session screens

Admin trade, order, and bot lists show the owner and can filter by user. Those admin lists ignore the personal account switcher so another user's rows stay visible. Logout clears the cached account list and the selected account, so the next sign-in does not inherit the previous user's account. Traders get Accounts in the sidebar, Connect on a disconnected account, Profile for Telegram and password, recent dashboard activity, and CSV export. Admins get Session, Explain day, Failed jobs, and a read-only All accounts view. Bot pause stays on the pause button, and Edit Bot is owner-only. Edit Bot disables strategy and account while the API reports an open trade, and it does not send those fields on save.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-30 — `feature/261230_one-active-bot-per-user` — Show the API reason when resume fails

Pause and resume now show the API message, such as asking to pause the current bot first, instead of a raw 422 status.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-25 — `feature/261225_telegram-test-messages` — Telegram test messages

The users screen can send a sample alert or a custom note to a linked user's Telegram.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-15 — `bug/261215_sandbox-token-when-off` — Hide sandbox token when sandbox is off

Sandbox Token stays hidden while Sandbox Mode is No. On an existing account the token is entered in Terminal Connection, and only after Sandbox Mode is Yes.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-15 — `feature/261215_account-urls-and-funds` — Upstox app URLs and funds check

The bot pages and the trading account page show the Upstox redirect URL, postback URL, and notifier webhook endpoint. The trading account page can check available funds.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-13 — `feature/261213_telegram-alerts` — Telegram alerts

The users screen can save a mobile number and show the one-time Telegram link. The dashboard shows the morning funds check: available funds, what active bots still need, and any shortfall.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-07 — `feature/261207_deploy-revision` — Running revision in the footer

Every signed-in page shows the web branch, commit, and deploy time beside the API revision. `ct-build-app` stamps the web image. Local dev reads the git checkout.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-07 — `feature/261207_cancel-state-and-session-trades` — Cancel state and session trades

The orders list can filter "Not sent" separately from "Cancelled". The dashboard live market session links every trade and shows entry trigger, entry price, and the live market price apart. P&L stays blank until the entry order fills.

- Migrations: none
- Restart: web
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

## 2026-12-06 — `feature/261206_agent-workflow-instructions` — Agent workflow instructions

Shared instructions for Cursor, Claude, and Copilot. Feature and bug branches start from `develop`. Release notes go at the top. Agents no longer use the old monolith as a reference.

- Migrations: none
- Restart: none
- Directories / permissions: none
- Seeders: none
- Config (cockpit / bot / trading account): none

Each entry needs the branch name, the date, a short description, and all five lines below. Use `none` when nothing applies. Use `unknown — confirm before release` when it is not known yet.

```markdown
## YYYY-MM-DD — `feature/YYMMDD_slug` — short title

One or two sentences.

- Migrations:
- Restart:
- Directories / permissions:
- Seeders:
- Config (cockpit / bot / trading account):
```

Restart is one of: `none`, `API (Apache, Horizon, scheduler)`, `web`, `both`.
