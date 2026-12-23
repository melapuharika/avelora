export interface SqlStatement {
  bind(...params: unknown[]): SqlStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface DbAdapter {
  prepare(sql: string): SqlStatement;
  exec(sql: string): Promise<void>;
}

/**
 * Wraps Cloudflare D1Database into our unified DbAdapter.
 */
export function wrapD1(d1: {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      all<T = unknown>(): Promise<{ results: T[] }>;
      run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
    };
  };
  exec(query: string): Promise<unknown>;
}): DbAdapter {
  return {
    prepare(sql: string) {
      const stmt = d1.prepare(sql);
      const wrapBound = (bound: ReturnType<typeof stmt.bind>): SqlStatement => ({
        bind: (...params: unknown[]) => wrapBound(stmt.bind(...params)),
        first: <T = Record<string, unknown>>() => bound.first<T>(),
        all: <T = Record<string, unknown>>() => bound.all<T>(),
        run: () => bound.run(),
      });
      return wrapBound(stmt.bind());
    },
    async exec(sql: string) {
      await d1.exec(sql);
    },
  };
}
