CREATE TABLE IF NOT EXISTS crm_request_follow_ups (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
  follow_up_date TEXT NOT NULL,
  follow_up_time TEXT,
  follow_up_reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  revision TEXT NOT NULL
);
