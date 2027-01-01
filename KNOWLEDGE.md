# Knowledge

Read this before changing code. Add a note only when a later change would be wrong without it. Do not log every fix. Newest first, under Notes.

### YYYY-MM-DD — title (`branch-name`)
What to remember. Where it lives. What breaks if ignored.

## Notes

### 2027-01-01 — analytics token expiry is an API field (`feature/270101_analytics-token-expiry-alert`)
The Analytics token page must show `expires_at` and `expires_in_days` from `/market/broker-credentials`. Do not decode the token in the browser, and do not invent an expiry from the save date. The secret never comes back from that endpoint.

### 2026-12-30 — admin lists show the owner (`feature/261230_admin-ops-convenience`)
Admin trade, order, and bot screens must keep the owner label and user filter. Those admin lists must not send the personal account switcher's `account_id`, or another user's rows disappear. Trader lists still scope by account. Logout must clear the React Query cache and the persisted account switcher. The account list query key includes the signed-in user id. If the next user inherits the previous account id, trader orders and bots look empty. Profile is the trader's own Telegram link and password page. Admin All accounts is read-only; Connect stays on the owner's account page. Bot pause and resume stay on the pause button. Edit Bot is owner-only. When `locks_strategy_and_account` is true, Edit Bot disables strategy and account and omits those fields from the save. The API still rejects a change if the form is bypassed.

### 2026-12-30 — API errors must show the field message (`feature/261230_one-active-bot-per-user`)
Axios puts `Request failed with status code 422` on `error.message`. The client interceptor copies the first API `errors` value, or the API `message`, onto `error.message`. Pause and resume toasts read that text. Do not show the raw status line.

### 2026-12-25 — Telegram tests go through the API (`feature/261225_telegram-test-messages`)
The users screen posts a message type to `/users/{id}/telegram-test`. The browser must not call Telegram, and it must not invent the sample alert text. Delivery uses the chat id the API already bound. A user who is only linked by mobile cannot receive the test.

### 2026-12-15 — Broker URLs come from the account (`feature/261215_account-urls-and-funds`)
The bot and trading account pages show `broker_urls` from the trading account. Do not build the redirect, postback, or notifier URL in the browser. "Check available funds" calls the API once when the user asks and updates the stored snapshot. The dashboard still only reads that snapshot.

### 2026-12-13 — Telegram link is not the destination (`feature/261213_telegram-alerts`)
The users screen stores a mobile number and shows a `t.me` link. Messages are delivered only after the API binds `telegram_chat_id`. The dashboard `funds` block is the 07:45 IST snapshot for that day. Do not call the broker from the web app, and do not refresh it through the session.

### 2026-12-07 — running revision (`feature/261207_deploy-revision`)
The footer calls `/api/revision` on the web container. That route reads `DEPLOY_BRANCH`, `DEPLOY_COMMIT`, `DEPLOY_COMMITTED_AT`, and `DEPLOY_BUILT_AT` at request time. `ct-build-app` must pass them as image build args. They are not `NEXT_PUBLIC_` values, so a client bundle rebuild alone does not update the stamp. `.git` is not in the production image.

### 2026-12-06 — active repos only (`feature/261206_agent-workflow-instructions`)
Product work is only in `cyphertrade-api` and `cyphertrade-app`. Do not read or edit the old monolith for behavior. MySQL and Redis start with `cyphertrade-api`.

### 2026-12-05 — shipping baseline
- Features and ordinary bugs branch from `develop` and promote `develop` → `master`. Hotfixes branch from `hotfix` and promote `hotfix` → `master`, then `hotfix` merges back into `develop`.
- One issue that touches api and app uses the same branch name in both repos.
- Production auto-deploy pulls `main` only, outside market hours, rebuilds the repo that changed, and migrates inside the API container entrypoint. It does not seed, does not run `config:cache`, and does not deploy `.env`. `APP_KEY` must stay the same or stored Upstox credentials become unreadable. See `docs/deploy.md`.
- API runtime that must come back after an API change: Apache, Horizon, Laravel scheduler. Web is a separate container. MySQL and Redis stay up unless the change is about them.
- Local seeders run on `./setup.sh install` only. Later `./setup.sh start` or `restart` does not seed.
- Upstox token on the trading account is treated as expired around 03:30 IST. Connect from the UI before 09:15.
