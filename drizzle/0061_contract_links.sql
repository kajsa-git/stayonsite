CREATE TABLE IF NOT EXISTS crm_contract_links (
  link_hash TEXT PRIMARY KEY NOT NULL,
  signer_id TEXT NOT NULL REFERENCES crm_contract_access(signer_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS crm_contract_links_signer ON crm_contract_links(signer_id);
