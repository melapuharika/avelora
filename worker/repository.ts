import type {
  AuthUser,
  PortfolioCustomization,
  PortfolioRecord,
  PortfolioTemplateId,
  ResumeCustomization,
  ResumeRecord,
  ResumeTemplateId,
  UserProfileData,
} from '../shared/types';
import {
  createEmptyProfile,
  DEFAULT_PORTFOLIO_CUSTOMIZATION,
  DEFAULT_RESUME_CUSTOMIZATION,
} from '../src/data/templates';
import type { DbAdapter } from './db';
import { generateId } from './crypto';

export async function loadUserProfile(db: DbAdapter, userId: string): Promise<UserProfileData> {
  const userRow = await db
    .prepare('SELECT email, full_name FROM users WHERE id = ?')
    .bind(userId)
    .first<{ email: string; full_name: string }>();

  const base = createEmptyProfile(userRow?.full_name ?? '', userRow?.email ?? '');

  const profileRow = await db
    .prepare('SELECT * FROM profiles WHERE user_id = ?')
    .bind(userId)
    .first<{
      creation_goal: string;
      industry: string;
      career_stage: string;
      personal_json: string;
      summary_json: string;
      interests_json: string;
    }>();

  if (profileRow) {
    base.creationGoal = profileRow.creation_goal as UserProfileData['creationGoal'];
    base.industry = profileRow.industry as UserProfileData['industry'];
    base.careerStage = profileRow.career_stage as UserProfileData['careerStage'];
    base.personal = { ...base.personal, ...JSON.parse(profileRow.personal_json || '{}') };
    base.summary = { ...base.summary, ...JSON.parse(profileRow.summary_json || '{}') };
    base.interests = JSON.parse(profileRow.interests_json || '[]');
  }

  const skillsRow = await db
    .prepare('SELECT skills_json FROM skills WHERE user_id = ?')
    .bind(userId)
    .first<{ skills_json: string }>();
  if (skillsRow) {
    base.skills = { ...base.skills, ...JSON.parse(skillsRow.skills_json || '{}') };
  }

  const eduRows = await db
    .prepare('SELECT * FROM education WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      institution: string;
      degree: string;
      specialization: string;
      start_year: string;
      graduation_year: string;
      grade: string;
      coursework: string;
      achievements: string;
    }>();
  base.education = eduRows.results.map((r) => ({
    id: r.id,
    institution: r.institution,
    degree: r.degree,
    specialization: r.specialization,
    startYear: r.start_year,
    graduationYear: r.graduation_year,
    grade: r.grade || undefined,
    coursework: r.coursework || undefined,
    achievements: r.achievements || undefined,
  }));

  const projRows = await db
    .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      title: string;
      description: string;
      problem_solved: string;
      technologies_json: string;
      contribution: string;
      features_json: string;
      verified_results: string;
      github_url: string;
      live_url: string;
      image_asset_id: string;
    }>();
  const assetMap = new Map<string, string>();
  const assetIds = projRows.results.map((r) => r.image_asset_id).filter(Boolean);
  if (assetIds.length > 0) {
    const assetRows = await db
      .prepare('SELECT id, mime_type, data_base64 FROM assets WHERE user_id = ?')
      .bind(userId)
      .all<{ id: string; mime_type: string; data_base64: string }>();
    for (const a of assetRows.results) {
      assetMap.set(a.id, `data:${a.mime_type};base64,${a.data_base64}`);
    }
  }

  base.projects = projRows.results.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    problemSolved: r.problem_solved || undefined,
    technologies: JSON.parse(r.technologies_json || '[]'),
    contribution: r.contribution || undefined,
    features: JSON.parse(r.features_json || '[]'),
    verifiedResults: r.verified_results || undefined,
    githubUrl: r.github_url || undefined,
    liveUrl: r.live_url || undefined,
    imageAssetId: r.image_asset_id || undefined,
    imageDataUrl: r.image_asset_id ? assetMap.get(r.image_asset_id) : undefined,
  }));

  const expRows = await db
    .prepare('SELECT * FROM experience WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      entry_type: string;
      role: string;
      organization: string;
      location: string;
      start_date: string;
      end_date: string;
      is_current: number;
      highlights_json: string;
    }>();
  base.experience = expRows.results.map((r) => ({
    id: r.id,
    type: (r.entry_type as UserProfileData['experience'][0]['type']) || 'experience',
    role: r.role,
    organization: r.organization,
    location: r.location || undefined,
    startDate: r.start_date,
    endDate: r.end_date,
    isCurrent: Boolean(r.is_current),
    highlights: JSON.parse(r.highlights_json || '[]'),
  }));

  const certRows = await db
    .prepare('SELECT * FROM certifications WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      name: string;
      issuer: string;
      issue_date: string;
      credential_url: string;
    }>();
  base.certifications = certRows.results.map((r) => ({
    id: r.id,
    name: r.name,
    issuer: r.issuer,
    issueDate: r.issue_date || undefined,
    credentialUrl: r.credential_url || undefined,
  }));

  const achRows = await db
    .prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      title: string;
      category: string;
      date_label: string;
      description: string;
    }>();
  base.achievements = achRows.results.map((r) => ({
    id: r.id,
    title: r.title,
    category: (r.category as UserProfileData['achievements'][0]['category']) || 'achievement',
    date: r.date_label || undefined,
    description: r.description || undefined,
  }));

  const customRows = await db
    .prepare('SELECT * FROM custom_sections WHERE user_id = ? ORDER BY sort_order ASC')
    .bind(userId)
    .all<{
      id: string;
      title: string;
      entries_json: string;
    }>();
  base.customSections = customRows.results.map((r) => ({
    id: r.id,
    title: r.title,
    entries: JSON.parse(r.entries_json || '[]'),
  }));

  return base;
}

export async function saveUserProfile(
  db: DbAdapter,
  userId: string,
  profile: UserProfileData
): Promise<void> {
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO profiles (user_id, creation_goal, industry, career_stage, personal_json, summary_json, interests_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         creation_goal = excluded.creation_goal,
         industry = excluded.industry,
         career_stage = excluded.career_stage,
         personal_json = excluded.personal_json,
         summary_json = excluded.summary_json,
         interests_json = excluded.interests_json,
         updated_at = excluded.updated_at`
    )
    .bind(
      userId,
      profile.creationGoal,
      profile.industry,
      profile.careerStage,
      JSON.stringify(profile.personal),
      JSON.stringify(profile.summary),
      JSON.stringify(profile.interests),
      now
    )
    .run();

  await db
    .prepare(
      `INSERT INTO skills (user_id, skills_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET skills_json = excluded.skills_json, updated_at = excluded.updated_at`
    )
    .bind(userId, JSON.stringify(profile.skills), now)
    .run();

  // Replace normalized child rows for this user
  await db.prepare('DELETE FROM education WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.education.length; i++) {
    const e = profile.education[i];
    await db
      .prepare(
        `INSERT INTO education (id, user_id, sort_order, institution, degree, specialization, start_year, graduation_year, grade, coursework, achievements)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        e.id || generateId(),
        userId,
        i,
        e.institution || '',
        e.degree || '',
        e.specialization || '',
        e.startYear || '',
        e.graduationYear || '',
        e.grade || '',
        e.coursework || '',
        e.achievements || ''
      )
      .run();
  }

  await db.prepare('DELETE FROM projects WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.projects.length; i++) {
    const p = profile.projects[i];
    await db
      .prepare(
        `INSERT INTO projects (id, user_id, sort_order, title, description, problem_solved, technologies_json, contribution, features_json, verified_results, github_url, live_url, image_asset_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        p.id || generateId(),
        userId,
        i,
        p.title || '',
        p.description || '',
        p.problemSolved || '',
        JSON.stringify(p.technologies || []),
        p.contribution || '',
        JSON.stringify(p.features || []),
        p.verifiedResults || '',
        p.githubUrl || '',
        p.liveUrl || '',
        p.imageAssetId || ''
      )
      .run();
  }

  await db.prepare('DELETE FROM experience WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.experience.length; i++) {
    const ex = profile.experience[i];
    await db
      .prepare(
        `INSERT INTO experience (id, user_id, sort_order, entry_type, role, organization, location, start_date, end_date, is_current, highlights_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        ex.id || generateId(),
        userId,
        i,
        ex.type || 'experience',
        ex.role || '',
        ex.organization || '',
        ex.location || '',
        ex.startDate || '',
        ex.endDate || '',
        ex.isCurrent ? 1 : 0,
        JSON.stringify(ex.highlights || [])
      )
      .run();
  }

  await db.prepare('DELETE FROM certifications WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.certifications.length; i++) {
    const c = profile.certifications[i];
    await db
      .prepare(
        `INSERT INTO certifications (id, user_id, sort_order, name, issuer, issue_date, credential_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        c.id || generateId(),
        userId,
        i,
        c.name || '',
        c.issuer || '',
        c.issueDate || '',
        c.credentialUrl || ''
      )
      .run();
  }

  await db.prepare('DELETE FROM achievements WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.achievements.length; i++) {
    const a = profile.achievements[i];
    await db
      .prepare(
        `INSERT INTO achievements (id, user_id, sort_order, title, category, date_label, description)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        a.id || generateId(),
        userId,
        i,
        a.title || '',
        a.category || 'achievement',
        a.date || '',
        a.description || ''
      )
      .run();
  }

  await db.prepare('DELETE FROM custom_sections WHERE user_id = ?').bind(userId).run();
  for (let i = 0; i < profile.customSections.length; i++) {
    const cs = profile.customSections[i];
    await db
      .prepare(
        `INSERT INTO custom_sections (id, user_id, sort_order, title, entries_json)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(cs.id || generateId(), userId, i, cs.title || '', JSON.stringify(cs.entries || []))
      .run();
  }
}

export function mapResumeRow(row: {
  id: string;
  user_id: string;
  title: string;
  template_id: string;
  customization_json: string;
  content_json: string;
  created_at: string;
  updated_at: string;
}): ResumeRecord {
  const custom = JSON.parse(row.customization_json || '{}') as Partial<ResumeCustomization>;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    templateId: (row.template_id || 'ats-classic') as ResumeTemplateId,
    customization: { ...DEFAULT_RESUME_CUSTOMIZATION, ...custom },
    content: JSON.parse(row.content_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapPortfolioRow(row: {
  id: string;
  user_id: string;
  title: string;
  slug: string;
  is_published: number;
  published_at: string | null;
  template_id: string;
  customization_json: string;
  content_json: string;
  created_at: string;
  updated_at: string;
}): PortfolioRecord {
  const custom = JSON.parse(row.customization_json || '{}') as Partial<PortfolioCustomization>;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    slug: row.slug,
    isPublished: Boolean(row.is_published),
    publishedAt: row.published_at,
    templateId: (row.template_id || 'minimal-professional') as PortfolioTemplateId,
    customization: { ...DEFAULT_PORTFOLIO_CUSTOMIZATION, ...custom },
    content: JSON.parse(row.content_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAuthUserById(db: DbAdapter, userId: string): Promise<AuthUser | null> {
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.created_at,
              COALESCE(p.theme, 'light') as theme,
              COALESCE(p.language, 'en') as language
       FROM users u
       LEFT JOIN user_preferences p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .bind(userId)
    .first<{
      id: string;
      email: string;
      full_name: string;
      created_at: string;
      theme: 'light' | 'dark';
      language: 'en' | 'te';
    }>();

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    theme: row.theme,
    language: row.language,
    createdAt: row.created_at,
  };
}
