CREATE TABLE IF NOT EXISTS crm_request_day_dismissals (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  status_changed_at TEXT,
  revision TEXT NOT NULL
);
