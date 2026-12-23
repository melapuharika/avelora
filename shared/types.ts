export type CreationGoal = 'resume' | 'portfolio' | 'both';

export type CareerStage = 'student' | 'fresher' | 'experienced';

export type IndustryCategory =
  | 'software_it'
  | 'engineering'
  | 'business_management'
  | 'marketing_sales'
  | 'design_creative'
  | 'finance_accounting'
  | 'healthcare'
  | 'education'
  | 'research_academia'
  | 'other';

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  specialization: string;
  startYear: string;
  graduationYear: string;
  grade?: string;
  coursework?: string;
  achievements?: string;
}

export interface SkillsGroup {
  programmingLanguages: string[];
  frameworks: string[];
  databases: string[];
  developerTools: string[];
  softwareApplications: string[];
  technicalSkills: string[];
  softSkills: string[];
  languages: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  problemSolved?: string;
  technologies: string[];
  contribution?: string;
  features?: string[];
  verifiedResults?: string;
  githubUrl?: string;
  liveUrl?: string;
  imageAssetId?: string;
  imageDataUrl?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location?: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  highlights: string[];
  type: 'experience' | 'internship' | 'volunteering' | 'leadership';
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  issueDate?: string;
  credentialUrl?: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  category: 'achievement' | 'publication' | 'research' | 'workshop' | 'extracurricular' | 'membership';
  date?: string;
  description?: string;
}

export interface CustomSectionItem {
  id: string;
  title: string;
  entries: { id: string; heading: string; subheading?: string; date?: string; description: string }[];
}

export interface UserProfileData {
  creationGoal: CreationGoal;
  industry: IndustryCategory;
  careerStage: CareerStage;
  personal: {
    fullName: string;
    professionalTitle: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    website?: string;
    photoAssetId?: string;
    photoDataUrl?: string;
  };
  summary: {
    targetRole: string;
    careerInterests: string;
    strongestSkills: string;
    careerGoals: string;
    strengths: string;
    statement: string;
  };
  education: EducationItem[];
  skills: SkillsGroup;
  projects: ProjectItem[];
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
  interests: string[];
  customSections: CustomSectionItem[];
}

export type ResumeTemplateId = string;

export type FontFamilyOption =
  | 'Inter'
  | 'Roboto'
  | 'Lato'
  | 'Open Sans'
  | 'Poppins'
  | 'Montserrat'
  | 'Nunito'
  | 'Merriweather'
  | 'Georgia'
  | 'DM Sans'
  | 'Manrope'
  | 'Plus Jakarta Sans';

export type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'achievements'
  | 'interests'
  | 'customSections';

export interface ResumeCustomization {
  templateId: ResumeTemplateId;
  colorTheme: string;
  nameFont: FontFamilyOption;
  headingFont: FontFamilyOption;
  bodyFont: FontFamilyOption;
  fontSize: 'compact' | 'standard' | 'comfortable';
  fontWeight: 'normal' | 'medium';
  lineSpacing: 'tight' | 'normal' | 'relaxed';
  sectionSpacing: 'compact' | 'normal' | 'spacious';
  layout: 'one-column' | 'two-column';
  margins: 'narrow' | 'standard' | 'wide';
  showPhoto: boolean;
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
}

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  templateId: ResumeTemplateId;
  customization: ResumeCustomization;
  content: UserProfileData;
  createdAt: string;
  updatedAt: string;
}

export type PortfolioTemplateId = string;

export type PortfolioSectionKey =
  | 'hero'
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'contact';

export interface PortfolioCustomization {
  templateId: PortfolioTemplateId;
  fontFamily: FontFamilyOption;
  accentColor: string;
  heroStyle: 'centered' | 'split' | 'minimal';
  backgroundStyle: 'ivory' | 'white' | 'navy' | 'charcoal' | 'beige';
  projectCardStyle: 'elevated' | 'bordered' | 'compact';
  contactStyle: 'card' | 'inline' | 'minimal';
  showPhoto: boolean;
  sectionOrder: PortfolioSectionKey[];
  hiddenSections: PortfolioSectionKey[];
}

export interface PortfolioRecord {
  id: string;
  userId: string;
  title: string;
  slug: string;
  isPublished: boolean;
  publishedAt: string | null;
  templateId: PortfolioTemplateId;
  customization: PortfolioCustomization;
  content: UserProfileData;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  theme: 'light' | 'dark';
  language: 'en' | 'te';
  createdAt: string;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
}
