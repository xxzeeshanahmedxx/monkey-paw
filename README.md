# The Monkey's Paw

A tiny browser game about wishing well. Make a wish, then explain why it cannot go wrong. The Paw tries to find a problem in your words. If it finds one, you lose. If it cannot, you win.

**Live:** https://m.catdevelopers.com

## How to play

1. Type a wish.
2. Explain why the wish cannot go wrong. Close every hole you can think of.
3. The Paw tries to find a clear problem in the wish or your reason.
4. If the Paw finds a problem, you lose the round. If it cannot find one, you win.
5. Build a streak. Stats live in your browser only.

## AI provider

The deployed site works with **no setup**: it uses a built-in Groq key held in a Cloudflare Worker secret. You can also switch to your own key in settings (gear icon).

| Provider | Base URL | Default model |
| --- | --- | --- |
| Built-in (Groq) | `https://api.groq.com/openai/v1` | `openai/gpt-oss-20b` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Groq (your key) | `https://api.groq.com/openai/v1` | `openai/gpt-oss-20b` |
| Custom | any HTTPS OpenAI-compatible URL | any chat model |

### How keys are handled

**Built-in key**

- Stored as the Worker secret `GROQ_API_KEY`.
- Never sent to the browser and never committed to this repo.
- The Worker only uses it for same-origin requests from the game, and caps output length.

**Personal key**

- Stored in `localStorage` in your browser.
- Sent to the Worker in an `x-ai-key` request header.
- Forwarded to your chosen provider and never written to disk, logs, or KV.
- Use a key with a spending limit, and clear it with **Forget saved key** on shared machines.

## Development

```bash
npm install
npx wrangler dev
```

For local development, set the built-in key as a dev secret:

```bash
npx wrangler secret put GROQ_API_KEY
```

Or just enter your own key in the settings panel.

## Deploy

```bash
npx wrangler secret put GROQ_API_KEY   # once, for the built-in key
npx wrangler deploy
```

`wrangler.toml` attaches the custom domain `m.catdevelopers.com` on deploy:

```toml
routes = [
  { pattern = "m.catdevelopers.com", custom_domain = true }
]
```

## Architecture

- `worker.js` — a single Cloudflare Worker.
  - `GET /` serves the game (HTML, CSS and vanilla JS inlined).
  - `POST /api/chat` validates the request, forwards it to the chosen OpenAI-compatible `/chat/completions` endpoint, and returns `{ text }`.
  - Uses `GROQ_API_KEY` when the request has no personal key.
- No database, no server-side game state, no build step required for the Worker itself.
- The UI is mobile-first and needs no external assets or fonts.

## License

MIT
