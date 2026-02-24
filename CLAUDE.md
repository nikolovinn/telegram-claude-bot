# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A lightweight Telegram bot that serves as a chat interface to the Claude CLI. Users send messages via Telegram, the bot executes Claude CLI commands in local project directories, and returns results.

## Running the Bot

```bash
# Install dependencies
npm install

# Run (requires env vars)
TELEGRAM_BOT_TOKEN=<token> TELEGRAM_CHAT_ID=<chat-id> node bot.js
```

No build step, no test framework configured. The package.json `main` field says `index.js` but the actual entry point is `bot.js`.

## Architecture

Single-file application (`bot.js`, ~54 lines) with this flow:

1. Telegram message received via polling → chat ID validated against `TELEGRAM_CHAT_ID`
2. Message parsed for optional project prefix format: `project-name: prompt`
3. Prompt sanitized (whitelist: `a-zA-Z0-9 .,!?#\-_:;/()`)
4. Claude CLI invoked via `child_process.exec` in the target project directory (`~/projects/` or `~/projects/<project-name>/`)
5. Output chunked to 4000 chars and sent back to Telegram

Key constraints on Claude CLI execution:
- `--max-turns 20`
- `--allowedTools "Edit,Write,Bash"`
- 10-minute timeout, 10MB output buffer

## Dependencies

Single production dependency: `node-telegram-bot-api` (polling mode). Uses CommonJS modules.

## Environment Variables

| Variable | Purpose |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Bot authentication token (required) |
| `TELEGRAM_CHAT_ID` | Authorized chat ID - bot ignores all other chats (required) |
