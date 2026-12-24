import { expect, test } from '@playwright/test';
import fs from 'node:fs';

test.describe('Avelora End-to-End Browser Verification', () => {
  test('landing page renders cleanly across desktop, tablet, and mobile with zero console/network errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 500) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expect(page.getByText('Your Career Story, Beautifully Built.')).toBeVisible();
      await expect(page.getByRole('link', { name: /Build My Resume/i })).toBeVisible();
    }

    // Interactive preview toggle
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: /Portfolio Preview/i }).click();
    await expect(page.getByText('avelora.app/p/ananya-rao')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('full user journey: register, questionnaire, dashboard, resume PDF export, portfolio publish, career tools, cross-user isolation, and account deletion', async ({
    page,
    browser,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const unique = Date.now();
    const emailA = `ananya.${unique}@example.com`;
    const emailB = `vikram.${unique}@example.com`;
    const slug = `ananya-${unique}`;

    // 1. Register User A
    await page.goto('/auth?mode=register');
    await page.getByLabel('Full Name').fill('Ananya Rao');
    await page.getByLabel('Email Address').fill(emailA);
    await page.getByLabel('Password').fill('SecurePass123!');
    await page.locator('form').getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Welcome back, Ananya Rao')).toBeVisible();

    // 2. Questionnaire: fill personal info & summary with autosave
    await page.goto('/questionnaire');
    await expect(page.getByText('Smart Profile Questionnaire')).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByPlaceholder('+91 98765 43210').fill('+91 90000 11111');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page
      .getByPlaceholder(/2–4 concise sentences/i)
      .fill('Built accessible React and TypeScript web applications.');
    await expect(page.getByText('All changes saved')).toBeVisible({ timeout: 10_000 });

    // 3. Resume Builder + Real PDF Download
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /Create Resume/i }).first().click();
    await expect(page).toHaveURL(/\/resume-builder\?id=/);
    const resumeUrl = page.url();
    await expect(page.getByRole('heading', { name: 'Ananya Rao' })).toBeVisible();

    // Switch template via quick selector
    await page.getByLabel('Quick switch resume template').selectOption('navy-professional');
    await expect(page.getByRole('heading', { name: 'Ananya Rao' })).toBeVisible();

    // Add an Education entry in the focused editor and verify data preservation across template switch
    await page.getByRole('button', { name: /Education/i }).click();
    await page.getByRole('button', { name: /Add Education/i }).click();
    await page.getByPlaceholder('Institution').fill('JNTU Hyderabad');
    await page.getByPlaceholder('Degree (e.g., B.Tech)').fill('B.Tech');
    await expect(page.getByText('JNTU Hyderabad')).toBeVisible();
    await page.getByLabel('Quick switch resume template').selectOption('corporate-professional');
    await expect(page.getByText('JNTU Hyderabad')).toBeVisible();

    // Download A4 PDF
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download A4 PDF/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
    const pdfPath = await download.path();
    expect(pdfPath).toBeTruthy();
    if (pdfPath) {
      const stat = fs.statSync(pdfPath);
      expect(stat.size).toBeGreaterThan(2000);
    }

    // 4. Portfolio Builder (3-panel studio) + Explicit Publishing Consent + Public Page + Unpublish
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /Create Portfolio/i }).first().click();
    await expect(page).toHaveURL(/\/portfolio-builder\?id=/);
    const portfolioUrl = page.url();

    // Add a project directly in Portfolio Builder
    await page.getByRole('button', { name: /Projects/i }).first().click();
    await page.getByRole('button', { name: /Add Project/i }).click();
    await page.getByPlaceholder('Project Title').fill('CivicTrack Portal');
    await expect(page.getByText('CivicTrack Portal')).toBeVisible();

    // Switch template via 100-template gallery and verify data preservation
    await page.getByRole('button', { name: /Templates \(100\)/i }).click();
    await expect(page.getByText(/Portfolio Template Library/i)).toBeVisible();
    await page.getByRole('button', { name: 'Use' }).nth(1).click();
    await expect(page.getByText('CivicTrack Portal')).toBeVisible();

    // Test Tablet & Mobile preview buttons
    await page.getByLabel('Tablet Preview').click();
    await page.getByLabel('Mobile Preview').click();
    await page.getByLabel('Desktop Preview').click();

    // Go to Design Settings to edit slug
    await page.getByRole('button', { name: /Design Settings/i }).click();
    const slugInput = page.locator('input[value^="ananya"]');
    await slugInput.fill(slug);
    await expect(page.getByText('Saved')).toBeVisible({ timeout: 10_000 });

    // Trigger Publish -> Confirm Dialog -> Approve & Publish
    await page.getByRole('button', { name: /Publish Portfolio/i }).click();
    await expect(page.getByText('Publish Portfolio Publicly?')).toBeVisible();
    await page.getByRole('button', { name: /Approve & Publish/i }).click();
    await expect(page.getByText('Published', { exact: true })).toBeVisible();

    // Verify public portfolio route works & phone is NOT exposed
    await page.goto(`/p/${slug}`);
    await expect(page.getByRole('heading', { name: 'Ananya Rao' })).toBeVisible();
    await expect(page.getByText('CivicTrack Portal')).toBeVisible();
    await expect(page.getByText('+91 90000 11111')).not.toBeVisible();

    // Unpublish and verify draft status & public route unavailable
    await page.goto(portfolioUrl);
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByText('Private Draft').first()).toBeVisible();
    await page.goto(`/p/${slug}`);
    await expect(page.getByText('Portfolio Unavailable')).toBeVisible();

    // 5. Career Tools (Analyzer, Job Match, Interview Coach)
    await page.goto('/career-tools');
    await expect(page.getByText('Analyzing Your Avelora Profile Resume')).toBeVisible();
    await page.getByRole('button', { name: /Job Match Assistant/i }).click();
    await page.getByLabel('Paste Target Job Description').fill('Looking for React and Docker skills.');
    await page.getByRole('button', { name: /Compare With My Profile/i }).click();
    await expect(page.getByText(/Unmentioned JD Keywords/i)).toBeVisible();

    await page.getByRole('button', { name: /Interview Coach/i }).click();
    await page
      .getByLabel('Your Practice Answer')
      .fill('I built a React dashboard because our team needed clear reporting, and as a result we saved time.');
    await page.getByRole('button', { name: /Check Clarity & Structure/i }).click();
    await expect(page.getByText(/Practice Feedback/i)).toBeVisible();

    // 6. Cross-User Isolation in separate browser context
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto('/auth?mode=register');
    await pageB.getByLabel('Full Name').fill('Vikram Nair');
    await pageB.getByLabel('Email Address').fill(emailB);
    await pageB.getByLabel('Password').fill('SecurePass123!');
    await pageB.locator('form').getByRole('button', { name: 'Create Account' }).click();
    await expect(pageB).toHaveURL(/\/dashboard/);

    // Attempt to fetch User A's resume API directly from User B's session
    const resumeId = new URL(resumeUrl).searchParams.get('id');
    const apiStatus = await pageB.evaluate(async (id) => {
      const r = await fetch(`/api/resumes/${id}`, { credentials: 'include' });
      return r.status;
    }, resumeId);
    expect(apiStatus).toBe(404);
    await contextB.close();

    // 7. Settings & Account Deletion
    await page.goto('/settings');
    await page.getByRole('button', { name: /Delete My Account/i }).click();
    await page.getByRole('button', { name: /Yes, Delete Everything/i }).click();
    await expect(page).toHaveURL('/');

    // Filter out expected 401/404 from intentional unpublished-portfolio check
    const unexpectedErrors = consoleErrors.filter(
      (e) => !e.includes('401') && !e.includes('404')
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test('redesigned dashboard: sidebar navigation, search, quick actions, document preview, AI widget, and mobile drawer', async ({
    page,
  }) => {
    const unique = Date.now();
    await page.goto('/auth?mode=register');
    await page.getByLabel('Full Name').fill('Ananya Rao');
    await page.getByLabel('Email Address').fill(`dash.${unique}@example.com`);
    await page.getByLabel('Password').fill('SecurePass123!');
    await page.locator('form').getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Hero greeting & Career Profile breakdown
    await expect(page.getByRole('heading', { name: /Ananya Rao/i })).toBeVisible();
    await expect(page.getByText('Career Profile')).toBeVisible();

    // Quick Actions -> Template Discovery
    await page.getByRole('button', { name: '100 Portfolio Templates' }).click();
    await expect(page.getByText(/Portfolio Template Library/i)).toBeVisible();
    await page.getByLabel('Close template gallery').click();

    // Avelora AI card opens floating AI widget
    await page.getByRole('button', { name: /Ask a career question/i }).click();
    await expect(page.getByRole('complementary', { name: /Avelora AI Assistant/i })).toBeVisible();
    await page.getByLabel('Close Avelora AI').click();

    // Sidebar view switching
    await page.getByRole('button', { name: /My Resumes \(0\)/i }).click();
    await expect(page.getByRole('heading', { name: /My Resumes \(0\)/i })).toBeVisible();

    // Mobile drawer
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByLabel('Open navigation menu').click();
    await expect(page.getByRole('button', { name: 'Overview' })).toBeVisible();
    await page.getByLabel('Close navigation menu').click();
  });
});
