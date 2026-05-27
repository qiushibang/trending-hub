CREATE TABLE IF NOT EXISTS site_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  entry_path TEXT NOT NULL,
  auth_strategy TEXT NOT NULL,
  is_authorized INTEGER NOT NULL DEFAULT 0,
  rate_limit_policy TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session_credentials (
  id TEXT PRIMARY KEY,
  site_profile_id TEXT NOT NULL,
  domain TEXT NOT NULL,
  encrypted_payload TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_validated_at TEXT,
  status TEXT NOT NULL,
  FOREIGN KEY(site_profile_id) REFERENCES site_profiles(id)
);

CREATE TABLE IF NOT EXISTS capture_runs (
  id TEXT PRIMARY KEY,
  site_profile_id TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  status TEXT NOT NULL,
  metrics TEXT,
  error_summary TEXT,
  FOREIGN KEY(site_profile_id) REFERENCES site_profiles(id)
);
