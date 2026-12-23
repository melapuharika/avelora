import type {
  FontFamilyOption,
  IndustryCategory,
  PortfolioCustomization,
  ResumeCustomization,
  UserProfileData,
} from '@shared/types';

export {
  RESUME_TEMPLATES,
  RESUME_CATEGORIES,
  getResumeTemplateMeta,
  type ResumeCategory,
  type ResumeTemplateMeta,
} from './resumeTemplates';

export {
  PORTFOLIO_TEMPLATES,
  PORTFOLIO_CATEGORIES,
  getPortfolioTemplateMeta,
  type PortfolioCategory,
  type PortfolioTemplateMeta,
} from './portfolioTemplates';

export const FONT_OPTIONS: FontFamilyOption[] = [
  'Inter',
  'Plus Jakarta Sans',
  'Roboto',
  'Lato',
  'Open Sans',
  'Poppins',
  'Montserrat',
  'Nunito',
  'Merriweather',
  'Georgia',
  'DM Sans',
  'Manrope',
];

export const COLOR_THEMES = [
  { name: 'Deep Navy', value: '#152238' },
  { name: 'Muted Lavender', value: '#7D68AE' },
  { name: 'Subtle Charcoal', value: '#2D3139' },
  { name: 'Warm Bronze', value: '#6B5B45' },
  { name: 'Slate Blue', value: '#0F4C81' },
  { name: 'Forest', value: '#1F4E3D' },
  { name: 'Burgundy', value: '#6B2737' },
];

export const INDUSTRY_CATEGORIES: {
  id: IndustryCategory;
  label: string;
  exampleRole: string;
  recommendedTemplates: string[];
  highlightedSections: string[];
}[] = [
  {
    id: 'software_it',
    label: 'Software & IT',
    exampleRole: 'Full-Stack Developer, Cloud Engineer, QA Analyst',
    recommendedTemplates: ['technology-professional', 'ats-classic', 'modern-minimal'],
    highlightedSections: ['Programming Languages', 'Frameworks', 'Technical Projects', 'GitHub'],
  },
  {
    id: 'engineering',
    label: 'Engineering',
    exampleRole: 'Mechanical, Civil, Electrical or Embedded Engineer',
    recommendedTemplates: ['eng-precision-ats', 'corporate-professional', 'navy-professional'],
    highlightedSections: ['Technical Skills', 'Engineering Projects', 'Certifications'],
  },
  {
    id: 'business_management',
    label: 'Business & Management',
    exampleRole: 'Product Manager, Business Analyst, Operations Lead',
    recommendedTemplates: ['executive', 'corporate-professional', 'navy-professional'],
    highlightedSections: ['Experience', 'Leadership', 'Verified Outcomes'],
  },
  {
    id: 'marketing_sales',
    label: 'Marketing & Sales',
    exampleRole: 'Growth Marketer, Content Strategist, Account Executive',
    recommendedTemplates: ['modern-minimal', 'creative-portfolio', 'corporate-professional'],
    highlightedSections: ['Campaigns & Projects', 'Tools', 'Verified Results'],
  },
  {
    id: 'design_creative',
    label: 'Design & Creative',
    exampleRole: 'Product Designer, UI/UX Designer, Brand Illustrator',
    recommendedTemplates: ['creative-portfolio', 'soft-beige', 'modern-minimal'],
    highlightedSections: ['Design Tools', 'Creative Projects', 'Portfolio Links'],
  },
  {
    id: 'finance_accounting',
    label: 'Finance & Accounting',
    exampleRole: 'Financial Analyst, Chartered Accountant, Risk Associate',
    recommendedTemplates: ['fin-wallstreet-classic', 'elegant-bw', 'ats-classic'],
    highlightedSections: ['Certifications', 'Analytical Tools', 'Experience'],
  },
  {
    id: 'healthcare',
    label: 'Healthcare',
    exampleRole: 'Clinical Researcher, Pharmacist, Healthcare Administrator',
    recommendedTemplates: ['ats-classic', 'corporate-professional', 'academic'],
    highlightedSections: ['Certifications', 'Clinical Experience', 'Research'],
  },
  {
    id: 'education',
    label: 'Education',
    exampleRole: 'Lecturer, Curriculum Designer, Academic Coordinator',
    recommendedTemplates: ['academic', 'soft-beige', 'modern-minimal'],
    highlightedSections: ['Education', 'Teaching Experience', 'Workshops'],
  },
  {
    id: 'research_academia',
    label: 'Research & Academia',
    exampleRole: 'Research Fellow, PhD Candidate, Data Scientist',
    recommendedTemplates: ['academic', 'aca-fellow-classic', 'ats-classic'],
    highlightedSections: ['Publications', 'Research', 'Education', 'Achievements'],
  },
  {
    id: 'other',
    label: 'Other Professions',
    exampleRole: 'Legal, Hospitality, Public Policy, Freelance Consulting',
    recommendedTemplates: ['modern-minimal', 'ats-classic', 'corporate-professional'],
    highlightedSections: ['Summary', 'Experience', 'Skills', 'Custom Sections'],
  },
];

export const DEFAULT_RESUME_CUSTOMIZATION: ResumeCustomization = {
  templateId: 'ats-classic',
  colorTheme: '#152238',
  nameFont: 'Plus Jakarta Sans',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  fontSize: 'standard',
  fontWeight: 'normal',
  lineSpacing: 'normal',
  sectionSpacing: 'normal',
  layout: 'one-column',
  margins: 'standard',
  showPhoto: false,
  sectionOrder: [
    'summary',
    'experience',
    'projects',
    'education',
    'skills',
    'certifications',
    'achievements',
    'interests',
    'customSections',
  ],
  hiddenSections: [],
};

export const DEFAULT_PORTFOLIO_CUSTOMIZATION: PortfolioCustomization = {
  templateId: 'minimal-professional',
  fontFamily: 'Inter',
  accentColor: '#152238',
  heroStyle: 'centered',
  backgroundStyle: 'ivory',
  projectCardStyle: 'elevated',
  contactStyle: 'card',
  showPhoto: true,
  sectionOrder: [
    'hero',
    'about',
    'skills',
    'projects',
    'experience',
    'education',
    'certifications',
    'achievements',
    'contact',
  ],
  hiddenSections: [],
};

export function createEmptyProfile(fullName = '', email = ''): UserProfileData {
  return {
    creationGoal: 'both',
    industry: 'software_it',
    careerStage: 'fresher',
    personal: {
      fullName,
      professionalTitle: '',
      email,
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      website: '',
    },
    summary: {
      targetRole: '',
      careerInterests: '',
      strongestSkills: '',
      careerGoals: '',
      strengths: '',
      statement: '',
    },
    education: [],
    skills: {
      programmingLanguages: [],
      frameworks: [],
      databases: [],
      developerTools: [],
      softwareApplications: [],
      technicalSkills: [],
      softSkills: [],
      languages: [],
    },
    projects: [],
    experience: [],
    certifications: [],
    achievements: [],
    interests: [],
    customSections: [],
  };
}
