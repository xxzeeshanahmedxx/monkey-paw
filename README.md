# The Monkey's Paw

A tiny wish-and-catch game for the browser. Make a wish (or let the Paw make one), ask up to two questions, then name the catch before the Paw reveals the price.

**Live:** https://m.catdevelopers.com

## How to play

1. Pick a mode: **I make the wish** or **The Paw wishes**.
2. Type a wish, or receive one from the Paw.
3. Ask up to **two questions** to probe for the catch.
4. Name the catch. The Paw judges your answer and reveals the truth.
5. Build a streak. Stats live in your browser only.

## AI provider

The game uses **your own API key**. Open settings (gear icon) and paste a key for any OpenAI-compatible provider:

| Provider | Base URL | Default model |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| Custom | any HTTPS OpenAI-compatible URL | any chat model |

### How the key is handled

- Stored in `localStorage` in your browser.
- Sent to this Worker in an `x-ai-key` request header.
- Forwarded to your chosen provider and never written to disk, logs, or KV.
- Use a key with a spending limit, and clear it on shared machines.

## Development

```bash
npm install
npx wrangler dev
```

Open the local URL Wrangler prints.

## Deploy

```bash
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
- No database, no server-side state, no build step required for the Worker itself.
- The UI is mobile-first and needs no external assets or fonts.

## License

MIT
