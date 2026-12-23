import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Plus, Save, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ImageUploader } from '@/components/ui/ImageUploader';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { createEmptyProfile, INDUSTRY_CATEGORIES } from '@/data/templates';
import type {
  AchievementItem,
  CareerStage,
  CertificationItem,
  CreationGoal,
  CustomSectionItem,
  EducationItem,
  ExperienceItem,
  IndustryCategory,
  ProjectItem,
  SkillsGroup,
  UserProfileData,
} from '@shared/types';

const STEPS = [
  'Goal & Industry',
  'Personal Info',
  'Summary',
  'Education',
  'Skills',
  'Projects',
  'Experience & More',
  'Review & Create',
];

function TagInput({
  label,
  values,
  placeholder,
  onChange,
}: {
  label: string;
  values: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const addTag = () => {
    const items = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    const merged = Array.from(new Set([...values, ...items]));
    onChange(merged);
    setDraft('');
  };

  return (
    <div>
      <label className="block text-xs font-medium">{label}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="avelora-input"
        />
        <button type="button" onClick={addTag} className="avelora-btn-secondary shrink-0 px-3 text-xs">
          Add
        </button>
      </div>
      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-lavender-100 px-2.5 py-1 text-xs font-medium text-navy-900 dark:bg-lavender-600/20 dark:text-ivory-50"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => onChange(values.filter((v) => v !== tag))}
                className="text-charcoal-500 hover:text-red-600"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export const QuestionnairePage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const goalParam = searchParams.get('goal') as CreationGoal | null;

  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<UserProfileData>(() =>
    createEmptyProfile(user?.fullName ?? '', user?.email ?? '')
  );
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [creatingOutput, setCreatingOutput] = useState(false);

  const hydratedRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.profile.get();
        const loaded = res.profile;
        if (goalParam && ['resume', 'portfolio', 'both'].includes(goalParam)) {
          loaded.creationGoal = goalParam;
        }
        setProfile(loaded);
      } catch {
        // Keep empty profile if load fails
      } finally {
        hydratedRef.current = true;
        setLoading(false);
      }
    })();
  }, [goalParam]);

  // Debounced autosave
  useEffect(() => {
    if (!hydratedRef.current) return;
    setSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await api.profile.save(profile);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [profile]);

  const industryMeta =
    INDUSTRY_CATEGORIES.find((c) => c.id === profile.industry) ?? INDUSTRY_CATEGORIES[0];

  const validateCurrentStep = (): boolean => {
    setValidationError(null);
    if (step === 1) {
      if (!profile.personal.fullName.trim()) {
        setValidationError('Please enter your full name.');
        return false;
      }
      if (!profile.personal.email.trim()) {
        setValidationError('Please enter your professional email address.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSaveAndExit = async () => {
    setSaveStatus('saving');
    try {
      await api.profile.save(profile);
      setSaveStatus('saved');
      navigate('/dashboard');
    } catch {
      setSaveStatus('error');
    }
  };

  const handleGenerate = async (target: CreationGoal) => {
    setCreatingOutput(true);
    try {
      await api.profile.save(profile);
      const recommendedTemplate = industryMeta.recommendedTemplates[0] ?? 'ats-classic';
      if (target === 'resume') {
        const res = await api.resumes.create({
          title: `${profile.personal.fullName || 'My'} Resume`,
          templateId: recommendedTemplate,
          content: profile,
        });
        navigate(`/resume-builder?id=${res.resume.id}`);
      } else if (target === 'portfolio') {
        const res = await api.portfolios.create({
          title: `${profile.personal.fullName || 'My'} Portfolio`,
          content: profile,
        });
        navigate(`/portfolio-builder?id=${res.portfolio.id}`);
      } else {
        const [rRes] = await Promise.all([
          api.resumes.create({
            title: `${profile.personal.fullName || 'My'} Resume`,
            templateId: recommendedTemplate,
            content: profile,
          }),
          api.portfolios.create({
            title: `${profile.personal.fullName || 'My'} Portfolio`,
            content: profile,
          }),
        ]);
        navigate(`/resume-builder?id=${rRes.resume.id}`);
      }
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Failed to create output.');
      setCreatingOutput(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
        <Navbar user={user} onLogout={logout} />
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-charcoal-500">
          Loading your profile questionnaire...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Header & Autosave indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Smart Profile Questionnaire</h1>
            <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-live="polite"
              className={`text-xs font-medium ${
                saveStatus === 'error'
                  ? 'text-red-600'
                  : saveStatus === 'saving'
                  ? 'text-charcoal-500'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && 'All changes saved'}
              {saveStatus === 'error' && 'Autosave failed'}
            </span>
            <button
              type="button"
              onClick={handleSaveAndExit}
              className="avelora-btn-secondary px-3.5 py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Save & Continue Later
            </button>
          </div>
        </div>

        {/* Stepper progress bar */}
        <div className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                idx === step
                  ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                  : idx < step
                  ? 'bg-lavender-100 text-navy-900 dark:bg-lavender-600/25 dark:text-ivory-50'
                  : 'bg-beige-100 text-charcoal-600 dark:bg-navy-800 dark:text-beige-300'
              }`}
            >
              <span className="block truncate">{label}</span>
            </button>
          ))}
        </div>

        {validationError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {validationError}
          </div>
        )}

        <div className="avelora-card mt-6 p-6 sm:p-8">
          {/* STEP 0: Goal & Industry */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold">What would you like to create?</h2>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  Your profile is collected once and reused for both resumes and portfolios.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      { id: 'resume', title: 'Resume', desc: 'A4 PDF & customizable layouts' },
                      { id: 'portfolio', title: 'Portfolio', desc: 'Personal website with public URL' },
                      { id: 'both', title: 'Both', desc: 'Unified resume + portfolio' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProfile({ ...profile, creationGoal: opt.id })}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        profile.creationGoal === opt.id
                          ? 'border-lavender-500 bg-lavender-100/50 dark:bg-lavender-600/20'
                          : 'border-beige-200 hover:bg-ivory-100 dark:border-navy-700 dark:hover:bg-navy-800'
                      }`}
                    >
                      <p className="font-display text-sm font-semibold">{opt.title}</p>
                      <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-300">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="q-stage" className="block font-display text-sm font-semibold">
                  Current Career Stage
                </label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'student', label: 'Student' },
                      { id: 'fresher', label: 'Fresher / Recent Graduate' },
                      { id: 'experienced', label: 'Experienced Professional' },
                    ] as { id: CareerStage; label: string }[]
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setProfile({ ...profile, careerStage: st.id })}
                      className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                        profile.careerStage === st.id
                          ? 'border-navy-900 bg-navy-900 text-ivory-50 dark:border-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                          : 'border-beige-300 dark:border-navy-700'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="q-industry" className="block font-display text-sm font-semibold">
                  Industry / Professional Category
                </label>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  We adapt recommended sections, examples, and templates to your field.
                </p>
                <select
                  id="q-industry"
                  value={profile.industry}
                  onChange={(e) =>
                    setProfile({ ...profile, industry: e.target.value as IndustryCategory })
                  }
                  className="avelora-input mt-2"
                >
                  {INDUSTRY_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} — e.g. {cat.exampleRole}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-lavender-600 dark:text-lavender-400">
                  Recommended emphasis: {industryMeta.highlightedSections.join(' • ')}
                </p>
              </div>
            </div>
          )}

          {/* STEP 1: Personal Info */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Personal Information</h2>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  Only professional contact details are collected—never home addresses or IDs.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium">Full Name *</label>
                  <input
                    type="text"
                    value={profile.personal.fullName}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, fullName: e.target.value },
                      })
                    }
                    placeholder="e.g., Ananya Rao"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Professional Title</label>
                  <input
                    type="text"
                    value={profile.personal.professionalTitle}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, professionalTitle: e.target.value },
                      })
                    }
                    placeholder={`e.g., ${industryMeta.exampleRole.split(',')[0]}`}
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Email *</label>
                  <input
                    type="email"
                    value={profile.personal.email}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, email: e.target.value },
                      })
                    }
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Phone (Optional)</label>
                  <input
                    type="tel"
                    value={profile.personal.phone ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, phone: e.target.value },
                      })
                    }
                    placeholder="+91 98765 43210"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">City & Country (Optional)</label>
                  <input
                    type="text"
                    value={profile.personal.location ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, location: e.target.value },
                      })
                    }
                    placeholder="Hyderabad, India"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">LinkedIn URL</label>
                  <input
                    type="url"
                    value={profile.personal.linkedin ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, linkedin: e.target.value },
                      })
                    }
                    placeholder="https://linkedin.com/in/username"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">GitHub URL</label>
                  <input
                    type="url"
                    value={profile.personal.github ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, github: e.target.value },
                      })
                    }
                    placeholder="https://github.com/username"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Personal Website</label>
                  <input
                    type="url"
                    value={profile.personal.website ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personal: { ...profile.personal, website: e.target.value },
                      })
                    }
                    placeholder="https://yoursite.com"
                    className="avelora-input mt-1"
                  />
                </div>
              </div>

              <ImageUploader
                label="Profile Photo (Optional)"
                helperText="Uploaded photos remain 100% original and are displayed proportionally."
                value={profile.personal.photoDataUrl}
                onChange={(dataUrl, assetId) =>
                  setProfile({
                    ...profile,
                    personal: {
                      ...profile.personal,
                      photoDataUrl: dataUrl,
                      photoAssetId: assetId,
                    },
                  })
                }
              />
            </div>
          )}

          {/* STEP 2: Professional Summary */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Professional Summary</h2>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  Write your own summary or fill the prompts below to clarify your career focus.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium">Target Job Role</label>
                  <input
                    type="text"
                    value={profile.summary.targetRole}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        summary: { ...profile.summary, targetRole: e.target.value },
                      })
                    }
                    placeholder="e.g., Junior Frontend Developer"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Strongest Skills</label>
                  <input
                    type="text"
                    value={profile.summary.strongestSkills}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        summary: { ...profile.summary, strongestSkills: e.target.value },
                      })
                    }
                    placeholder="e.g., React, TypeScript, UI Accessibility"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Career Interests</label>
                  <input
                    type="text"
                    value={profile.summary.careerInterests}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        summary: { ...profile.summary, careerInterests: e.target.value },
                      })
                    }
                    placeholder="e.g., Developer Tools, EdTech, SaaS"
                    className="avelora-input mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Key Strengths</label>
                  <input
                    type="text"
                    value={profile.summary.strengths}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        summary: { ...profile.summary, strengths: e.target.value },
                      })
                    }
                    placeholder="e.g., Problem solving, clear documentation"
                    className="avelora-input mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium">Professional Summary Statement</label>
                <textarea
                  rows={4}
                  value={profile.summary.statement}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      summary: { ...profile.summary, statement: e.target.value },
                    })
                  }
                  placeholder="2–4 concise sentences summarizing your background, core skills, and what you aim to contribute."
                  className="avelora-input mt-1"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Education */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold">Education</h2>
                  <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                    Add your degrees, diplomas, or ongoing studies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setProfile({
                      ...profile,
                      education: [
                        ...profile.education,
                        {
                          id: crypto.randomUUID(),
                          institution: '',
                          degree: '',
                          specialization: '',
                          startYear: '',
                          graduationYear: '',
                        },
                      ],
                    })
                  }
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Education
                </button>
              </div>

              {profile.education.length === 0 ? (
                <p className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
                  No education entries yet. Click "Add Education" to include your academic background.
                </p>
              ) : (
                <div className="space-y-4">
                  {profile.education.map((edu, idx) => {
                    const updateEdu = (patch: Partial<EducationItem>) => {
                      const next = [...profile.education];
                      next[idx] = { ...edu, ...patch };
                      setProfile({ ...profile, education: next });
                    };
                    return (
                      <div key={edu.id} className="rounded-xl border border-beige-200 p-4 dark:border-navy-700">
                        <div className="flex justify-between">
                          <span className="text-xs font-semibold">Entry #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                education: profile.education.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Institution (e.g., JNTU Hyderabad)"
                            value={edu.institution}
                            onChange={(e) => updateEdu({ institution: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Degree (e.g., B.Tech)"
                            value={edu.degree}
                            onChange={(e) => updateEdu({ degree: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Course / Specialization"
                            value={edu.specialization}
                            onChange={(e) => updateEdu({ specialization: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="CGPA or Percentage (Optional)"
                            value={edu.grade ?? ''}
                            onChange={(e) => updateEdu({ grade: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Start Year (e.g., 2021)"
                            value={edu.startYear}
                            onChange={(e) => updateEdu({ startYear: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Graduation Year (e.g., 2025)"
                            value={edu.graduationYear}
                            onChange={(e) => updateEdu({ graduationYear: e.target.value })}
                            className="avelora-input"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Relevant coursework (Optional)"
                          value={edu.coursework ?? ''}
                          onChange={(e) => updateEdu({ coursework: e.target.value })}
                          className="avelora-input mt-3"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Skills */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Skills & Languages</h2>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  Add comma-separated skills or press Enter. Leave irrelevant categories blank—empty
                  groups are automatically hidden.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['programmingLanguages', 'Programming Languages', 'e.g., TypeScript, Python, Java'],
                    ['frameworks', 'Frameworks & Libraries', 'e.g., React, Node.js, Tailwind CSS'],
                    ['databases', 'Databases', 'e.g., PostgreSQL, SQLite, MongoDB'],
                    ['developerTools', 'Developer Tools', 'e.g., Git, Docker, Vite'],
                    ['softwareApplications', 'Software Applications', 'e.g., Figma, Excel, AutoCAD'],
                    ['technicalSkills', 'Technical / Domain Skills', 'e.g., Financial Modeling, SEO'],
                    ['softSkills', 'Soft Skills', 'e.g., Technical Writing, Team Collaboration'],
                    ['languages', 'Spoken Languages', 'e.g., English, Telugu, Hindi'],
                  ] as [keyof SkillsGroup, string, string][]
                ).map(([key, label, placeholder]) => (
                  <TagInput
                    key={key}
                    label={label}
                    values={profile.skills[key]}
                    placeholder={placeholder}
                    onChange={(next) =>
                      setProfile({
                        ...profile,
                        skills: { ...profile.skills, [key]: next },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: Projects */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold">Projects</h2>
                  <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                    Showcase academic, personal, design, or professional projects with real outcomes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setProfile({
                      ...profile,
                      projects: [
                        ...profile.projects,
                        {
                          id: crypto.randomUUID(),
                          title: '',
                          description: '',
                          technologies: [],
                        },
                      ],
                    })
                  }
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </button>
              </div>

              {profile.projects.length === 0 ? (
                <p className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
                  No projects added yet. Freshers and students benefit greatly from 2–3 well-described
                  projects.
                </p>
              ) : (
                <div className="space-y-5">
                  {profile.projects.map((proj, idx) => {
                    const updateProj = (patch: Partial<ProjectItem>) => {
                      const next = [...profile.projects];
                      next[idx] = { ...proj, ...patch };
                      setProfile({ ...profile, projects: next });
                    };
                    return (
                      <div key={proj.id} className="rounded-xl border border-beige-200 p-4 dark:border-navy-700">
                        <div className="flex justify-between">
                          <span className="text-xs font-semibold">Project #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                projects: profile.projects.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-3 space-y-3">
                          <input
                            type="text"
                            placeholder="Project Title"
                            value={proj.title}
                            onChange={(e) => updateProj({ title: e.target.value })}
                            className="avelora-input"
                          />
                          <textarea
                            rows={2}
                            placeholder="Description & Problem Solved"
                            value={proj.description}
                            onChange={(e) => updateProj({ description: e.target.value })}
                            className="avelora-input"
                          />
                          <TagInput
                            label="Technologies / Tools Used"
                            values={proj.technologies}
                            placeholder="e.g., React, Python, Figma"
                            onChange={(technologies) => updateProj({ technologies })}
                          />
                          <div className="grid gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Your Contribution (Optional)"
                              value={proj.contribution ?? ''}
                              onChange={(e) => updateProj({ contribution: e.target.value })}
                              className="avelora-input"
                            />
                            <input
                              type="text"
                              placeholder="Verified Results, if any (Optional)"
                              value={proj.verifiedResults ?? ''}
                              onChange={(e) => updateProj({ verifiedResults: e.target.value })}
                              className="avelora-input"
                            />
                            <input
                              type="url"
                              placeholder="GitHub URL (Optional)"
                              value={proj.githubUrl ?? ''}
                              onChange={(e) => updateProj({ githubUrl: e.target.value })}
                              className="avelora-input"
                            />
                            <input
                              type="url"
                              placeholder="Live Project URL (Optional)"
                              value={proj.liveUrl ?? ''}
                              onChange={(e) => updateProj({ liveUrl: e.target.value })}
                              className="avelora-input"
                            />
                          </div>
                          <ImageUploader
                            label="Project Screenshot (Optional)"
                            value={proj.imageDataUrl}
                            onChange={(dataUrl, assetId) =>
                              updateProj({ imageDataUrl: dataUrl, imageAssetId: assetId })
                            }
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 6: Experience, Certifications, Achievements, Custom */}
          {step === 6 && (
            <div className="space-y-6">
              {/* Experience / Internships */}
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold">
                      Experience, Internships & Leadership
                    </h2>
                    <p className="mt-0.5 text-xs text-charcoal-600 dark:text-beige-200/80">
                      Optional for students and freshers—empty sections are hidden automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        experience: [
                          ...profile.experience,
                          {
                            id: crypto.randomUUID(),
                            role: '',
                            organization: '',
                            startDate: '',
                            endDate: '',
                            highlights: [],
                            type: 'experience',
                          },
                        ],
                      })
                    }
                    className="avelora-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Entry
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {profile.experience.map((exp, idx) => {
                    const updateExp = (patch: Partial<ExperienceItem>) => {
                      const next = [...profile.experience];
                      next[idx] = { ...exp, ...patch };
                      setProfile({ ...profile, experience: next });
                    };
                    return (
                      <div key={exp.id} className="rounded-xl border border-beige-200 p-4 dark:border-navy-700">
                        <div className="flex items-center justify-between">
                          <select
                            value={exp.type}
                            onChange={(e) =>
                              updateExp({ type: e.target.value as ExperienceItem['type'] })
                            }
                            className="avelora-input max-w-[180px] py-1 text-xs"
                          >
                            <option value="experience">Work Experience</option>
                            <option value="internship">Internship</option>
                            <option value="leadership">Leadership</option>
                            <option value="volunteering">Volunteering</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                experience: profile.experience.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Role / Position"
                            value={exp.role}
                            onChange={(e) => updateExp({ role: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Company / Organization"
                            value={exp.organization}
                            onChange={(e) => updateExp({ organization: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="Start Date (e.g., May 2024)"
                            value={exp.startDate}
                            onChange={(e) => updateExp({ startDate: e.target.value })}
                            className="avelora-input"
                          />
                          <input
                            type="text"
                            placeholder="End Date (e.g., Present)"
                            value={exp.endDate}
                            onChange={(e) => updateExp({ endDate: e.target.value })}
                            className="avelora-input"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Key responsibilities or outcomes (one per line)"
                          value={exp.highlights.join('\n')}
                          onChange={(e) =>
                            updateExp({
                              highlights: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                            })
                          }
                          className="avelora-input mt-3"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Certifications */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">Certifications</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        certifications: [
                          ...profile.certifications,
                          { id: crypto.randomUUID(), name: '', issuer: '' },
                        ],
                      })
                    }
                    className="avelora-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Certification
                  </button>
                </div>
                <div className="mt-2 space-y-2.5">
                  {profile.certifications.map((cert, idx) => {
                    const updateCert = (patch: Partial<CertificationItem>) => {
                      const next = [...profile.certifications];
                      next[idx] = { ...cert, ...patch };
                      setProfile({ ...profile, certifications: next });
                    };
                    return (
                      <div key={cert.id} className="grid gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          placeholder="Certificate Name"
                          value={cert.name}
                          onChange={(e) => updateCert({ name: e.target.value })}
                          className="avelora-input sm:col-span-2"
                        />
                        <input
                          type="text"
                          placeholder="Issuer"
                          value={cert.issuer}
                          onChange={(e) => updateCert({ issuer: e.target.value })}
                          className="avelora-input"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              certifications: profile.certifications.filter((_, i) => i !== idx),
                            })
                          }
                          className="avelora-btn-secondary text-xs text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Achievements & Publications */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">
                    Achievements, Publications & Workshops
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        achievements: [
                          ...profile.achievements,
                          { id: crypto.randomUUID(), title: '', category: 'achievement' },
                        ],
                      })
                    }
                    className="avelora-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Item
                  </button>
                </div>
                <div className="mt-2 space-y-2.5">
                  {profile.achievements.map((ach, idx) => {
                    const updateAch = (patch: Partial<AchievementItem>) => {
                      const next = [...profile.achievements];
                      next[idx] = { ...ach, ...patch };
                      setProfile({ ...profile, achievements: next });
                    };
                    return (
                      <div key={ach.id} className="grid gap-2 sm:grid-cols-4">
                        <select
                          value={ach.category}
                          onChange={(e) =>
                            updateAch({ category: e.target.value as AchievementItem['category'] })
                          }
                          className="avelora-input"
                        >
                          <option value="achievement">Achievement</option>
                          <option value="publication">Publication</option>
                          <option value="research">Research</option>
                          <option value="workshop">Workshop</option>
                          <option value="extracurricular">Extracurricular</option>
                          <option value="membership">Membership</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Title or Description"
                          value={ach.title}
                          onChange={(e) => updateAch({ title: e.target.value })}
                          className="avelora-input sm:col-span-2"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              achievements: profile.achievements.filter((_, i) => i !== idx),
                            })
                          }
                          className="avelora-btn-secondary text-xs text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Sections */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">Custom Sections</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        customSections: [
                          ...profile.customSections,
                          {
                            id: crypto.randomUUID(),
                            title: 'Patents / Talks',
                            entries: [{ id: crypto.randomUUID(), heading: '', description: '' }],
                          },
                        ],
                      })
                    }
                    className="avelora-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Custom Section
                  </button>
                </div>
                <div className="mt-2 space-y-3">
                  {profile.customSections.map((cs, idx) => {
                    const updateCs = (patch: Partial<CustomSectionItem>) => {
                      const next = [...profile.customSections];
                      next[idx] = { ...cs, ...patch };
                      setProfile({ ...profile, customSections: next });
                    };
                    return (
                      <div key={cs.id} className="rounded-xl border border-beige-200 p-3 dark:border-navy-700">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Section Title"
                            value={cs.title}
                            onChange={(e) => updateCs({ title: e.target.value })}
                            className="avelora-input"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProfile({
                                ...profile,
                                customSections: profile.customSections.filter((_, i) => i !== idx),
                              })
                            }
                            className="avelora-btn-secondary text-xs text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                        {cs.entries[0] && (
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Entry Heading"
                              value={cs.entries[0].heading}
                              onChange={(e) =>
                                updateCs({
                                  entries: [{ ...cs.entries[0], heading: e.target.value }],
                                })
                              }
                              className="avelora-input"
                            />
                            <input
                              type="text"
                              placeholder="Details"
                              value={cs.entries[0].description}
                              onChange={(e) =>
                                updateCs({
                                  entries: [{ ...cs.entries[0], description: e.target.value }],
                                })
                              }
                              className="avelora-input"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: Review & Create */}
          {step === 7 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold">Profile Ready</h2>
                <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                  Review your details below and generate your resume, portfolio, or both.
                </p>
              </div>

              <div className="grid gap-3 rounded-xl border border-beige-200 bg-ivory-100/60 p-4 text-xs dark:border-navy-700 dark:bg-navy-800/60 sm:grid-cols-2">
                <div>
                  <span className="font-semibold">Name:</span>{' '}
                  {profile.personal.fullName || 'Not provided'}
                </div>
                <div>
                  <span className="font-semibold">Industry:</span> {industryMeta.label}
                </div>
                <div>
                  <span className="font-semibold">Education entries:</span>{' '}
                  {profile.education.length}
                </div>
                <div>
                  <span className="font-semibold">Projects:</span> {profile.projects.length}
                </div>
                <div>
                  <span className="font-semibold">Experience / Internships:</span>{' '}
                  {profile.experience.length}
                </div>
                <div>
                  <span className="font-semibold">Certifications:</span>{' '}
                  {profile.certifications.length}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={creatingOutput}
                  onClick={() => void handleGenerate('resume')}
                  className="avelora-btn-primary"
                >
                  <Check className="h-4 w-4" />
                  Create Resume Now
                </button>
                <button
                  type="button"
                  disabled={creatingOutput}
                  onClick={() => void handleGenerate('portfolio')}
                  className="avelora-btn-secondary"
                >
                  Create Portfolio Now
                </button>
                <button
                  type="button"
                  disabled={creatingOutput}
                  onClick={() => void handleGenerate('both')}
                  className="avelora-btn-secondary"
                >
                  Create Both
                </button>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-beige-200 pt-5 dark:border-navy-800">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="avelora-btn-secondary px-4 py-2 text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            <div className="flex gap-2">
              {step > 1 && step < STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  className="avelora-btn-secondary px-4 py-2 text-xs"
                >
                  Skip Optional Section
                </button>
              )}
              {step < STEPS.length - 1 && (
                <button type="button" onClick={handleNext} className="avelora-btn-primary px-5 py-2 text-xs">
                  Continue
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
