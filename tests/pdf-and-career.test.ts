import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createEmptyProfile, DEFAULT_RESUME_CUSTOMIZATION } from '../src/data/templates';
import { generateResumePdfBytes } from '../src/lib/pdfExport';
import {
  analyzeResumeText,
  compareResumeWithJobDescription,
  evaluatePracticeAnswer,
  getInterviewQuestions,
  profileToPlainText,
} from '../src/lib/careerAnalysis';

describe('PDF Export & Career Analysis', () => {
  it('generates a valid single-page and multi-page A4 PDF with pdf-lib', async () => {
    const profile = createEmptyProfile('Ananya Rao', 'ananya@example.com');
    profile.personal.professionalTitle = 'Software Engineer';
    profile.summary.statement =
      'Computer Science graduate building accessible React and TypeScript applications.';
    profile.skills.programmingLanguages = ['TypeScript', 'Python'];
    profile.education.push({
      id: 'edu-1',
      institution: 'JNTU Hyderabad',
      degree: 'B.Tech',
      specialization: 'Computer Science',
      startYear: '2021',
      graduationYear: '2025',
    });

    const singleBytes = await generateResumePdfBytes(profile, DEFAULT_RESUME_CUSTOMIZATION);
    const singleDoc = await PDFDocument.load(singleBytes);
    expect(singleDoc.getPageCount()).toBe(1);
    const size = singleDoc.getPage(0).getSize();
    expect(Math.round(size.width)).toBe(595);
    expect(Math.round(size.height)).toBe(842);

    // Long multi-page resume test
    for (let i = 0; i < 18; i++) {
      profile.projects.push({
        id: `p-${i}`,
        title: `Project ${i + 1}`,
        description:
          'Designed and implemented a full-stack web module with validation, automated tests, and accessible responsive layouts across desktop and mobile.',
        technologies: ['React', 'TypeScript', 'SQLite'],
      });
    }

    const multiBytes = await generateResumePdfBytes(profile, DEFAULT_RESUME_CUSTOMIZATION);
    const multiDoc = await PDFDocument.load(multiBytes);
    expect(multiDoc.getPageCount()).toBeGreaterThan(1);

    // Two-column sidebar and corporate band templates
    const navyBytes = await generateResumePdfBytes(profile, {
      ...DEFAULT_RESUME_CUSTOMIZATION,
      templateId: 'navy-professional',
      layout: 'two-column',
    });
    const navyDoc = await PDFDocument.load(navyBytes);
    expect(navyDoc.getPageCount()).toBeGreaterThanOrEqual(1);

    const corpBytes = await generateResumePdfBytes(profile, {
      ...DEFAULT_RESUME_CUSTOMIZATION,
      templateId: 'corporate-professional',
    });
    const corpDoc = await PDFDocument.load(corpBytes);
    expect(corpDoc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it('embeds Unicode fonts and preserves selectable Telugu and English text in exported PDFs', async () => {
    const profile = createEmptyProfile('అనన్య రావు (Ananya Rao)', 'ananya@example.com');
    profile.personal.professionalTitle = 'సాఫ్ట్‌వేర్ ఇంజనీర్ | Software Engineer';
    profile.summary.statement =
      'తెలుగు మరియు ఇంగ్లీష్ భాషలలో స్పష్టమైన వెబ్ అప్లికేషన్లను నిర్మించే డెవలపర్. Building accessible apps.';

    const bytes = await generateResumePdfBytes(profile, DEFAULT_RESUME_CUSTOMIZATION);
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = pdfjs.getDocument({ data: bytes, verbosity: 0 });
    const doc = await loadingTask.promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const extractedText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    const compactText = extractedText.replace(/\s+/g, '');

    expect(extractedText).toContain('Ananya Rao');
    expect(compactText).toContain('అనన్య');
    expect(extractedText).toContain('Software Engineer');
    expect(compactText).toContain('తెలుగు');
    expect(extractedText).toContain('Building accessible apps.');
  });

  it('analyzes resume text deterministically and compares job descriptions honestly', () => {
    const profile = createEmptyProfile('Kiran Kumar', 'kiran@example.com');
    profile.summary.statement = 'Built React and TypeScript web dashboards.';
    profile.skills.programmingLanguages = ['TypeScript'];
    profile.skills.frameworks = ['React'];
    profile.projects.push({
      id: 'p1',
      title: 'Analytics Dashboard',
      description: 'Built interactive charts with React and TypeScript.',
      technologies: ['React', 'TypeScript'],
    });

    const report = analyzeResumeText(profileToPlainText(profile), profile);
    expect(report.analysisType).toBe('deterministic-heuristic');
    expect(report.checks.some((c) => c.category === 'Contact' && c.status === 'pass')).toBe(true);

    const match = compareResumeWithJobDescription(
      profile,
      'Looking for a React and TypeScript developer with Docker and PostgreSQL experience.'
    );
    expect(match.matchedSkills).toContain('react');
    expect(match.matchedSkills).toContain('typescript');
    expect(match.unmentionedJdKeywords).toContain('docker');
    expect(match.unmentionedJdKeywords).toContain('postgresql');
    expect(match.relevantProjects).toContain('Analytics Dashboard');

    const questions = getInterviewQuestions('software_it', 'fresher');
    expect(questions.length).toBeGreaterThanOrEqual(3);

    const feedback = evaluatePracticeAnswer(
      'I built a React project because we needed faster reporting, and as a result our team reduced manual entry.'
    );
    expect(feedback.wordCount).toBeGreaterThan(10);
  });
});
