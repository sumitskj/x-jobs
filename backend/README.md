# Hiring Post Classifier

Reads a CSV of saved social posts, asks a local Ollama model whether each one
is a genuine hiring post, and saves the hits to a Supabase table.

Your CSV columns: `saved_at, role, remote, hiring_signal, post_url, application_url, text`

## 1. Install dependencies

```bash
cd hiring-classifier
npm install
```

## 2. Set up Ollama

Make sure Ollama is running locally and you have the model pulled:

```bash
ollama pull qwen2.5
ollama serve   # if not already running
```

## 3. Set up Supabase

In your Supabase project's SQL editor, run `schema.sql` once. That creates a
`hiring_posts` table with a `unique` constraint on `post_url` so re-running
the script won't create duplicate rows.

## 4. Configure

```bash
cp .env.example .env
```

Fill in:
- `CSV_PATH` — path to your CSV (e.g. the file you saved from Twitter/X)
- `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` — from Supabase Dashboard →
  Project Settings → API (use the **service_role** key, not anon, since this
  script writes data and should run only on your machine, never in a browser)
- `OLLAMA_MODEL` — defaults to `qwen2.5`

## 5. Run

```bash
npm start
```

For each row it will print something like:

```
[3/21] https://x.com/benln/status/2079598745734238527 -> is_hiring=true (Startup thread asking who is actively hiring)
```

Only rows the model classifies as `is_hiring: true` get written to Supabase.
Everything else is skipped but still logged so you can sanity-check the
model's calls.

## Notes / things you may want to tune

- **Prompt**: edit the prompt in `classifyPost()` in `classify.js` if you want
  different criteria (e.g. exclude "looking for a job myself" posts, or only
  count posts with a specific role keyword).
- **Speed**: this runs classification sequentially (one row at a time) since
  local Ollama typically has a single model instance/GPU. If you want it
  faster and your machine can handle concurrent Ollama requests, you can
  batch with `Promise.all` in groups.
- **Re-runs**: safe to re-run on the same CSV — duplicate `post_url`s are
  skipped via the upsert conflict handling.
- **The original `hiring_signal` column**: kept as-is in the table for
  reference/comparison against the LLM's own `is_hiring` verdict, but it's
  not used to decide what gets inserted — only the model's classification is.
