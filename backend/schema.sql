-- Run this once in the Supabase SQL editor before running classify.js

create table if not exists hiring_posts (
  id                bigint generated always as identity primary key,
  saved_at          timestamptz,
  role              text,
  post_url          text unique,    -- prevents the same post being inserted twice on re-runs
  application_url   text,
  post_text         text,
  llm_reason        text,           -- short reason the model gave for its verdict
  classified_at     timestamptz default now()
);