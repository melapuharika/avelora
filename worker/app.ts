import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { AuthUser, UserProfileData } from '../shared/types';
import {
  DEFAULT_PORTFOLIO_CUSTOMIZATION,
  DEFAULT_RESUME_CUSTOMIZATION,
} from '../src/data/templates';
import type { DbAdapter } from './db';
import {
  generateId,
  generateSessionToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from './crypto';
import {
  getAuthUserById,
  loadUserProfile,
  mapPortfolioRow,
  mapResumeRow,
  saveUserProfile,
} from './repository';
import {
  aiAssistSchema,
  createPortfolioSchema,
  createResumeSchema,
  loginSchema,
  preferencesSchema,
  profileDataSchema,
  registerSchema,
  updatePortfolioSchema,
  updateResumeSchema,
  uploadAssetSchema,
} from './validation';

export interface AppEnv {
  getDb: () => DbAdapter;
  aiApiKey?: string;
  aiModel?: string;
  isProduction?: boolean;
}

const SESSION_COOKIE = 'avelora_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Simple sliding-window rate limiter per key
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${cleaned || 'portfolio'}-${suffix}`;
}

export function createApp(env: AppEnv) {
  const app = new Hono<{ Variables: { user: AuthUser | null } }>();

  // Security headers & CSRF Origin guard
  app.use('*', async (c, next) => {
    const method = c.req.method;
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const origin = c.req.header('origin');
      const host = c.req.header('x-forwarded-host') ?? c.req.header('host');
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            return c.json({ error: 'Cross-origin state-changing request rejected.' }, 403);
          }
        } catch {
          return c.json({ error: 'Invalid Origin header.' }, 403);
        }
      }
    }
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    c.header('X-XSS-Protection', '0');
  });

  // Session loader middleware
  app.use('/api/*', async (c, next) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (!token) {
      c.set('user', null);
      return next();
    }
    const db = env.getDb();
    const tokenHash = await hashToken(token);
    const session = await db
      .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .first<{ user_id: string; expires_at: string }>();

    if (!session || new Date(session.expires_at).getTime() < Date.now()) {
      if (session) {
        await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      }
      c.set('user', null);
      return next();
    }

    const user = await getAuthUserById(db, session.user_id);
    c.set('user', user);
    return next();
  });

  app.get('/api/health', (c) => c.json({ ok: true, service: 'avelora-api' }));

  // --- AUTH ---
  app.post('/api/auth/register', async (c) => {
    const ip = c.req.header('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`reg:${ip}`, 15, 60_000)) {
      return c.json({ error: 'Too many requests. Please wait a moment.' }, 429);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, 400);
    }

    const db = env.getDb();
    const email = parsed.data.email.toLowerCase();
    const existing = await db
      .prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string }>();
    if (existing) {
      return c.json({ error: 'An account with this email already exists.' }, 409);
    }

    const userId = generateId();
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(parsed.data.password);

    await db
      .prepare(
        'INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(userId, email, passwordHash, parsed.data.fullName, now, now)
      .run();

    await db
      .prepare('INSERT INTO user_preferences (user_id, theme, language, updated_at) VALUES (?, ?, ?, ?)')
      .bind(userId, 'light', 'en', now)
      .run();

    const token = generateSessionToken();
    const tokenHash = await hashToken(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    await db
      .prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(generateId(), userId, tokenHash, expiresAt, now)
      .run();

    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: Boolean(env.isProduction),
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    const user = await getAuthUserById(db, userId);
    return c.json({ user }, 201);
  });

  app.post('/api/auth/login', async (c) => {
    const ip = c.req.header('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
      return c.json({ error: 'Too many login attempts. Please wait a minute.' }, 429);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials' }, 400);
    }

    const db = env.getDb();
    const email = parsed.data.email.toLowerCase();
    const row = await db
      .prepare('SELECT id, password_hash FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; password_hash: string }>();

    if (!row || !(await verifyPassword(parsed.data.password, row.password_hash))) {
      return c.json({ error: 'Invalid email or password.' }, 401);
    }

    const token = generateSessionToken();
    const tokenHash = await hashToken(token);
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    await db
      .prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(generateId(), row.id, tokenHash, expiresAt, now)
      .run();

    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: Boolean(env.isProduction),
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    const user = await getAuthUserById(db, row.id);
    return c.json({ user });
  });

  app.post('/api/auth/logout', async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) {
      const db = env.getDb();
      const tokenHash = await hashToken(token);
      await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    }
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

  app.get('/api/auth/me', (c) => {
    const user = c.get('user');
    return c.json({ user: user ?? null });
  });

  app.patch('/api/auth/preferences', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, 400);
    }

    const db = env.getDb();
    const now = new Date().toISOString();
    if (parsed.data.fullName) {
      await db
        .prepare('UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?')
        .bind(parsed.data.fullName, now, user.id)
        .run();
    }

    const theme = parsed.data.theme ?? user.theme;
    const language = parsed.data.language ?? user.language;
    await db
      .prepare(
        `INSERT INTO user_preferences (user_id, theme, language, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET theme = excluded.theme, language = excluded.language, updated_at = excluded.updated_at`
      )
      .bind(user.id, theme, language, now)
      .run();

    const updated = await getAuthUserById(db, user.id);
    return c.json({ user: updated });
  });

  app.delete('/api/auth/account', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const db = env.getDb();
    await db.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

  // --- PROFILE ---
  app.get('/api/profile', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);
    const profile = await loadUserProfile(env.getDb(), user.id);
    return c.json({ profile });
  });

  app.put('/api/profile', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = profileDataSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data' }, 400);
    }

    await saveUserProfile(env.getDb(), user.id, parsed.data as UserProfileData);
    return c.json({ ok: true, savedAt: new Date().toISOString() });
  });

  // --- RESUMES ---
  app.get('/api/resumes', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const rows = await env
      .getDb()
      .prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC')
      .bind(user.id)
      .all<Parameters<typeof mapResumeRow>[0]>();

    return c.json({ resumes: rows.results.map(mapResumeRow) });
  });

  app.post('/api/resumes', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = createResumeSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid resume payload' }, 400);
    }

    const db = env.getDb();
    const profile = (parsed.data.content as UserProfileData | undefined) ?? (await loadUserProfile(db, user.id));
    const templateId = parsed.data.templateId ?? 'ats-classic';
    const customization = {
      ...DEFAULT_RESUME_CUSTOMIZATION,
      ...(parsed.data.customization ?? {}),
      templateId,
    };

    const id = generateId();
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO resumes (id, user_id, title, template_id, customization_json, content_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        user.id,
        parsed.data.title,
        templateId,
        JSON.stringify(customization),
        JSON.stringify(profile),
        now,
        now
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?')
      .bind(id, user.id)
      .first<Parameters<typeof mapResumeRow>[0]>();

    return c.json({ resume: created ? mapResumeRow(created) : null }, 201);
  });

  app.get('/api/resumes/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const row = await env
      .getDb()
      .prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<Parameters<typeof mapResumeRow>[0]>();

    if (!row) return c.json({ error: 'Resume not found' }, 404);
    return c.json({ resume: mapResumeRow(row) });
  });

  app.put('/api/resumes/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = updateResumeSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid resume update' }, 400);
    }

    const db = env.getDb();
    const existing = await db
      .prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<Parameters<typeof mapResumeRow>[0]>();
    if (!existing) return c.json({ error: 'Resume not found' }, 404);

    const current = mapResumeRow(existing);
    const nextTitle = parsed.data.title ?? current.title;
    const nextTemplateId = parsed.data.templateId ?? current.templateId;
    const nextCustomization = parsed.data.customization
      ? { ...current.customization, ...parsed.data.customization, templateId: nextTemplateId }
      : { ...current.customization, templateId: nextTemplateId };
    const nextContent = parsed.data.content ?? current.content;
    const now = new Date().toISOString();

    await db
      .prepare(
        `UPDATE resumes SET title = ?, template_id = ?, customization_json = ?, content_json = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .bind(
        nextTitle,
        nextTemplateId,
        JSON.stringify(nextCustomization),
        JSON.stringify(nextContent),
        now,
        current.id,
        user.id
      )
      .run();

    const updated = await db
      .prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?')
      .bind(current.id, user.id)
      .first<Parameters<typeof mapResumeRow>[0]>();

    return c.json({ resume: updated ? mapResumeRow(updated) : null });
  });

  app.post('/api/resumes/:id/duplicate', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const db = env.getDb();
    const existing = await db
      .prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<Parameters<typeof mapResumeRow>[0]>();
    if (!existing) return c.json({ error: 'Resume not found' }, 404);

    const id = generateId();
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO resumes (id, user_id, title, template_id, customization_json, content_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        user.id,
        `${existing.title} (Copy)`,
        existing.template_id,
        existing.customization_json,
        existing.content_json,
        now,
        now
      )
      .run();

    const copy = await db
      .prepare('SELECT * FROM resumes WHERE id = ?')
      .bind(id)
      .first<Parameters<typeof mapResumeRow>[0]>();
    return c.json({ resume: copy ? mapResumeRow(copy) : null }, 201);
  });

  app.delete('/api/resumes/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const res = await env
      .getDb()
      .prepare('DELETE FROM resumes WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .run();

    if ((res.meta?.changes ?? 0) === 0) {
      return c.json({ error: 'Resume not found' }, 404);
    }
    return c.json({ ok: true });
  });

  // --- PORTFOLIOS ---
  app.get('/api/portfolios', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const rows = await env
      .getDb()
      .prepare('SELECT * FROM portfolios WHERE user_id = ? ORDER BY updated_at DESC')
      .bind(user.id)
      .all<Parameters<typeof mapPortfolioRow>[0]>();

    return c.json({ portfolios: rows.results.map(mapPortfolioRow) });
  });

  app.post('/api/portfolios', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = createPortfolioSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid portfolio payload' }, 400);
    }

    const db = env.getDb();
    const profile = (parsed.data.content as UserProfileData | undefined) ?? (await loadUserProfile(db, user.id));
    const templateId = parsed.data.templateId ?? 'minimal-professional';
    const customization = {
      ...DEFAULT_PORTFOLIO_CUSTOMIZATION,
      ...(parsed.data.customization ?? {}),
      templateId,
    };

    const slug = parsed.data.slug || slugify(profile.personal.fullName || parsed.data.title);
    const slugTaken = await db
      .prepare('SELECT id FROM portfolios WHERE slug = ?')
      .bind(slug)
      .first<{ id: string }>();
    if (slugTaken) {
      return c.json({ error: 'This portfolio URL slug is already taken.' }, 409);
    }

    const id = generateId();
    const now = new Date().toISOString();
    // Always created unpublished (is_published = 0); requires explicit approval to publish.
    await db
      .prepare(
        `INSERT INTO portfolios (id, user_id, title, slug, is_published, published_at, template_id, customization_json, content_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, NULL, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        user.id,
        parsed.data.title,
        slug,
        templateId,
        JSON.stringify(customization),
        JSON.stringify(profile),
        now,
        now
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM portfolios WHERE id = ?')
      .bind(id)
      .first<Parameters<typeof mapPortfolioRow>[0]>();
    return c.json({ portfolio: created ? mapPortfolioRow(created) : null }, 201);
  });

  app.get('/api/portfolios/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const row = await env
      .getDb()
      .prepare('SELECT * FROM portfolios WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<Parameters<typeof mapPortfolioRow>[0]>();
    if (!row) return c.json({ error: 'Portfolio not found' }, 404);
    return c.json({ portfolio: mapPortfolioRow(row) });
  });

  app.put('/api/portfolios/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = updatePortfolioSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid portfolio update' }, 400);
    }

    const db = env.getDb();
    const existing = await db
      .prepare('SELECT * FROM portfolios WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<Parameters<typeof mapPortfolioRow>[0]>();
    if (!existing) return c.json({ error: 'Portfolio not found' }, 404);

    const current = mapPortfolioRow(existing);
    if (parsed.data.isPublished === true && !current.isPublished && !parsed.data.explicitApproval) {
      return c.json(
        { error: 'Explicit publishing approval is required before making a portfolio public.' },
        400
      );
    }

    const nextSlug = parsed.data.slug ?? current.slug;
    if (nextSlug !== current.slug) {
      const conflict = await db
        .prepare('SELECT id FROM portfolios WHERE slug = ? AND id != ?')
        .bind(nextSlug, current.id)
        .first<{ id: string }>();
      if (conflict) {
        return c.json({ error: 'This portfolio URL slug is already in use.' }, 409);
      }
    }

    const nextTemplateId = parsed.data.templateId ?? current.templateId;
    const nextCustomization = parsed.data.customization
      ? { ...current.customization, ...parsed.data.customization, templateId: nextTemplateId }
      : { ...current.customization, templateId: nextTemplateId };
    const nextPublished = parsed.data.isPublished ?? current.isPublished;
    const nextPublishedAt = nextPublished ? current.publishedAt ?? new Date().toISOString() : null;
    const now = new Date().toISOString();

    await db
      .prepare(
        `UPDATE portfolios
         SET title = ?, slug = ?, is_published = ?, published_at = ?, template_id = ?, customization_json = ?, content_json = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .bind(
        parsed.data.title ?? current.title,
        nextSlug,
        nextPublished ? 1 : 0,
        nextPublishedAt,
        nextTemplateId,
        JSON.stringify(nextCustomization),
        JSON.stringify(parsed.data.content ?? current.content),
        now,
        current.id,
        user.id
      )
      .run();

    const updated = await db
      .prepare('SELECT * FROM portfolios WHERE id = ? AND user_id = ?')
      .bind(current.id, user.id)
      .first<Parameters<typeof mapPortfolioRow>[0]>();
    return c.json({ portfolio: updated ? mapPortfolioRow(updated) : null });
  });

  app.delete('/api/portfolios/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const res = await env
      .getDb()
      .prepare('DELETE FROM portfolios WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .run();
    if ((res.meta?.changes ?? 0) === 0) {
      return c.json({ error: 'Portfolio not found' }, 404);
    }
    return c.json({ ok: true });
  });

  // Public portfolio view — never exposes private dashboard data or unpublished portfolios
  app.get('/api/public/portfolio/:slug', async (c) => {
    const row = await env
      .getDb()
      .prepare('SELECT * FROM portfolios WHERE slug = ? AND is_published = 1')
      .bind(c.req.param('slug').toLowerCase())
      .first<Parameters<typeof mapPortfolioRow>[0]>();

    if (!row) {
      return c.json({ error: 'Portfolio not found or not published.' }, 404);
    }

    const mapped = mapPortfolioRow(row);
    const sanitizedContent = {
      ...mapped.content,
      personal: {
        ...mapped.content.personal,
        phone: undefined,
      },
    };
    return c.json({
      portfolio: {
        title: mapped.title,
        slug: mapped.slug,
        publishedAt: mapped.publishedAt,
        templateId: mapped.templateId,
        customization: mapped.customization,
        content: sanitizedContent,
      },
    });
  });

  // --- ASSETS (Original Image Preservation) ---
  app.post('/api/assets', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = await c.req.json().catch(() => null);
    const parsed = uploadAssetSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid image upload (max 2MB PNG/JPEG/WebP)' },
        400
      );
    }

    const id = generateId();
    const now = new Date().toISOString();
    const approxBytes = Math.ceil((parsed.data.dataBase64.length * 3) / 4);

    await env
      .getDb()
      .prepare(
        `INSERT INTO assets (id, user_id, filename, mime_type, size_bytes, data_base64, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(id, user.id, parsed.data.filename, parsed.data.mimeType, approxBytes, parsed.data.dataBase64, now)
      .run();

    return c.json({ assetId: id, mimeType: parsed.data.mimeType, sizeBytes: approxBytes }, 201);
  });

  app.get('/api/assets/:id', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const row = await env
      .getDb()
      .prepare('SELECT mime_type, data_base64 FROM assets WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), user.id)
      .first<{ mime_type: string; data_base64: string }>();

    if (!row) return c.json({ error: 'Asset not found' }, 404);
    return c.json({ dataUrl: `data:${row.mime_type};base64,${row.data_base64}` });
  });

  // --- AVELORA AI ASSISTANT ---
  app.get('/api/ai/status', (c) => {
    const configured = Boolean(env.aiApiKey && env.aiApiKey.trim().length > 0);
    return c.json({
      available: configured,
      provider: configured ? 'gemini' : null,
      languages: ['en', 'te'],
    });
  });

  app.post('/api/ai/assist', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    if (!checkRateLimit(`ai:${user.id}`, 20, 60_000)) {
      return c.json({ error: 'AI rate limit reached. Please wait a minute.' }, 429);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = aiAssistSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid AI request' }, 400);
    }

    const apiKey = env.aiApiKey?.trim();
    if (!apiKey) {
      return c.json({
        available: false,
        code: 'AI_NOT_CONFIGURED',
        message:
          parsed.data.language === 'te'
            ? 'లైవ్ AI ప్రొవైడర్ కాన్ఫిగర్ చేయబడలేదు. నిర్వాహకుడు సర్వర్‌లో AI_API_KEY సెట్ చేసిన తర్వాత AI సూచనలు అందుబాటులో ఉంటాయి.'
            : 'Live AI generation is unavailable because no AI provider API key (AI_API_KEY) is configured on the server.',
      });
    }

    const systemInstruction = [
      'You are Avelora AI, a career and personal branding assistant.',
      `Respond in ${parsed.data.language === 'te' ? 'Telugu (తెలుగు)' : 'English'}.`,
      `Current page context: ${parsed.data.contextPage}.`,
      parsed.data.section ? `Active section: ${parsed.data.section}.` : '',
      'STRICT RULES:',
      '1. Never fabricate skills, degrees, experience, certifications, or metrics.',
      '2. Only refine or suggest phrasing based on information the user provided.',
      '3. Keep suggestions concise, accurate, and ready for the user to Accept, Edit, or Reject.',
    ]
      .filter(Boolean)
      .join('\n');

    const userContent = parsed.data.profileSnippet
      ? `${parsed.data.prompt}\n\nUser-approved context:\n${JSON.stringify(parsed.data.profileSnippet)}`
      : parsed.data.prompt;

    const model = env.aiModel || 'gemini-2.0-flash';
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userContent }] }],
          }),
        }
      );

      if (!resp.ok) {
        return c.json(
          {
            available: true,
            error: `AI provider returned status ${resp.status}. Please try again later.`,
          },
          502
        );
      }

      const data = (await resp.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      return c.json({ available: true, suggestion: text });
    } catch {
      return c.json(
        { available: true, error: 'Unable to reach AI provider right now.' },
        502
      );
    }
  });

  app.get('/api/ai/history', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const row = await env
      .getDb()
      .prepare('SELECT messages_json FROM ai_conversations WHERE user_id = ?')
      .bind(user.id)
      .first<{ messages_json: string }>();
    return c.json({ messages: row ? JSON.parse(row.messages_json) : [] });
  });

  app.put('/api/ai/history', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);

    const body = (await c.req.json().catch(() => null)) as { messages?: unknown[] } | null;
    const messages = Array.isArray(body?.messages) ? body.messages.slice(-50) : [];
    const now = new Date().toISOString();

    await env
      .getDb()
      .prepare(
        `INSERT INTO ai_conversations (id, user_id, context_page, messages_json, updated_at)
         VALUES (?, ?, 'global', ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET messages_json = excluded.messages_json, updated_at = excluded.updated_at`
      )
      .bind(user.id, user.id, JSON.stringify(messages), now)
      .run();

    return c.json({ ok: true });
  });

  app.delete('/api/ai/history', async (c) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Unauthorized' }, 401);
    await env.getDb().prepare('DELETE FROM ai_conversations WHERE user_id = ?').bind(user.id).run();
    return c.json({ ok: true });
  });

  return app;
}
