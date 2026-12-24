import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import { ImageUploader } from '@/components/ui/ImageUploader';
import { PORTFOLIO_SECTION_LABELS } from '@/components/portfolio/PortfolioRenderer';
import {
  COLOR_THEMES,
  FONT_OPTIONS,
  getPortfolioTemplateMeta,
  PORTFOLIO_TEMPLATES,
} from '@/data/templates';
import type {
  AchievementItem,
  CertificationItem,
  CustomSectionItem,
  EducationItem,
  ExperienceItem,
  FontFamilyOption,
  PortfolioCustomization,
  PortfolioSectionKey,
  ProjectItem,
  SkillsGroup,
  UserProfileData,
} from '@shared/types';

export type PortfolioEditorSection =
  | 'overview'
  | 'hero'
  | 'about'
  | 'skills'
  | 'experience'
  | 'education'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'contact'
  | 'customSections'
  | 'design';

interface PortfolioSectionEditorProps {
  section: PortfolioEditorSection;
  slug: string;
  isPublished: boolean;
  profile: UserProfileData;
  customization: PortfolioCustomization;
  onChangeSlug: (next: string) => void;
  onChangeProfile: (next: UserProfileData) => void;
  onChangeCustomization: (patch: Partial<PortfolioCustomization>) => void;
  onOpenTemplateGallery: () => void;
  onJumpSection: (sec: PortfolioEditorSection) => void;
}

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
  const addTags = () => {
    const items = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    onChange(Array.from(new Set([...values, ...items])));
    setDraft('');
  };

  return (
    <div>
      <label className="block text-xs font-medium">{label}</label>
      <div className="mt-1 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTags();
            }
          }}
          placeholder={placeholder}
          className="avelora-input py-2 text-xs"
        />
        <button type="button" onClick={addTags} className="avelora-btn-secondary px-3 py-1.5 text-xs">
          Add
        </button>
      </div>
      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1 rounded-lg bg-lavender-100 px-2.5 py-1 text-[11px] font-medium text-navy-900 dark:bg-lavender-600/20 dark:text-ivory-50"
            >
              {v}
              <button
                type="button"
                aria-label={`Remove ${v}`}
                onClick={() => onChange(values.filter((x) => x !== v))}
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

export const PortfolioSectionEditor: React.FC<PortfolioSectionEditorProps> = ({
  section,
  slug,
  isPublished,
  profile,
  customization,
  onChangeSlug,
  onChangeProfile,
  onChangeCustomization,
  onOpenTemplateGallery,
  onJumpSection,
}) => {
  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...customization.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeCustomization({ sectionOrder: next });
  };

  const toggleSection = (key: PortfolioSectionKey) => {
    const hidden = customization.hiddenSections.includes(key)
      ? customization.hiddenSections.filter((k) => k !== key)
      : [...customization.hiddenSections, key];
    onChangeCustomization({ hiddenSections: hidden });
  };

  const activeMeta = getPortfolioTemplateMeta(customization.templateId);

  if (section === 'overview') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Website Overview</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            Your portfolio is populated from your Avelora profile and stays private until you
            explicitly publish it.
          </p>
        </div>

        <div className="grid gap-3 rounded-xl border border-beige-200 bg-ivory-50/70 p-4 text-xs dark:border-navy-700 dark:bg-navy-800/50 sm:grid-cols-2">
          <div>
            <span className="text-charcoal-500">Selected Design:</span>
            <p className="font-semibold">{activeMeta.name}</p>
          </div>
          <div>
            <span className="text-charcoal-500">Public Status:</span>
            <p className="font-semibold">{isPublished ? `Published (/p/${slug})` : 'Private Draft'}</p>
          </div>
          <div>
            <span className="text-charcoal-500">Projects:</span>
            <p className="font-semibold">{profile.projects.length} project(s)</p>
          </div>
          <div>
            <span className="text-charcoal-500">Experience / Education:</span>
            <p className="font-semibold">
              {profile.experience.length} exp • {profile.education.length} edu
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onJumpSection('hero')}
            className="avelora-btn-primary px-3.5 py-2 text-xs"
          >
            Edit Hero & Branding
          </button>
          <button
            type="button"
            onClick={() => onJumpSection('projects')}
            className="avelora-btn-secondary px-3.5 py-2 text-xs"
          >
            Manage Projects
          </button>
          <button
            type="button"
            onClick={onOpenTemplateGallery}
            className="avelora-btn-secondary px-3.5 py-2 text-xs"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Browse 100 Designs
          </button>
        </div>
      </div>
    );
  }

  if (section === 'hero') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Hero & Personal Branding</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            First impression visitors see when opening your portfolio.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">Display Name *</label>
            <input
              type="text"
              value={profile.personal.fullName}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, fullName: e.target.value },
                })
              }
              placeholder="e.g., Ananya Rao"
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Professional Title</label>
            <input
              type="text"
              value={profile.personal.professionalTitle}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, professionalTitle: e.target.value },
                })
              }
              placeholder="e.g., Product Designer & Engineer"
              className="avelora-input mt-1 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium">Hero Tagline / Focus (Optional)</label>
          <input
            type="text"
            value={profile.summary.targetRole}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                summary: { ...profile.summary, targetRole: e.target.value },
              })
            }
            placeholder="e.g., Accessible web applications & design systems"
            className="avelora-input mt-1 text-xs"
          />
        </div>

        <ImageUploader
          label="Profile Photo (Optional)"
          helperText="Original photo preserved without filters or retouching."
          value={profile.personal.photoDataUrl}
          onChange={(dataUrl, assetId) =>
            onChangeProfile({
              ...profile,
              personal: { ...profile.personal, photoDataUrl: dataUrl, photoAssetId: assetId },
            })
          }
        />

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={customization.showPhoto}
            onChange={(e) => onChangeCustomization({ showPhoto: e.target.checked })}
          />
          <span>Display profile photo in hero section</span>
        </label>
      </div>
    );
  }

  if (section === 'about') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">About Me</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            Share your background, approach, and areas of interest.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium">Biography / Introduction</label>
          <textarea
            rows={5}
            value={profile.summary.statement}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                summary: { ...profile.summary, statement: e.target.value },
              })
            }
            placeholder="Write 2–4 authentic sentences about your work, studies, and what you build."
            className="avelora-input mt-1 text-xs"
          />
        </div>

        <TagInput
          label="Professional Interests (Optional)"
          values={profile.interests}
          placeholder="e.g., Design Systems, Open Source, EdTech"
          onChange={(interests) => onChangeProfile({ ...profile, interests })}
        />
      </div>
    );
  }

  if (section === 'skills') {
    const groups: [keyof SkillsGroup, string, string][] = [
      ['programmingLanguages', 'Programming Languages', 'e.g., TypeScript, Python'],
      ['frameworks', 'Frameworks & Libraries', 'e.g., React, Tailwind CSS'],
      ['databases', 'Databases', 'e.g., PostgreSQL, SQLite'],
      ['developerTools', 'Developer Tools', 'e.g., Git, Docker'],
      ['softwareApplications', 'Design & Software Apps', 'e.g., Figma, Notion'],
      ['technicalSkills', 'Technical / Domain Skills', 'e.g., UX Research, SEO'],
      ['softSkills', 'Soft Skills', 'e.g., Mentoring, Technical Writing'],
    ];
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Skills</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            Add genuine skills you use. Empty groups are automatically hidden.
          </p>
        </div>
        <div className="space-y-3">
          {groups.map(([key, label, placeholder]) => (
            <TagInput
              key={key}
              label={label}
              values={profile.skills[key]}
              placeholder={placeholder}
              onChange={(next) =>
                onChangeProfile({ ...profile, skills: { ...profile.skills, [key]: next } })
              }
            />
          ))}
        </div>
      </div>
    );
  }

  if (section === 'experience') {
    const addExp = () =>
      onChangeProfile({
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
      });

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold">Experience</h2>
            <p className="text-xs text-charcoal-500 dark:text-beige-300">
              Work, internships, volunteering, or leadership roles.
            </p>
          </div>
          <button type="button" onClick={addExp} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Entry
          </button>
        </div>

        {profile.experience.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No experience entries yet. Optional for students and freshers.
          </div>
        ) : (
          <div className="space-y-3">
            {profile.experience.map((exp, idx) => {
              const update = (patch: Partial<ExperienceItem>) => {
                const next = [...profile.experience];
                next[idx] = { ...exp, ...patch };
                onChangeProfile({ ...profile, experience: next });
              };
              return (
                <div key={exp.id} className="space-y-2.5 rounded-xl border border-beige-200 p-3.5 dark:border-navy-700">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Entry #{idx + 1}</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label={`Duplicate experience ${idx + 1}`}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            experience: [
                              ...profile.experience,
                              { ...exp, id: crypto.randomUUID() },
                            ],
                          })
                        }
                        className="rounded p-1 text-charcoal-500 hover:bg-ivory-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete experience ${idx + 1}`}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            experience: profile.experience.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Role"
                      value={exp.role}
                      onChange={(e) => update({ role: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Organization"
                      value={exp.organization}
                      onChange={(e) => update({ organization: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Start Date"
                      value={exp.startDate}
                      onChange={(e) => update({ startDate: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="End Date"
                      value={exp.endDate}
                      onChange={(e) => update({ endDate: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Highlights (one per line)"
                    value={exp.highlights.join('\n')}
                    onChange={(e) =>
                      update({
                        highlights: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                      })
                    }
                    className="avelora-input text-xs"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'education') {
    const addEdu = () =>
      onChangeProfile({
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
      });

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Education</h2>
          <button type="button" onClick={addEdu} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Education
          </button>
        </div>

        {profile.education.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No education entries yet.
          </div>
        ) : (
          <div className="space-y-3">
            {profile.education.map((edu, idx) => {
              const update = (patch: Partial<EducationItem>) => {
                const next = [...profile.education];
                next[idx] = { ...edu, ...patch };
                onChangeProfile({ ...profile, education: next });
              };
              return (
                <div key={edu.id} className="space-y-2.5 rounded-xl border border-beige-200 p-3.5 dark:border-navy-700">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Education #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeProfile({
                          ...profile,
                          education: profile.education.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Institution"
                      value={edu.institution}
                      onChange={(e) => update({ institution: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Degree / Qualification"
                      value={edu.degree}
                      onChange={(e) => update({ degree: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Specialization"
                      value={edu.specialization}
                      onChange={(e) => update({ specialization: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Years (e.g., 2021 – 2025)"
                      value={[edu.startYear, edu.graduationYear].filter(Boolean).join(' - ')}
                      onChange={(e) => {
                        const [start, end] = e.target.value.split('-').map((s) => s.trim());
                        update({ startYear: start || '', graduationYear: end || '' });
                      }}
                      className="avelora-input py-2 text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'projects') {
    const addProj = () =>
      onChangeProfile({
        ...profile,
        projects: [
          ...profile.projects,
          { id: crypto.randomUUID(), title: '', description: '', technologies: [] },
        ],
      });

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold">Projects</h2>
            <p className="text-xs text-charcoal-500 dark:text-beige-300">
              Showcase your work with links and original project screenshots.
            </p>
          </div>
          <button type="button" onClick={addProj} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Project
          </button>
        </div>

        {profile.projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No projects yet. Click "Add Project" to showcase your work.
          </div>
        ) : (
          <div className="space-y-4">
            {profile.projects.map((p, idx) => {
              const update = (patch: Partial<ProjectItem>) => {
                const next = [...profile.projects];
                next[idx] = { ...p, ...patch };
                onChangeProfile({ ...profile, projects: next });
              };
              return (
                <div key={p.id} className="space-y-2.5 rounded-xl border border-beige-200 p-3.5 dark:border-navy-700">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Project #{idx + 1}</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label={`Duplicate project ${idx + 1}`}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            projects: [...profile.projects, { ...p, id: crypto.randomUUID() }],
                          })
                        }
                        className="rounded p-1 text-charcoal-500 hover:bg-ivory-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete project ${idx + 1}`}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            projects: profile.projects.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Project Title"
                    value={p.title}
                    onChange={(e) => update({ title: e.target.value })}
                    className="avelora-input py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    placeholder="Project Description"
                    value={p.description}
                    onChange={(e) => update({ description: e.target.value })}
                    className="avelora-input text-xs"
                  />
                  <TagInput
                    label="Technologies"
                    values={p.technologies}
                    placeholder="e.g., React, TypeScript, Figma"
                    onChange={(technologies) => update({ technologies })}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="url"
                      placeholder="GitHub URL (Optional)"
                      value={p.githubUrl ?? ''}
                      onChange={(e) => update({ githubUrl: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="url"
                      placeholder="Live Project URL (Optional)"
                      value={p.liveUrl ?? ''}
                      onChange={(e) => update({ liveUrl: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                  </div>
                  <ImageUploader
                    label="Project Screenshot (Optional)"
                    value={p.imageDataUrl}
                    onChange={(dataUrl, assetId) =>
                      update({ imageDataUrl: dataUrl, imageAssetId: assetId })
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'certifications') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Certifications</h2>
          <button
            type="button"
            onClick={() =>
              onChangeProfile({
                ...profile,
                certifications: [
                  ...profile.certifications,
                  { id: crypto.randomUUID(), name: '', issuer: '' },
                ],
              })
            }
            className="avelora-btn-primary px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Certification
          </button>
        </div>
        {profile.certifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No certifications added yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profile.certifications.map((c, idx) => {
              const update = (patch: Partial<CertificationItem>) => {
                const next = [...profile.certifications];
                next[idx] = { ...c, ...patch };
                onChangeProfile({ ...profile, certifications: next });
              };
              return (
                <div key={c.id} className="grid gap-2 rounded-xl border border-beige-200 p-3 dark:border-navy-700 sm:grid-cols-12">
                  <input
                    type="text"
                    placeholder="Certificate Title"
                    value={c.name}
                    onChange={(e) => update({ name: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-5"
                  />
                  <input
                    type="text"
                    placeholder="Issuing Organization"
                    value={c.issuer}
                    onChange={(e) => update({ issuer: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-5"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeProfile({
                        ...profile,
                        certifications: profile.certifications.filter((_, i) => i !== idx),
                      })
                    }
                    className="avelora-btn-secondary px-2 py-2 text-xs text-red-600 sm:col-span-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'achievements') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Achievements & Publications</h2>
          <button
            type="button"
            onClick={() =>
              onChangeProfile({
                ...profile,
                achievements: [
                  ...profile.achievements,
                  { id: crypto.randomUUID(), title: '', category: 'achievement' },
                ],
              })
            }
            className="avelora-btn-primary px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Item
          </button>
        </div>
        {profile.achievements.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No achievements added yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profile.achievements.map((a, idx) => {
              const update = (patch: Partial<AchievementItem>) => {
                const next = [...profile.achievements];
                next[idx] = { ...a, ...patch };
                onChangeProfile({ ...profile, achievements: next });
              };
              return (
                <div key={a.id} className="grid gap-2 rounded-xl border border-beige-200 p-3 dark:border-navy-700 sm:grid-cols-12">
                  <select
                    value={a.category}
                    onChange={(e) =>
                      update({ category: e.target.value as AchievementItem['category'] })
                    }
                    className="avelora-input py-2 text-xs sm:col-span-4"
                  >
                    <option value="achievement">Achievement</option>
                    <option value="publication">Publication</option>
                    <option value="research">Research</option>
                    <option value="workshop">Workshop</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Title / Recognition"
                    value={a.title}
                    onChange={(e) => update({ title: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-6"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeProfile({
                        ...profile,
                        achievements: profile.achievements.filter((_, i) => i !== idx),
                      })
                    }
                    className="avelora-btn-secondary px-2 py-2 text-xs text-red-600 sm:col-span-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'contact') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Contact & Social Links</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            Private phone numbers are automatically excluded from public portfolio URLs.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">Public Contact Email</label>
            <input
              type="email"
              value={profile.personal.email}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, email: e.target.value },
                })
              }
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">City & Country</label>
            <input
              type="text"
              value={profile.personal.location ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, location: e.target.value },
                })
              }
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">LinkedIn URL</label>
            <input
              type="url"
              value={profile.personal.linkedin ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, linkedin: e.target.value },
                })
              }
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">GitHub URL</label>
            <input
              type="url"
              value={profile.personal.github ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, github: e.target.value },
                })
              }
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium">Personal Website</label>
            <input
              type="url"
              value={profile.personal.website ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, website: e.target.value },
                })
              }
              className="avelora-input mt-1 text-xs"
            />
          </div>
        </div>
      </div>
    );
  }

  if (section === 'customSections') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Custom Sections</h2>
          <button
            type="button"
            onClick={() =>
              onChangeProfile({
                ...profile,
                customSections: [
                  ...profile.customSections,
                  {
                    id: crypto.randomUUID(),
                    title: 'Speaking & Community',
                    entries: [{ id: crypto.randomUUID(), heading: '', description: '' }],
                  },
                ],
              })
            }
            className="avelora-btn-primary px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Section
          </button>
        </div>
        {profile.customSections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No custom sections added yet.
          </div>
        ) : (
          <div className="space-y-3">
            {profile.customSections.map((cs, idx) => {
              const update = (patch: Partial<CustomSectionItem>) => {
                const next = [...profile.customSections];
                next[idx] = { ...cs, ...patch };
                onChangeProfile({ ...profile, customSections: next });
              };
              return (
                <div key={cs.id} className="space-y-2 rounded-xl border border-beige-200 p-3 dark:border-navy-700">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cs.title}
                      onChange={(e) => update({ title: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeProfile({
                          ...profile,
                          customSections: profile.customSections.filter((_, i) => i !== idx),
                        })
                      }
                      className="avelora-btn-secondary px-2.5 text-xs text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {cs.entries[0] && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Heading"
                        value={cs.entries[0].heading}
                        onChange={(e) =>
                          update({ entries: [{ ...cs.entries[0], heading: e.target.value }] })
                        }
                        className="avelora-input py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Details"
                        value={cs.entries[0].description}
                        onChange={(e) =>
                          update({ entries: [{ ...cs.entries[0], description: e.target.value }] })
                        }
                        className="avelora-input py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Design Settings (100 Templates, URL Slug, Colors, Fonts, Section Order)
  return (
    <div className="space-y-5 text-xs">
      <div>
        <h2 className="font-display text-base font-semibold">Design Settings & URL</h2>
        <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
          Active: <strong>{activeMeta.name}</strong> ({activeMeta.category})
        </p>
        <button
          type="button"
          onClick={onOpenTemplateGallery}
          className="avelora-btn-primary mt-3 w-full py-2 text-xs"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Browse All {PORTFOLIO_TEMPLATES.length} Portfolio Templates
        </button>
      </div>

      <div>
        <label className="block font-medium">Public URL Slug</label>
        <div className="mt-1 flex items-center gap-1">
          <span className="text-charcoal-500">/p/</span>
          <input
            type="text"
            value={slug}
            onChange={(e) => onChangeSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            className="avelora-input py-2 text-xs"
          />
        </div>
      </div>

      <div>
        <span className="block font-medium">Accent Color</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {COLOR_THEMES.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-label={c.name}
              onClick={() => onChangeCustomization({ accentColor: c.value })}
              className={`h-7 w-7 rounded-full border-2 ${
                customization.accentColor === c.value ? 'scale-110 border-lavender-500' : 'border-transparent'
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-medium">Font Family</label>
          <select
            value={customization.fontFamily}
            onChange={(e) =>
              onChangeCustomization({ fontFamily: e.target.value as FontFamilyOption })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-medium">Background</label>
          <select
            value={customization.backgroundStyle}
            onChange={(e) =>
              onChangeCustomization({
                backgroundStyle: e.target.value as PortfolioCustomization['backgroundStyle'],
              })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="ivory">Warm Ivory</option>
            <option value="white">Soft White</option>
            <option value="beige">Champagne Beige</option>
            <option value="navy">Midnight Navy</option>
            <option value="charcoal">Charcoal</option>
          </select>
        </div>
        <div>
          <label className="block font-medium">Hero Layout</label>
          <select
            value={customization.heroStyle}
            onChange={(e) =>
              onChangeCustomization({
                heroStyle: e.target.value as PortfolioCustomization['heroStyle'],
              })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="centered">Centered</option>
            <option value="split">Split with Photo</option>
            <option value="minimal">Minimal Left</option>
          </select>
        </div>
        <div>
          <label className="block font-medium">Project Cards</label>
          <select
            value={customization.projectCardStyle}
            onChange={(e) =>
              onChangeCustomization({
                projectCardStyle: e.target.value as PortfolioCustomization['projectCardStyle'],
              })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="elevated">Elevated</option>
            <option value="bordered">Bordered</option>
            <option value="compact">Compact Grid</option>
          </select>
        </div>
      </div>

      <div>
        <span className="block font-semibold">Section Order & Visibility</span>
        <div className="mt-2 space-y-1.5">
          {customization.sectionOrder.map((key, idx) => {
            const hidden = customization.hiddenSections.includes(key);
            return (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-beige-200 px-3 py-1.5 dark:border-navy-700"
              >
                <span className={hidden ? 'line-through opacity-50' : 'font-medium'}>
                  {PORTFOLIO_SECTION_LABELS[key]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${PORTFOLIO_SECTION_LABELS[key]} up`}
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${PORTFOLIO_SECTION_LABELS[key]} down`}
                    disabled={idx === customization.sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={hidden ? `Show ${PORTFOLIO_SECTION_LABELS[key]}` : `Hide ${PORTFOLIO_SECTION_LABELS[key]}`}
                    onClick={() => toggleSection(key)}
                    className="rounded p-1 hover:bg-ivory-100"
                  >
                    {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
