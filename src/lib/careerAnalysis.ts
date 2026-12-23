import type { IndustryCategory, UserProfileData } from '@shared/types';

export interface ResumeCheckItem {
  category:
    | 'Contact'
    | 'Sections'
    | 'Clarity'
    | 'Readability'
    | 'Grammar & Spelling'
    | 'Formatting'
    | 'Projects'
    | 'Repetition';
  status: 'pass' | 'improve';
  finding: string;
  suggestion: string;
}

export interface ResumeAnalysisReport {
  analysisType: 'deterministic-heuristic';
  wordCount: number;
  checks: ResumeCheckItem[];
  repeatedWords: string[];
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'have', 'using',
  'will', 'are', 'was', 'were', 'been', 'being', 'about', 'through', 'over', 'under',
]);

export function profileToPlainText(profile: UserProfileData): string {
  const parts: string[] = [
    profile.personal.fullName,
    profile.personal.professionalTitle,
    profile.personal.email,
    profile.personal.phone ?? '',
    profile.personal.location ?? '',
    profile.summary.statement,
    ...profile.education.map((e) => `${e.degree} ${e.specialization} ${e.institution}`),
    ...profile.experience.flatMap((ex) => [ex.role, ex.organization, ...ex.highlights]),
    ...profile.projects.flatMap((p) => [p.title, p.description, ...p.technologies]),
    ...Object.values(profile.skills).flat(),
    ...profile.certifications.map((c) => `${c.name} ${c.issuer}`),
  ];
  return parts.filter(Boolean).join('\n');
}

export function analyzeResumeText(rawText: string, profile?: UserProfileData): ResumeAnalysisReport {
  const text = rawText.trim();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = text.toLowerCase();

  const checks: ResumeCheckItem[] = [];

  // 1. Contact info check
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasLink = /(linkedin\.com|github\.com|https?:\/\/)/i.test(text);
  checks.push({
    category: 'Contact',
    status: hasEmail ? 'pass' : 'improve',
    finding: hasEmail
      ? 'Email address detected.'
      : 'No valid email address detected in resume text.',
    suggestion: hasEmail
      ? hasLink
        ? 'Contact details and professional links are present.'
        : 'Consider adding a LinkedIn, GitHub, or portfolio link if applicable.'
      : 'Add a professional email address at the top of your resume.',
  });

  // 2. Essential sections
  const missingSections: string[] = [];
  if (profile) {
    if (!profile.summary.statement.trim()) missingSections.push('Summary');
    if (profile.education.length === 0) missingSections.push('Education');
    if (Object.values(profile.skills).flat().length === 0) missingSections.push('Skills');
    if (profile.projects.length === 0 && profile.experience.length === 0) {
      missingSections.push('Projects or Experience');
    }
  } else {
    if (!/(education|university|college|b\.tech|bachelor|master)/i.test(lower)) {
      missingSections.push('Education');
    }
    if (!/(skills|technologies|tools|languages)/i.test(lower)) {
      missingSections.push('Skills');
    }
    if (!/(project|experience|internship)/i.test(lower)) {
      missingSections.push('Projects or Experience');
    }
  }

  checks.push({
    category: 'Sections',
    status: missingSections.length === 0 ? 'pass' : 'improve',
    finding:
      missingSections.length === 0
        ? 'Core resume sections are present.'
        : `Potentially missing sections: ${missingSections.join(', ')}.`,
    suggestion:
      missingSections.length === 0
        ? 'Section coverage looks solid.'
        : 'Include the missing sections relevant to your career stage.',
  });

  // 3. Readability & length
  const lengthStatus = wordCount >= 120 && wordCount <= 850 ? 'pass' : 'improve';
  checks.push({
    category: 'Readability',
    status: lengthStatus,
    finding: `Estimated length: ${wordCount} words.`,
    suggestion:
      wordCount < 120
        ? 'Your resume appears brief. Expand project descriptions with what you built and why.'
        : wordCount > 850
        ? 'Your resume is quite dense. Trim older or repetitive bullets to keep it scannable.'
        : 'Word count is in a clean, scannable range for 1–2 pages.',
  });

  // 4. Action verbs & clarity
  const actionVerbs = [
    'built', 'designed', 'developed', 'implemented', 'led', 'created', 'improved',
    'analyzed', 'automated', 'reduced', 'launched', 'researched', 'managed', 'coordinated',
  ];
  const matchedVerbs = actionVerbs.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(lower));
  checks.push({
    category: 'Clarity',
    status: matchedVerbs.length >= 2 ? 'pass' : 'improve',
    finding: `Detected ${matchedVerbs.length} strong action verbs (${matchedVerbs.slice(0, 5).join(', ') || 'none'}).`,
    suggestion:
      matchedVerbs.length >= 2
        ? 'Good use of concrete action verbs.'
        : 'Start bullet points with specific action verbs (e.g., Built, Designed, Analyzed, Led).',
  });

  // 5. Repeated words check
  const freq = new Map<string, number>();
  for (const w of words) {
    const clean = w.toLowerCase().replace(/[^a-z]/g, '');
    if (clean.length < 4 || STOP_WORDS.has(clean)) continue;
    freq.set(clean, (freq.get(clean) ?? 0) + 1);
  }
  const repeatedWords = Array.from(freq.entries())
    .filter(([, count]) => count >= 6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => `${word} (${count}×)`);

  checks.push({
    category: 'Repetition',
    status: repeatedWords.length === 0 ? 'pass' : 'improve',
    finding:
      repeatedWords.length === 0
        ? 'No excessively repeated words detected.'
        : `Frequently repeated terms: ${repeatedWords.join(', ')}.`,
    suggestion:
      repeatedWords.length === 0
        ? 'Vocabulary variety looks balanced.'
        : 'Vary phrasing where the same word appears repeatedly.',
  });

  // 6. Grammar & spelling heuristic checks
  const commonTypos: Record<string, string> = {
    teh: 'the',
    recieve: 'receive',
    experiance: 'experience',
    managment: 'management',
    succesful: 'successful',
    seperate: 'separate',
    occured: 'occurred',
    acheive: 'achieve',
    langauge: 'language',
  };
  const foundTypos = Object.keys(commonTypos).filter((t) =>
    new RegExp(`\\b${t}\\b`, 'i').test(text)
  );
  const hasLowercaseI = /\bi\b/.test(text);
  const hasDoubleSpaces = / {2,}/.test(text);

  const grammarIssues: string[] = [];
  if (foundTypos.length > 0) {
    grammarIssues.push(
      `Possible spelling issues: ${foundTypos.map((t) => `"${t}" -> "${commonTypos[t]}"`).join(', ')}`
    );
  }
  if (hasLowercaseI) grammarIssues.push('Standalone lowercase "i" detected');
  if (hasDoubleSpaces) grammarIssues.push('Extra consecutive spaces detected');

  checks.push({
    category: 'Grammar & Spelling',
    status: grammarIssues.length === 0 ? 'pass' : 'improve',
    finding:
      grammarIssues.length === 0
        ? 'No common spelling or spacing issues detected.'
        : grammarIssues.join('; ') + '.',
    suggestion:
      grammarIssues.length === 0
        ? 'Proofread once more for role-specific terminology and proper nouns.'
        : 'Fix the flagged spelling or spacing issues before exporting.',
  });

  // 7. Formatting & phrasing check
  const passivePhrases = ['responsible for', 'worked on', 'helped with', 'duties included'];
  const foundPassive = passivePhrases.filter((p) => lower.includes(p));
  checks.push({
    category: 'Formatting',
    status: foundPassive.length === 0 ? 'pass' : 'improve',
    finding:
      foundPassive.length === 0
        ? 'Direct, active phrasing detected.'
        : `Vague/passive phrasing found: ${foundPassive.join(', ')}.`,
    suggestion:
      foundPassive.length === 0
        ? 'Keep bullet points concise (1–2 lines) with consistent punctuation.'
        : 'Replace "responsible for" or "worked on" with specific action + outcome.',
  });

  return {
    analysisType: 'deterministic-heuristic',
    wordCount,
    checks,
    repeatedWords,
  };
}

export interface JobMatchResult {
  matchedSkills: string[];
  unmentionedJdKeywords: string[];
  relevantProjects: string[];
  guidanceNote: string;
}

const TECH_AND_ROLE_KEYWORDS = [
  'typescript', 'javascript', 'react', 'node.js', 'python', 'java', 'sql', 'postgresql',
  'sqlite', 'mongodb', 'docker', 'git', 'aws', 'cloudflare', 'tailwind', 'figma', 'excel',
  'tableau', 'power bi', 'html', 'css', 'rest', 'api', 'testing', 'vitest', 'playwright',
  'accessibility', 'agile', 'seo', 'analytics', 'accounting', 'research', 'leadership',
  'communication', 'project management', 'machine learning', 'data analysis', 'ci/cd',
];

export function compareResumeWithJobDescription(
  profile: UserProfileData,
  jobDescription: string
): JobMatchResult {
  const resumeText = profileToPlainText(profile).toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  const jdKeywords = TECH_AND_ROLE_KEYWORDS.filter((kw) => jdLower.includes(kw));
  const matchedSkills: string[] = [];
  const unmentionedJdKeywords: string[] = [];

  for (const kw of jdKeywords) {
    if (resumeText.includes(kw)) {
      matchedSkills.push(kw);
    } else {
      unmentionedJdKeywords.push(kw);
    }
  }

  const relevantProjects = profile.projects
    .filter((p) => {
      const projText = `${p.title} ${p.description} ${p.technologies.join(' ')}`.toLowerCase();
      return jdKeywords.some((kw) => projText.includes(kw));
    })
    .map((p) => p.title);

  return {
    matchedSkills,
    unmentionedJdKeywords,
    relevantProjects,
    guidanceNote:
      'Important: Only add unmentioned keywords if you genuinely have experience with them. If a listed requirement is an actual missing skill, treat it as a learning goal rather than adding it to your resume.',
  };
}

export interface InterviewQuestion {
  id: string;
  type: 'Role-Specific' | 'Technical' | 'HR / Behavioral';
  question: string;
  structureHint: string;
}

export function getInterviewQuestions(
  industry: IndustryCategory,
  stage: UserProfileData['careerStage']
): InterviewQuestion[] {
  const baseHr: InterviewQuestion[] = [
    {
      id: 'hr-1',
      type: 'HR / Behavioral',
      question: 'Tell me about yourself and what draws you to this role.',
      structureHint: 'Present (current study/role) → Past (relevant project/experience) → Future (why this role).',
    },
    {
      id: 'hr-2',
      type: 'HR / Behavioral',
      question: 'Describe a challenge you faced in a team or project and how you resolved it.',
      structureHint: 'Use STAR: Situation, Task, Action you personally took, and measurable or concrete Result.',
    },
  ];

  const techByIndustry: Record<IndustryCategory, InterviewQuestion[]> = {
    software_it: [
      {
        id: 'sw-1',
        type: 'Technical',
        question: 'Walk through the architecture of a project you built and one trade-off you made.',
        structureHint: 'Problem → Stack choice → Data flow → Trade-off & what you would improve next.',
      },
      {
        id: 'sw-2',
        type: 'Role-Specific',
        question: 'How do you debug an issue when a frontend form fails to save to the backend?',
        structureHint: 'Network tab / HTTP status → Request payload validation → Server logs → Database constraint.',
      },
    ],
    design_creative: [
      {
        id: 'des-1',
        type: 'Role-Specific',
        question: 'How do you balance visual aesthetics with accessibility and usability?',
        structureHint: 'Contrast, readable typography, keyboard navigation, and user feedback iteration.',
      },
    ],
    marketing_sales: [
      {
        id: 'mkt-1',
        type: 'Role-Specific',
        question: 'How do you evaluate whether a campaign or content piece succeeded?',
        structureHint: 'Define goal → Audience → Conversion/engagement metric → Key takeaway.',
      },
    ],
    engineering: [
      {
        id: 'eng-1',
        type: 'Technical',
        question: 'Explain a technical constraint or failure mode you encountered in a design or lab project.',
        structureHint: 'Specification → Constraint/failure → Analysis method → Revised design.',
      },
    ],
    business_management: [
      {
        id: 'biz-1',
        type: 'Role-Specific',
        question: 'How do you prioritize competing stakeholder requests with limited time or budget?',
        structureHint: 'Impact vs. effort criteria → Stakeholder alignment → Measurable outcome.',
      },
    ],
    finance_accounting: [
      {
        id: 'fin-1',
        type: 'Technical',
        question: 'How do you verify data accuracy when preparing a financial report or reconciliation?',
        structureHint: 'Cross-checks → Variance analysis → Documentation & audit trail.',
      },
    ],
    healthcare: [
      {
        id: 'hlth-1',
        type: 'Role-Specific',
        question: 'How do you maintain accuracy and confidentiality under time-sensitive clinical or lab workflows?',
        structureHint: 'Standard protocols → Verification steps → Patient/data privacy.',
      },
    ],
    education: [
      {
        id: 'edu-1',
        type: 'Role-Specific',
        question: 'How do you adapt an explanation when learners struggle with a foundational concept?',
        structureHint: 'Diagnostic question → Concrete analogy → Formative check.',
      },
    ],
    research_academia: [
      {
        id: 'res-1',
        type: 'Technical',
        question: 'Summarize your research question, methodology, and one limitation of your findings.',
        structureHint: 'Hypothesis → Method/dataset → Key finding → Honest limitation & next step.',
      },
    ],
    other: [],
  };

  const specific = techByIndustry[industry];
  const fallbackSpecific: InterviewQuestion[] =
    specific.length > 0
      ? specific
      : [
          {
            id: 'gen-1',
            type: 'Role-Specific',
            question:
              stage === 'experienced'
                ? 'Describe a high-impact initiative you led and how you measured success.'
                : 'Walk through an academic or personal project that best demonstrates your skills.',
            structureHint: 'Objective → Your specific contribution → Tools/methods → Verified outcome.',
          },
        ];

  return [...fallbackSpecific, ...baseHr];
}

export function evaluatePracticeAnswer(answer: string): {
  wordCount: number;
  feedback: string[];
} {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const feedback: string[] = [];

  if (words.length < 30) {
    feedback.push('Your answer is quite short. Aim for 60–150 words with a concrete example.');
  } else if (words.length > 250) {
    feedback.push('Your answer is detailed; try tightening it to stay focused under 2 minutes.');
  } else {
    feedback.push('Good answer length for a clear, concise response.');
  }

  if (!/(because|result|outcome|learned|built|improved|achieved|led)/i.test(answer)) {
    feedback.push('Include your specific action and the resulting outcome or lesson learned.');
  } else {
    feedback.push('Includes action/outcome framing.');
  }

  return { wordCount: words.length, feedback };
}
