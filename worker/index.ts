import { createApp } from './app';
import { wrapD1 } from './db';

interface Env {
  DB: Parameters<typeof wrapD1>[0];
  AI_API_KEY?: string;
  AI_MODEL?: string;
}

export default {
  fetch(request: Request, env: Env, ctx: unknown) {
    const app = createApp({
      getDb: () => wrapD1(env.DB),
      aiApiKey: env.AI_API_KEY,
      aiModel: env.AI_MODEL,
      isProduction: true,
    });
    return app.fetch(request, env, ctx as never);
  },
};
