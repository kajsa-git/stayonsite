import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { db } from "../db";
import type { Contract } from "./types";

export const contracts = sqliteTable("crm_contracts", {
  id: text("id").primaryKey(),
  creatorId: text("creator_id").notNull(),
  creatorEmail: text("creator_email").notNull(),
  createdAt: text("created_at").notNull(),
  revision: integer("revision").notNull(),
  document: text("document", { mode: "json" }).$type<Contract>().notNull(),
  signedHash: text("signed_hash"),
});

export const files = sqliteTable("crm_contract_files", {
  contractId: text("contract_id").notNull(),
  kind: text("kind").notNull(),
  part: integer("part").notNull(),
  content: text("content").notNull(),
});

export const access = sqliteTable("crm_contract_access", {
  signerId: text("signer_id").primaryKey(),
  contractId: text("contract_id").notNull(),
  linkHash: text("link_hash").notNull().unique(),
  finalLinkHash: text("final_link_hash").unique(),
  sessionHash: text("session_hash").unique(),
  sessionUntil: integer("session_until"),
  viewedAt: text("viewed_at"),
  verifiedAt: text("verified_at"),
  codeHash: text("code_hash"),
  attempts: integer("attempts").default(0).notNull(),
  requestedAt: integer("requested_at"),
  windowStart: integer("window_start"),
  requests: integer("requests").default(0).notNull(),
});

// Additional personal links share the original signer's code, attempt budget
// and session. Revoking the parent also revokes every additional link.
export const links = sqliteTable("crm_contract_links", {
  linkHash: text("link_hash").primaryKey(),
  signerId: text("signer_id").notNull().references(() => access.signerId, { onDelete: "cascade" }),
});

export const signatures = sqliteTable("crm_contract_signatures", {
  signerId: text("signer_id").primaryKey(),
  contractId: text("contract_id").notNull(),
  originalHash: text("original_hash").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  declaration: text("declaration").notNull(),
  verifiedAt: text("verified_at").notNull(),
  viewedAt: text("viewed_at").notNull(),
  signedAt: text("signed_at").notNull(),
});

// Cloudflare deploys code independently from the SQL journal. Additive only.
// Keep statements identical to drizzle/0058_contracts.sql (tested).
export const ddl = `CREATE TABLE IF NOT EXISTS crm_contracts (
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
);`;

export const linksDdl = `CREATE TABLE IF NOT EXISTS crm_contract_links (
  link_hash TEXT PRIMARY KEY NOT NULL,
  signer_id TEXT NOT NULL REFERENCES crm_contract_access(signer_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS crm_contract_links_signer ON crm_contract_links(signer_id);`;

export async function ensureContracts(database: Pick<typeof db, "run">) {
  for (const statement of (ddl + linksDdl).split(";").filter(Boolean)) {
    await database.run(sql.raw(statement.trim()));
  }
}
