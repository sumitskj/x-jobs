# X Job Hunter

Automatically capture job/hiring posts from X (Twitter), classify them with a
local LLM, and browse the results in a dashboard.

## How it works

```
┌─────────────┐      CSV export       ┌─────────────┐   classify w/ Qwen2.5   ┌──────────┐
│  extension   │ ───────────────────► │   backend    │   via local Ollama     │ Supabase │
│ (in-browser) │                       │ (Node/Express)│ ─────────────────────► │    DB    │
└─────────────┘                       └─────────────┘                          └────┬─────┘
                                                                                      │
                                                                                      │ read
                                                                                      ▼
                                                                                ┌─────────────┐
                                                                                │  frontend    │
                                                                                │  dashboard   │
                                                                                └─────────────┘
```

1. **`extension/`** — A browser extension you install locally. While you
   browse X, it collects posts (post text, URL, saved time, etc.) and lets
   you export them as a CSV.
2. **`backend/`** — A local API. It reads the exported CSV, sends each post
   to a **Qwen2.5** model running locally via **Ollama**, and classifies
   whether the post is a genuine hiring/job post. Posts classified as hiring
   are saved to a **Supabase** table.
3. **`frontend/`** — A dashboard web app that reads directly from Supabase
   and displays the classified hiring posts (search, filter, sort, etc.).

## Project structure

```
.
├── extension/    # Browser extension — scrapes X posts, exports CSV
├── backend/      # Local API — classifies CSV rows with Ollama, saves to Supabase
├── frontend/     # Dashboard — reads from Supabase and displays hiring posts
└── README.md     # You are here
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (for `backend/` and `frontend/`)
- [Ollama](https://ollama.com/) installed locally, with the model pulled:
  ```bash
  ollama pull qwen2.5
  ollama serve
  ```
- A [Supabase](https://supabase.com/) project (free tier is fine)
- A Chromium-based browser (Chrome/Edge/Brave) to load the extension

## Setup

### 1. Supabase

Create a project, then run the SQL in `backend/schema.sql` in the Supabase
SQL editor to create the `hiring_posts` table. Grab your **Project URL** and
**service_role key** from Project Settings → API — the backend needs these,
and the frontend needs the URL + **anon key**.

### 2. Extension

See `extension/README.md` for install steps. In short: load it as an
unpacked extension in your browser, browse X as usual, and export your
saved/collected posts as a CSV when ready.

### 3. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in CSV_PATH, SUPABASE_URL, SUPABASE_SERVICE_KEY, OLLAMA_MODEL
npm start
```

With Ollama running and the CSV exported from the extension, trigger
classification:

```bash
curl http://localhost:3000/classify
```

This reads the CSV, classifies every row with Qwen2.5, and saves hiring
posts to Supabase. See `backend/README.md` for endpoint details.

### 4. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # fill in SUPABASE_URL, SUPABASE_ANON_KEY
npm run dev
```

Open the dashboard to browse the hiring posts saved by the backend.

## Typical workflow

1. Browse X with the extension installed — it collects posts as you go
2. Export the collected posts as CSV from the extension
3. Point the backend at that CSV (`CSV_PATH` in `backend/.env`) and hit
   `GET /classify`
4. Open the frontend dashboard to see the classified hiring posts

## Tech stack

| Part       | Stack                                          |
|------------|-------------------------------------------------|
| extension  | Browser extension (Manifest V3)                 |
| backend    | Node.js, Express, Ollama (Qwen2.5), Supabase     |
| frontend   | Web dashboard, Supabase client                    |

## Notes

- Classification runs entirely locally via Ollama — post content is never
  sent to a third-party LLM API.
- The backend re-reads the CSV on every `/classify` call and upserts on
  `post_url`, so re-running it on the same export won't create duplicates.
- None of the services are authenticated for external access — this project
  is designed to run locally on your machine, not to be deployed publicly
  as-is.