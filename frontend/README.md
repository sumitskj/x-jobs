# Get Hire from X

A React + Tailwind (shadcn-style components) app that shows hiring posts pulled from X, fetched from your local API.

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` and point `VITE_API_URL` at your local API. It expects a `GET` endpoint that
returns either a JSON array of posts, or an object like `{ "posts": [...] }` / `{ "results": [...] }`,
where each post looks like:

```json
{
  "id": 42,
  "saved_at": "2026-07-28T14:32:00Z",
  "role": "Senior Frontend Engineer",
  "post_url": "https://x.com/...",
  "application_url": "https://...",
  "post_text": "...",
  "llm_reason": "...",
  "classified_at": "2026-07-28T14:33:00Z"
}
```

`role`, `application_url`, and `llm_reason` are all optional — the UI falls back gracefully if they're missing.

## Run

```bash
npm run dev
```

Open the printed local URL. Make sure your local API is running and has CORS enabled for
the dev server's origin (or reachable without CORS if you're serving both from the same host).

## Build

```bash
npm run build
```

## Notes on the UI

- Search box filters client-side across role + post text.
- The role dropdown is populated from whatever roles are present in the fetched data.
- If the API call fails, the app shows an "offline" state with the URL it tried to reach.
- Fonts (Space Grotesk / Inter / JetBrains Mono) load from Google Fonts — remove the
  `<link>` tags in `index.html` and swap in local fonts if you need it fully offline.
