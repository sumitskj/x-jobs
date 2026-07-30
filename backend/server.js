import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { parse } from "csv-parse/sync";
import { classifyPost } from "./classifier.js";
import { getPosts, saveHiringPost, supabase } from "./supabase.js";
import cors from "cors";

const PORT = process.env.PORT || 3000;
const CSV_PATH = process.env.CSV_PATH || "./scrape_data/job-inbox.csv";

const app = express();

app.use(cors());

// ---------- GET /classify ----------
// Reads the local CSV (CSV_PATH), classifies every row with the local
// Ollama model, saves hiring posts to Supabase, and returns a summary.
app.get("/classify", async (req, res) => {
  const csvPath = path.resolve(CSV_PATH);

  if (!fs.existsSync(csvPath)) {
    return res.status(404).json({ error: `CSV file not found at ${csvPath}` });
  }

  let rows;
  try {
    const raw = fs.readFileSync(csvPath, "utf-8");
    rows = parse(raw, { columns: true, skip_empty_lines: true });
  } catch (err) {
    return res.status(400).json({ error: `Failed to parse CSV: ${err.message}` });
  }

  const results = [];
  let hiringCount = 0;
  let skippedDuplicates = 0;
  let errors = 0;
  console.log(`Found ${rows.length} in X posts`)
  
  for (const row of rows) {
    const text = (row.text || "").trim();

    if (!text) {
      results.push({ post_url: row.post_url, skipped: "empty text" });
      continue;
    }

    try {
      console.log(`Processing ${row.post_url}`)
      const { is_hiring, reason } = await classifyPost(text);

      if (!is_hiring) {
        results.push({ post_url: row.post_url, is_hiring: false, reason });
        continue;
      }

      hiringCount++;
      const saveResult = await saveHiringPost(row, reason);
      if (saveResult.duplicate) skippedDuplicates++;

      results.push({ post_url: row.post_url, is_hiring: true, reason, ...saveResult });
    } catch (err) {
      errors++;
      results.push({ post_url: row.post_url, error: err.message });
    }
  }

  res.json({
    total_rows: rows.length,
    hiring_found: hiringCount,
    duplicates_skipped: skippedDuplicates,
    errors,
    results,
  });
});

app.get("/posts", async (req, res) => {
    const {page, offset, limit} = req.query;
    console.log(`GET /posts : ${JSON.stringify(req.query)}`)
    const data = await getPosts(page, offset, limit ?? 20);
    res.json(data);
})

app.get("/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Hiring classifier API listening on http://localhost:${PORT}`);
  console.log(`GET /classify will read from ${path.resolve(CSV_PATH)}`);
});
