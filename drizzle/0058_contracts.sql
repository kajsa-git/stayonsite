CREATE TABLE IF NOT EXISTS crm_contracts (
  id TEXT PRIMARY KEY NOT NULL,
  creator_id TEXT NOT NULL,
  creator_email TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revision INTEGER NOT NULL,
  document TEXT NOT NULL,
  signed_hash TEXT
);
CREATE INDEX IF NOT EXISTS crm_contracts_creator ON crm_contracts(creator_id, created_at);
CREATE TABLE IF NOT EXISTS crm_contract_files (
  contract_id TEXT NOT NULL REFERENCES crm_contracts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  part INTEGER NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (contract_id, kind, part)
);
CREATE TABLE IF NOT EXISTS crm_contract_access (
  signer_id TEXT PRIMARY KEY NOT NULL,
  contract_id TEXT NOT NULL REFERENCES crm_contracts(id) ON DELETE CASCADE,
  link_hash TEXT NOT NULL UNIQUE,
  final_link_hash TEXT UNIQUE,
  session_hash TEXT UNIQUE,
  session_until INTEGER,
  viewed_at TEXT,
  verified_at TEXT,
  code_hash TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  requested_at INTEGER,
  window_start INTEGER,
  requests INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS crm_contract_access_parent ON crm_contract_access(contract_id);
CREATE TABLE IF NOT EXISTS crm_contract_signatures (
  signer_id TEXT PRIMARY KEY NOT NULL,
  contract_id TEXT NOT NULL REFERENCES crm_contracts(id),
  original_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  declaration TEXT NOT NULL,
  verified_at TEXT NOT NULL,
  viewed_at TEXT NOT NULL,
  signed_at TEXT NOT NULL
);
