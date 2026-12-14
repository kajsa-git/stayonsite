CREATE TABLE IF NOT EXISTS crm_move_in_reviews (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  message_id TEXT NOT NULL,
  email_status TEXT,
  created_at TEXT NOT NULL
);
