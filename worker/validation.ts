import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be under 128 characters'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254),
  password: z.string().min(1, 'Password is required').max(128),
});

export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark']).optional(),
  language: z.enum(['en', 'te']).optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
});

export const profileDataSchema = z.object({
  creationGoal: z.enum(['resume', 'portfolio', 'both']),
  industry: z.enum([
    'software_it',
    'engineering',
    'business_management',
    'marketing_sales',
    'design_creative',
    'finance_accounting',
    'healthcare',
    'education',
    'research_academia',
    'other',
  ]),
  careerStage: z.enum(['student', 'fresher', 'experienced']),
  personal: z.object({
    fullName: z.string().max(120),
    professionalTitle: z.string().max(140),
    email: z.string().max(254),
    phone: z.string().max(40).optional(),
    location: z.string().max(120).optional(),
    linkedin: z.string().max(300).optional(),
    github: z.string().max(300).optional(),
    website: z.string().max(300).optional(),
    photoAssetId: z.string().max(100).optional(),
    photoDataUrl: z.string().max(3_000_000).optional(),
  }),
  summary: z.object({
    targetRole: z.string().max(150),
    careerInterests: z.string().max(500),
    strongestSkills: z.string().max(500),
    careerGoals: z.string().max(600),
    strengths: z.string().max(500),
    statement: z.string().max(2000),
  }),
  education: z.array(z.any()).max(20),
  skills: z.object({
    programmingLanguages: z.array(z.string().max(60)).max(40),
    frameworks: z.array(z.string().max(60)).max(40),
    databases: z.array(z.string().max(60)).max(40),
    developerTools: z.array(z.string().max(60)).max(40),
    softwareApplications: z.array(z.string().max(60)).max(40),
    technicalSkills: z.array(z.string().max(60)).max(50),
    softSkills: z.array(z.string().max(60)).max(40),
    languages: z.array(z.string().max(60)).max(20),
  }),
  projects: z.array(z.any()).max(30),
  experience: z.array(z.any()).max(30),
  certifications: z.array(z.any()).max(30),
  achievements: z.array(z.any()).max(40),
  interests: z.array(z.string().max(80)).max(30),
  customSections: z.array(z.any()).max(15),
});

export const createResumeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  templateId: z.string().min(1).max(60).optional(),
  customization: z.record(z.any()).optional(),
  content: profileDataSchema.optional(),
});

export const updateResumeSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  templateId: z.string().min(1).max(60).optional(),
  customization: z.record(z.any()).optional(),
  content: profileDataSchema.optional(),
});

export const createPortfolioSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/, 'Slug must be 3-50 lowercase letters, numbers, or hyphens')
    .optional(),
  templateId: z.string().min(1).max(60).optional(),
  customization: z.record(z.any()).optional(),
  content: profileDataSchema.optional(),
});

export const updatePortfolioSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/, 'Slug must be 3-50 lowercase letters, numbers, or hyphens')
    .optional(),
  templateId: z.string().min(1).max(60).optional(),
  customization: z.record(z.any()).optional(),
  content: profileDataSchema.optional(),
  isPublished: z.boolean().optional(),
  explicitApproval: z.boolean().optional(),
});

export const uploadAssetSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  dataBase64: z.string().min(10).max(2_800_000), // ~2MB binary limit
});

export const aiAssistSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  language: z.enum(['en', 'te']).default('en'),
  contextPage: z.string().max(80).default('general'),
  section: z.string().max(80).optional(),
  profileSnippet: z.record(z.any()).optional(),
});
