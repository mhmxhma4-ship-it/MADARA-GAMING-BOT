# MADARA GAMING BOT

This repository contains:
- A Discord bot with `/ping` and admin-only `/setup` commands.
- A one-time GitHub Actions workflow to create the MADARA GAMING server structure without paying for a bot host.

## One-time setup (recommended)

Add these repository Actions secrets in GitHub:
- `BOT_TOKEN`: your Discord bot token
- `GUILD_ID`: your MADARA GAMING server ID

Then open **Actions** → **MADARA GAMING - Create server structure** → **Run workflow**.

The workflow creates the roles, categories, and channels. It does not need the bot to stay online after it finishes.

The bot must have **Manage Channels** and **Manage Roles** permissions. Keep its role above the roles it creates. Never put the token in source code or commit it.

## Persistent bot

For the optional always-on slash-command bot, also set `CLIENT_ID` and run `npm start` on a host that supports a continuously running Node.js process.
