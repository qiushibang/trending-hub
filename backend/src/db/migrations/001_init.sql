CREATE TABLE IF NOT EXISTS daily_trend_snapshots (
  source TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  error_message TEXT,
  items_json TEXT NOT NULL,
  PRIMARY KEY (source, date)
);

CREATE TABLE IF NOT EXISTS refresh_jobs (
  id TEXT PRIMARY KEY,
  trigger_type TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  results_json TEXT NOT NULL
);
