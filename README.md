# Avelora

**Tagline:** *Build Your Identity. Shape Your Future.*

Avelora is a Personal Branding, Resume Building, Portfolio Creation, and AI-powered Career Platform where users create resumes, personal portfolio websites, and career materials from one unified profile.

---

## Architecture

- **Frontend:** React 18, TypeScript, Vite (with route-level code splitting), Tailwind CSS, React Router, `pdf-lib` (selectable-text A4 PDF export), `pdfjs-dist` (uploaded PDF text extraction).
- **Backend:** Cloudflare Workers (`worker/index.ts`), Hono (`worker/app.ts`), Zod validation (`worker/validation.ts`), PBKDF2 password hashing + SHA-256 HTTP-only cookie sessions (`worker/crypto.ts`).
- **Database:** Cloudflare D1 (SQLite) with normalized schema in `migrations/0001_initial.sql`. Local development uses Node's built-in `node:sqlite` via `worker/local-server.ts`.

---

## Installation & Local Development

1. **Prerequisites:** Node.js 22+ (tested on Node `v26.15.1`), npm `11+`.
2. **Install dependencies:**
   ```bash
   npm ci
   ```
3. **Start the local API server** (creates `.avelora-local/avelora.db` and applies `migrations/0001_initial.sql` automatically):
   ```bash
   npm run dev:api
   ```
4. **Start the Vite frontend** (in a second terminal):
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173`.

---

## Environment Variables

| Variable | Where | Required | Description |
| --- | --- | --- | --- |
| `API_PORT` | Local Node API | No (default `8787`) | Port for `worker/local-server.ts`. |
| `AI_API_KEY` | Server / Worker Secret | No | Google Gemini API key for live Avelora AI suggestions. Never expose in frontend code. |
| `AI_MODEL` | Server / Worker Var | No (default `gemini-2.0-flash`) | Gemini model ID used by `/api/ai/assist`. |

---

## Avelora AI Configuration

Avelora AI supports **English** and **Telugu** with Accept / Edit / Reject controls and never fabricates credentials.

- **Local development (PowerShell):**
  ```powershell
  $env:AI_API_KEY="your-gemini-api-key"
  npm run dev:api
  ```
- **Cloudflare Workers:**
  ```bash
  npx wrangler secret put AI_API_KEY
  ```
- Without `AI_API_KEY`, `/api/ai/status` returns `{ "available": false }` and the UI honestly informs the user that live AI generation is unavailable.

---

## Testing

- **TypeScript check:** `npm run typecheck`
- **Unit, component, PDF Unicode, career & API security tests:** `npm test`
- **Production build:** `npm run build`
- **Playwright E2E browser tests:** `npm run test:e2e` (requires `npx playwright install chromium`)

---

## Cloudflare Production Deployment Guide

> **Note:** Do not deploy or create external Cloudflare resources without explicit project owner approval.

### 1. Create & Configure D1 Database
```bash
npx wrangler login
npx wrangler d1 create avelora-db
```
Copy the returned `database_id` into `wrangler.toml` replacing `REPLACE_WITH_D1_DATABASE_ID`.

### 2. Apply Migrations
```bash
npm run db:migrate:remote
```

### 3. Deploy Worker API & Pages Frontend
```bash
npm run deploy:worker
npm run deploy:pages
```

### 4. Verify & Rollback
- **Health check:** `GET https://<your-worker-url>/api/health` → `{"ok":true,"service":"avelora-api"}`
- **Rollback Worker:** `npx wrangler rollback`
- **Rollback Pages:** Use Cloudflare Dashboard → Pages → Deployments → Rollback to previous deployment.

---

## Security Notes

- Passwords hashed with PBKDF2-SHA256 (100,000 iterations, random 16-byte salt).
- Session tokens are random 256-bit values stored hashed (SHA-256) in `sessions` and delivered via `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production).
- Cross-origin state-changing requests (`Origin` vs `Host` mismatch) are rejected with `403`.
- All private routes enforce `user_id` ownership checks; public portfolio endpoints (`/api/public/portfolio/:slug`) only serve explicitly published portfolios (`is_published = 1` with `explicitApproval: true`) and strip private phone numbers.
- Uploaded images are validated (PNG/JPEG/WebP, ≤ 2 MB) and preserved untouched.

---

## Free-Tier Limits & Known Limitations

- **Cloudflare Workers Free:** 100,000 requests/day, 10 ms CPU time/request.
- **Cloudflare D1 Free:** 5 GB storage, 5M rows read/day, 100k rows written/day.
- **PDF Export & Fonts:** Uses `pdf-lib` + `@pdf-lib/fontkit` with embedded `NotoSans-Regular.ttf`, `NotoSans-Bold.ttf`, and `NotoSansTelugu-Regular.ttf` (licensed under **SIL Open Font License 1.1**, see `public/fonts/LICENSE.txt`) for selectable-text English and Telugu A4 PDFs.
- **AI Costs:** Live AI usage is metered by your configured AI provider; Avelora does not assume unlimited free AI.
