# Discord Economy Bank Bot

A Discord economy bot with emoji-rich responses and support for both slash commands and prefix commands.

## Features

- `/help` or `-help` — view all commands
- `/balance` or `-balance` — check wallet and bank balances
- `/daily` or `-daily` — claim a daily bonus
- `/work` or `-work` — earn coins from jobs
- `/deposit` / `/withdraw` or `-deposit 100` / `-withdraw 100` — manage your bank
- `/transfer` or `-transfer @user 100` — send coins to another user
- `/leaderboard` or `-leaderboard` — see top earners
- `/shop` / `/buy` / `/sell` or `-shop` / `-buy Cookie` / `-sell Cookie` — use the in-bot store
- `/gamble` or `-gamble 100` — test your luck
- `/crime` or `-crime` — high-risk earning
- `/profile` or `-profile` — inspect your account stats

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Discord values.

3. Register slash commands:
   ```bash
   npm run deploy
   ```

4. Start the bot:
   ```bash
   npm start
   ```

## Notes

- The bot supports both slash commands (`/`) and prefix commands (`-`).
- Economy data is saved to `data/economy.json`.
