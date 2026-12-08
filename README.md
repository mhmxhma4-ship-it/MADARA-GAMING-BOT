# MADARA GAMING BOT

Discord bot for creating the MADARA GAMING Free Fire server structure.

## Required environment variables

Set these as private environment variables on your bot host:

- `BOT_TOKEN` — Discord bot token (never commit it)
- `CLIENT_ID` — Discord Application ID
- `GUILD_ID` — MADARA GAMING server ID

## Run

```bash
npm install
npm start
```

When the bot is online, run `/setup` in MADARA GAMING as a server administrator.
The command creates roles, categories, and channels. It is designed to be safe to run again:
existing matching roles/categories/channels are reused.

## Important

- Do not put the bot token in source code, GitHub files, screenshots, or chat.
- The bot needs Manage Channels and Manage Roles. Its highest role must be above the roles it creates.
- The `/setup` command requires server Administrator permission.
- This is a persistent Discord Gateway bot. GitHub stores the code but does not keep the bot running. Use a host that supports a continuously running Node.js process.
