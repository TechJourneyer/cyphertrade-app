# Claude Code

Read [AGENTS.md](AGENTS.md) before any code change. Follow it for branches, release notes, and knowledge.

Also read `KNOWLEDGE.md` and `GUIDELINES.md` in this repo.

Branch names look like `feature/261207_order-status-sync` or `bug/261207_horizon-stuck-after-deploy`. Cut features and bugs from `develop`. Cut hotfixes from `hotfix`. Use the same branch name in `cyphertrade-api` and `cyphertrade-app` when one issue touches both.

Prepend `RELEASE_NOTES.md`. Do not append. Cover migrations, restarts, directories, seeders, and cockpit / bot / trading-account config.
