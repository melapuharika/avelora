// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createApp } from '../worker/app';
import { createNodeSqliteAdapter } from '../worker/node-sqlite';

function extractCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') || '';
  return raw.split(';')[0] || '';
}

describe('Avelora API & Security Integration', () => {
  it('enforces auth, user isolation, explicit portfolio publish approval, honest AI status, and account deletion', async () => {
    const { db, close } = createNodeSqliteAdapter(':memory:');
    const app = createApp({ getDb: () => db, isProduction: false });

    try {
      // 1. Register User A
      const regA = await app.request('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ananya@example.com',
          password: 'Password123!',
          fullName: 'Ananya Rao',
        }),
      });
      expect(regA.status).toBe(201);
      const cookieA = extractCookie(regA);
      expect(cookieA).toContain('avelora_session=');

      // 2. Register User B
      const regB = await app.request('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'vikram@example.com',
          password: 'Password123!',
          fullName: 'Vikram Nair',
        }),
      });
      expect(regB.status).toBe(201);
      const cookieB = extractCookie(regB);

      // 3. User A creates a resume & portfolio
      const createRes = await app.request('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ title: 'Software Fresher Resume', templateId: 'ats-classic' }),
      });
      expect(createRes.status).toBe(201);
      const resumeId = ((await createRes.json()) as { resume: { id: string } }).resume.id;

      // 4. User B cannot access or delete User A's resume
      const bReadA = await app.request(`/api/resumes/${resumeId}`, {
        headers: { Cookie: cookieB },
      });
      expect(bReadA.status).toBe(404);

      const bDeleteA = await app.request(`/api/resumes/${resumeId}`, {
        method: 'DELETE',
        headers: { Cookie: cookieB },
      });
      expect(bDeleteA.status).toBe(404);

      // 5. Portfolio publishing requires explicitApproval: true
      const createPf = await app.request('/api/portfolios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ title: 'Ananya Portfolio', slug: 'ananya-rao-test' }),
      });
      expect(createPf.status).toBe(201);
      const pfId = ((await createPf.json()) as { portfolio: { id: string } }).portfolio.id;

      // Unpublished portfolio is NOT accessible publicly
      const pubBefore = await app.request('/api/public/portfolio/ananya-rao-test');
      expect(pubBefore.status).toBe(404);

      // Attempt publish without explicitApproval -> 400
      const pubNoApproval = await app.request(`/api/portfolios/${pfId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ isPublished: true }),
      });
      expect(pubNoApproval.status).toBe(400);

      // Publish with explicitApproval -> 200 & publicly accessible
      const pubWithApproval = await app.request(`/api/portfolios/${pfId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ isPublished: true, explicitApproval: true }),
      });
      expect(pubWithApproval.status).toBe(200);

      const pubAfter = await app.request('/api/public/portfolio/ananya-rao-test');
      expect(pubAfter.status).toBe(200);
      const pubBody = (await pubAfter.json()) as {
        portfolio: { content: { personal: { phone?: string } } };
      };
      expect(pubBody.portfolio.content.personal.phone).toBeUndefined();

      // 5b. Cross-origin CSRF protection
      const csrfAttempt = await app.request('/api/resumes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieA,
          Origin: 'https://evil.example',
          Host: '127.0.0.1:8787',
        },
        body: JSON.stringify({ title: 'CSRF Resume' }),
      });
      expect(csrfAttempt.status).toBe(403);

      // 6. Honest AI status when AI_API_KEY is not configured
      const aiStatus = await app.request('/api/ai/status');
      expect(aiStatus.status).toBe(200);
      expect(await aiStatus.json()).toMatchObject({ available: false });

      const aiAssist = await app.request('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ prompt: 'Improve summary', language: 'en' }),
      });
      expect(aiAssist.status).toBe(200);
      expect(await aiAssist.json()).toMatchObject({
        available: false,
        code: 'AI_NOT_CONFIGURED',
      });

      // 7. Account deletion cascades cleanly
      const delAcc = await app.request('/api/auth/account', {
        method: 'DELETE',
        headers: { Cookie: cookieA },
      });
      expect(delAcc.status).toBe(200);

      const pubAfterDelete = await app.request('/api/public/portfolio/ananya-rao-test');
      expect(pubAfterDelete.status).toBe(404);
    } finally {
      close();
    }
  });
});
