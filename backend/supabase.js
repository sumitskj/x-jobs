import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_TABLE = process.env.SUPABASE_TABLE || "hiring_posts";

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  throw new Error(
    "Missing SUPABASE_URL / SUPABASE_SERVICE_KEY. Copy .env.example to .env and fill it in."
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

export function toBool(v) {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v.trim().toLowerCase() === "true";
  return false;
}

/**
 * Upsert a hiring post row into Supabase, keyed on post_url so re-submitting
 * the same post never creates a duplicate row.
 */
export async function saveHiringPost(row, reason) {
  const { data, error } = await supabase
    .from(SUPABASE_TABLE)
    .upsert(
      {
        saved_at: row.saved_at || null,
        role: row.role || null,
        post_url: row.post_url || null,
        application_url: row.application_url || null,
        post_text: row.text || "",
        is_hiring: true,
        llm_reason: reason || "",
      },
      { onConflict: "post_url" }
    )
    .select();

  if (error) {
    // Duplicate post_url is expected on re-submits and not a real failure
    if (error.code === "23505") {
      return { saved: false, duplicate: true };
    }
    throw error;
  }

  return { saved: true, duplicate: false, row: data?.[0] };
}

export async function getPosts(page, offset, limit = 20) {
    const { data, error } = await supabase.from('hiring_posts')
        .select('id, role, post_url, post_text, classified_at')
        .order('id', { ascending: false })
        .range(page * offset, page * offset + limit)

    return data;
}