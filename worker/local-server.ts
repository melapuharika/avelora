import { serve } from '@hono/node-server';
import path from 'node:path';
import { createApp } from './app';
import { createNodeSqliteAdapter } from './node-sqlite';

const dbPath = path.resolve(process.cwd(), '.avelora-local', 'avelora.db');
const { db } = createNodeSqliteAdapter(dbPath);

const app = createApp({
  getDb: () => db,
  aiApiKey: process.env.AI_API_KEY,
  aiModel: process.env.AI_MODEL,
  isProduction: false,
});

const port = Number(process.env.API_PORT || 8787);
console.log(`Avelora local API listening on http://127.0.0.1:${port}`);
serve({ fetch: app.fetch, port });
