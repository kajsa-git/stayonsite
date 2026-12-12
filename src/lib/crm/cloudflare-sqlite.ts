// SQL storage belongs to the current EU Durable Object request. Never cache it
// on a process-global client, which would let requests cross databases.
type Value = string | number | null | ArrayBuffer;
interface Cursor {
  columnNames: string[];
  raw(): Iterable<Value[]>;
  rowsWritten: number;
}
export interface Storage {
  kv: { get(key:string): unknown; put(key:string, value:unknown): void };
  sql: { exec(sql: string, ...args: Value[]): Cursor };
  transaction<T>(run: () => Promise<T>): Promise<T>;
}
export function workerStorage(): Storage | undefined {
  return Reflect.get(globalThis, Symbol.for("__cloudflare-context__"))?.env?.CRM_STORAGE;
}

type Statement = { sql: string; args?: Value[] } | string;
export function bind(sql: string, args: Value[]) {
  if (args.length <= 100) return { sql, args };
  // Cloudflare SQLite limits a statement to 100 parameters. Drizzle emits
  // anonymous placeholders for IN lists and multi-row inserts. Keep values
  // bound (including nulls) and skip question marks in quoted SQL.
  if (args.some(value => value instanceof ArrayBuffer)) throw Error("Oversized blob batch");
  let offset = 0;
  const query = sql.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\/|\?\d*/g,
    part => part === "?" ? "json_extract(?1, '$[" + offset++ + "]')" : part);
  if (offset !== args.length) throw Error("Unexpected SQL bindings");
  return { sql: query, args: [JSON.stringify(args)] };
}

export function sqliteClient(storage: Storage) {
  function run(stmt: Statement) {
    const { sql, args } = typeof stmt === "string" ? { sql: stmt, args: [] } : bind(stmt.sql, stmt.args ?? []);
    const cursor = storage.sql.exec(sql, ...args);
    const columns = cursor.columnNames;
    // Drizzle uses both named keys for raw statements and ordinal keys for
    // projections. Two joined tables can have identically named columns.
    const rows = Array.from(cursor.raw(), values => {
      const row = Object.create(null);
      Object.defineProperty(row, "length", { value: values.length });
      values.forEach((value, i) => {
        Object.defineProperty(row, i, { value });
        if (!(columns[i] in row)) row[columns[i]] = value;
      });
      return row;
    });
    const mutation = /^\s*(insert|delete|update|replace)\b/i.test(sql);
    const info = mutation ? storage.sql.exec("select changes(), last_insert_rowid()").raw() : [];
    const [changed, last] = Array.from(info)[0] ?? [0, null];
    return { columns, rows, rowsAffected: Number(changed), lastInsertRowid: typeof last === "number" ? BigInt(last) : undefined };
  }
  return {
    async execute(stmt: Statement) { return run(stmt); },
    batch(stmts: Statement[]) { return storage.transaction(async () => stmts.map(run)); },
  };
}
