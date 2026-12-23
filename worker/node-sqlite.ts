import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import type { DbAdapter, SqlStatement } from './db';

const require = createRequire(import.meta.url);

export function createNodeSqliteAdapter(dbPath: string): {
  db: DbAdapter;
  close: () => void;
} {
  const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
  const dir = path.dirname(dbPath);
  if (dbPath !== ':memory:' && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const migrationPath = path.resolve(process.cwd(), 'migrations', '0001_initial.sql');
  if (fs.existsSync(migrationPath)) {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    sqlite.exec(sql);
  }

  const makeStatement = (sql: string, params: unknown[] = []): SqlStatement => ({
    bind: (...nextParams: unknown[]) => makeStatement(sql, nextParams),
    async first<T = Record<string, unknown>>(): Promise<T | null> {
      const stmt = sqlite.prepare(sql);
      const row = stmt.get(...(params as (string | number | null | Uint8Array)[]));
      return (row as T | undefined) ?? null;
    },
    async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
      const stmt = sqlite.prepare(sql);
      const rows = stmt.all(...(params as (string | number | null | Uint8Array)[]));
      return { results: rows as T[] };
    },
    async run(): Promise<{ success: boolean; meta?: { changes?: number } }> {
      const stmt = sqlite.prepare(sql);
      const info = stmt.run(...(params as (string | number | null | Uint8Array)[]));
      return { success: true, meta: { changes: Number(info.changes ?? 0) } };
    },
  });

  return {
    db: {
      prepare: (sql: string) => makeStatement(sql),
      async exec(sql: string) {
        sqlite.exec(sql);
      },
    },
    close: () => sqlite.close(),
  };
}
