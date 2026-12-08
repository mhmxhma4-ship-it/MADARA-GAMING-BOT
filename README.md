# MADARA GAMING BOT

Discord bot for the MADARA GAMING Free Fire community.

## Features
- Automatic welcome message when a new member joins.
- Private support tickets opened with a button in #🎟️・open-a-ticket.
- Ticket owner and Owner / Head Admin / Moderator can close tickets.
- Existing /ping and admin-only /setup commands.

## Required environment variables
- `BOT_TOKEN`: Discord bot token.
- `CLIENT_ID`: Discord application ID.
- `GUILD_ID`: MADARA GAMING server ID.

Never put the bot token in source code or share it in chat.

## Run continuously
The bot must run as a persistent Node.js process for Auto Welcome, ticket buttons, and slash commands to work. GitHub Actions is used for setup/validation only; it does not keep a Discord Gateway bot online 24/7.

Set the three environment variables above on a Node.js host, install dependencies with `npm install`, then start with `npm start`. Keep the bot role above the roles it manages and grant it View Channels, Send Messages, Embed Links, Read Message History, Manage Channels, and Manage Roles as needed.

## One-time server setup
The GitHub Actions workflow **MADARA GAMING - Create server structure** uses the repository secrets `BOT_TOKEN` and `GUILD_ID` to create the server structure. It is not the always-on bot host.
