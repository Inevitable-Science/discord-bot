# Web3 Stats Discord Bot

A Discord bot used for serving on-chain DAO, token, and treasury data.

---

## Overview

### Discord Bot
A Discord bot client built on top of the [Stats API](https://github.com/Inevitable-Science/stats-server).

The bot:
- Fetches aggregated data from the backend
- Responds to Discord slash commands
- Can be extended to support alerts, scheduled updates, and notifications
- Does **not** query chains directly — all data flows through the API

This separation keeps the bot lightweight and resilient.

---

## Environment Variables

```bash
TOKEN=
CLIENT_ID=
ANALYTICS_API_URL=
```
