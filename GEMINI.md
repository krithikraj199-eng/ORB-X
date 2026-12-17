---
summary: Permanent workspace rules for launching ORB-X production website instead of local dev servers
---

# ORB-X — Workspace Agent Rules

## Official Production Launch Rule

The official deployed **ORB-X** website is:

`https://orb-x.onrender.com`

Whenever the user asks to:
- `Open ORB-X`
- `Open my project`
- `Launch the application`
- `Open the website`
- `Show my project`
- `Run ORB-X`

You MUST:
1. Open `https://orb-x.onrender.com` directly in the browser (using the `browser` subagent or `ORB-X.url`).
2. **NEVER** start `localhost`, `vite`, `uvicorn`, or any local development server unless the user **explicitly** requests local development.
3. Preserve strict zero-cost guardrails and never expose database connection strings, passwords, or private tokens.
