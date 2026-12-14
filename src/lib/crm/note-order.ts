import { sql, type SQLWrapper } from "drizzle-orm";

// ISO och SQLite har olika datumavgränsare. Sortera före LIMIT och låt
// den sist infogade anteckningen komma först vid samma klockslag.
export function newestNotesFirst(createdAt: SQLWrapper) {
  return sql`julianday(${createdAt}) desc, rowid desc`;
}
