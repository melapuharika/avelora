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
import { SECTION_LABELS } from '@/components/resume/ResumeDocument';
import {
  COLOR_THEMES,
  FONT_OPTIONS,
  getResumeTemplateMeta,
  RESUME_TEMPLATES,
} from '@/data/templates';
import type {
  AchievementItem,
  CertificationItem,
  CustomSectionItem,
  EducationItem,
  ExperienceItem,
  FontFamilyOption,
  ProjectItem,
  ResumeCustomization,
  ResumeSectionKey,
  SkillsGroup,
  UserProfileData,
} from '@shared/types';

export type ResumeEditorSection =
  | 'personal'
  | 'summary'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'achievements'
  | 'languages'
  | 'customSections'
  | 'design';

interface ResumeSectionEditorProps {
  section: ResumeEditorSection;
  profile: UserProfileData;
  customization: ResumeCustomization;
  onChangeProfile: (next: UserProfileData) => void;
  onChangeCustomization: (patch: Partial<ResumeCustomization>) => void;
  onOpenTemplateGallery: () => void;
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

export const ResumeSectionEditor: React.FC<ResumeSectionEditorProps> = ({
  section,
  profile,
  customization,
  onChangeProfile,
  onChangeCustomization,
  onOpenTemplateGallery,
}) => {
  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...customization.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeCustomization({ sectionOrder: next });
  };

  const toggleVisibility = (key: ResumeSectionKey) => {
    const hidden = customization.hiddenSections.includes(key)
      ? customization.hiddenSections.filter((k) => k !== key)
      : [...customization.hiddenSections, key];
    onChangeCustomization({ hiddenSections: hidden });
  };

  if (section === 'personal') {
    const emailValid =
      !profile.personal.email.trim() ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.personal.email.trim());

    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Personal Information</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            Professional contact details displayed at the top of your resume.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">Full Name *</label>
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
              placeholder="e.g., Software Engineer"
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Email *</label>
            <input
              type="email"
              value={profile.personal.email}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, email: e.target.value },
                })
              }
              placeholder="you@example.com"
              className="avelora-input mt-1 text-xs"
            />
            {!emailValid && (
              <p className="mt-1 text-[11px] text-red-600">Enter a valid email address.</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium">Phone (Optional)</label>
            <input
              type="tel"
              value={profile.personal.phone ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, phone: e.target.value },
                })
              }
              placeholder="+91 98765 43210"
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
              placeholder="Hyderabad, India"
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
              placeholder="https://linkedin.com/in/..."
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
              placeholder="https://github.com/..."
              className="avelora-input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Website / Portfolio URL</label>
            <input
              type="url"
              value={profile.personal.website ?? ''}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  personal: { ...profile.personal, website: e.target.value },
                })
              }
              placeholder="https://..."
              className="avelora-input mt-1 text-xs"
            />
          </div>
        </div>

        <ImageUploader
          label="Profile Photo (Optional)"
          helperText="Original image preserved without AI modification. Enable 'Show Profile Photo' in Design & Layout to display on your resume."
          value={profile.personal.photoDataUrl}
          onChange={(dataUrl, assetId) =>
            onChangeProfile({
              ...profile,
              personal: { ...profile.personal, photoDataUrl: dataUrl, photoAssetId: assetId },
            })
          }
        />
      </div>
    );
  }

  if (section === 'summary') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Professional Summary</h2>
          <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
            2–4 concise sentences summarizing your focus, core strengths, and verified work.
          </p>
        </div>
        <div>
          <label className="block text-xs font-medium">Target Role</label>
          <input
            type="text"
            value={profile.summary.targetRole}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                summary: { ...profile.summary, targetRole: e.target.value },
              })
            }
            placeholder="e.g., Frontend Developer"
            className="avelora-input mt-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">Summary Statement</label>
          <textarea
            rows={5}
            value={profile.summary.statement}
            onChange={(e) =>
              onChangeProfile({
                ...profile,
                summary: { ...profile.summary, statement: e.target.value },
              })
            }
            placeholder="Example: Computer Science graduate focused on TypeScript, React, and accessible web applications."
            className="avelora-input mt-1 text-xs"
          />
          <p className="mt-1 text-[11px] text-charcoal-500">
            {profile.summary.statement.length} characters
          </p>
        </div>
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
          <div>
            <h2 className="font-display text-base font-semibold">Education</h2>
            <p className="text-xs text-charcoal-500 dark:text-beige-300">
              Add degrees, diplomas, or ongoing studies.
            </p>
          </div>
          <button type="button" onClick={addEdu} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Education
          </button>
        </div>

        {profile.education.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No education entries yet. Click "Add Education" to include your degree.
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
                <div key={edu.id} className="rounded-xl border border-beige-200 p-3.5 dark:border-navy-700">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Education #{idx + 1}</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label={`Duplicate education ${idx + 1}`}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            education: [
                              ...profile.education,
                              { ...edu, id: crypto.randomUUID() },
                            ],
                          })
                        }
                        className="rounded p-1 text-charcoal-500 hover:bg-ivory-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete education ${idx + 1}`}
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
                  </div>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Institution"
                      value={edu.institution}
                      onChange={(e) => update({ institution: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Degree (e.g., B.Tech)"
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
                      placeholder="CGPA / Percentage (Optional)"
                      value={edu.grade ?? ''}
                      onChange={(e) => update({ grade: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Start Year"
                      value={edu.startYear}
                      onChange={(e) => update({ startYear: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Graduation Year"
                      value={edu.graduationYear}
                      onChange={(e) => update({ graduationYear: e.target.value })}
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
            <h2 className="font-display text-base font-semibold">Work Experience & Internships</h2>
            <p className="text-xs text-charcoal-500 dark:text-beige-300">
              Optional for students/freshers; empty sections stay hidden.
            </p>
          </div>
          <button type="button" onClick={addExp} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Experience
          </button>
        </div>

        {profile.experience.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No work experience or internships added yet.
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
                <div key={exp.id} className="rounded-xl border border-beige-200 p-3.5 dark:border-navy-700">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={exp.type}
                      onChange={(e) => update({ type: e.target.value as ExperienceItem['type'] })}
                      className="avelora-input max-w-[160px] py-1 text-xs"
                    >
                      <option value="experience">Work Experience</option>
                      <option value="internship">Internship</option>
                      <option value="leadership">Leadership</option>
                      <option value="volunteering">Volunteering</option>
                    </select>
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
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Role / Title"
                      value={exp.role}
                      onChange={(e) => update({ role: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Company / Organization"
                      value={exp.organization}
                      onChange={(e) => update({ organization: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Start Date (e.g., May 2024)"
                      value={exp.startDate}
                      onChange={(e) => update({ startDate: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="End Date (e.g., Present)"
                      value={exp.endDate}
                      onChange={(e) => update({ endDate: e.target.value })}
                      className="avelora-input py-2 text-xs"
                    />
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Key responsibilities & verified outcomes (one per line)"
                    value={exp.highlights.join('\n')}
                    onChange={(e) =>
                      update({
                        highlights: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                      })
                    }
                    className="avelora-input mt-2.5 text-xs"
                  />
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
              Highlight technical, academic, or creative builds.
            </p>
          </div>
          <button type="button" onClick={addProj} className="avelora-btn-primary px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Project
          </button>
        </div>

        {profile.projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-beige-300 p-6 text-center text-xs text-charcoal-500 dark:border-navy-700">
            No projects added yet. Add 2–3 strong projects to showcase applied skills.
          </div>
        ) : (
          <div className="space-y-3">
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
                    placeholder="What it does & problem solved"
                    value={p.description}
                    onChange={(e) => update({ description: e.target.value })}
                    className="avelora-input text-xs"
                  />
                  <TagInput
                    label="Technologies Used"
                    values={p.technologies}
                    placeholder="e.g., React, TypeScript, SQLite"
                    onChange={(technologies) => update({ technologies })}
                  />
                  <input
                    type="text"
                    placeholder="Verified Outcome (Optional)"
                    value={p.verifiedResults ?? ''}
                    onChange={(e) => update({ verifiedResults: e.target.value })}
                    className="avelora-input py-2 text-xs"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (section === 'skills') {
    const groups: [keyof SkillsGroup, string, string][] = [
      ['programmingLanguages', 'Programming Languages', 'e.g., TypeScript, Python, Java'],
      ['frameworks', 'Frameworks & Libraries', 'e.g., React, Node.js, Tailwind CSS'],
      ['databases', 'Databases', 'e.g., PostgreSQL, SQLite, MongoDB'],
      ['developerTools', 'Developer Tools', 'e.g., Git, Docker, Vite'],
      ['softwareApplications', 'Software Applications', 'e.g., Figma, Excel, AutoCAD'],
      ['technicalSkills', 'Technical / Domain Skills', 'e.g., Financial Modeling, SEO'],
      ['softSkills', 'Soft Skills', 'e.g., Technical Writing, Leadership'],
    ];
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Skills</h2>
          <p className="text-xs text-charcoal-500 dark:text-beige-300">
            Enter comma-separated skills or press Enter. Empty groups are hidden automatically.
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

  if (section === 'languages') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Languages</h2>
          <p className="text-xs text-charcoal-500 dark:text-beige-300">
            Spoken or written languages (e.g., English, Telugu, Hindi).
          </p>
        </div>
        <TagInput
          label="Spoken Languages"
          values={profile.skills.languages}
          placeholder="e.g., English, Telugu, Hindi"
          onChange={(next) =>
            onChangeProfile({ ...profile, skills: { ...profile.skills, languages: next } })
          }
        />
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
            {profile.certifications.map((cert, idx) => {
              const update = (patch: Partial<CertificationItem>) => {
                const next = [...profile.certifications];
                next[idx] = { ...cert, ...patch };
                onChangeProfile({ ...profile, certifications: next });
              };
              return (
                <div key={cert.id} className="grid gap-2 rounded-xl border border-beige-200 p-3 dark:border-navy-700 sm:grid-cols-12">
                  <input
                    type="text"
                    placeholder="Certificate Name"
                    value={cert.name}
                    onChange={(e) => update({ name: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-6"
                  />
                  <input
                    type="text"
                    placeholder="Issuer"
                    value={cert.issuer}
                    onChange={(e) => update({ issuer: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-4"
                  />
                  <button
                    type="button"
                    aria-label={`Delete certification ${idx + 1}`}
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
            No achievements or publications added yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {profile.achievements.map((ach, idx) => {
              const update = (patch: Partial<AchievementItem>) => {
                const next = [...profile.achievements];
                next[idx] = { ...ach, ...patch };
                onChangeProfile({ ...profile, achievements: next });
              };
              return (
                <div key={ach.id} className="grid gap-2 rounded-xl border border-beige-200 p-3 dark:border-navy-700 sm:grid-cols-12">
                  <select
                    value={ach.category}
                    onChange={(e) =>
                      update({ category: e.target.value as AchievementItem['category'] })
                    }
                    className="avelora-input py-2 text-xs sm:col-span-4"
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
                    placeholder="Title / Recognition"
                    value={ach.title}
                    onChange={(e) => update({ title: e.target.value })}
                    className="avelora-input py-2 text-xs sm:col-span-6"
                  />
                  <button
                    type="button"
                    aria-label={`Delete achievement ${idx + 1}`}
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
                    title: 'Patents / Talks',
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
                      placeholder="Section Title"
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

  // Design, Templates & Section Ordering
  const activeMeta = getResumeTemplateMeta(customization.templateId);
  return (
    <div className="space-y-5 text-xs">
      <div>
        <h2 className="font-display text-base font-semibold">Design, Templates & Layout</h2>
        <p className="mt-0.5 text-xs text-charcoal-500 dark:text-beige-300">
          Active template: <strong>{activeMeta.name}</strong> ({activeMeta.category})
        </p>
        <button
          type="button"
          onClick={onOpenTemplateGallery}
          className="avelora-btn-primary mt-3 w-full py-2 text-xs"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Browse All {RESUME_TEMPLATES.length} Resume Templates
        </button>
      </div>

      <div>
        <span className="block font-medium">Color Theme</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {COLOR_THEMES.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              aria-label={c.name}
              onClick={() => onChangeCustomization({ colorTheme: c.value })}
              className={`h-7 w-7 rounded-full border-2 ${
                customization.colorTheme === c.value ? 'scale-110 border-lavender-500' : 'border-transparent'
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-medium">Name Font</label>
          <select
            value={customization.nameFont}
            onChange={(e) =>
              onChangeCustomization({ nameFont: e.target.value as FontFamilyOption })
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
          <label className="block font-medium">Heading Font</label>
          <select
            value={customization.headingFont}
            onChange={(e) =>
              onChangeCustomization({ headingFont: e.target.value as FontFamilyOption })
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
          <label className="block font-medium">Body Font</label>
          <select
            value={customization.bodyFont}
            onChange={(e) =>
              onChangeCustomization({ bodyFont: e.target.value as FontFamilyOption })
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
          <label className="block font-medium">Layout</label>
          <select
            value={customization.layout}
            onChange={(e) =>
              onChangeCustomization({ layout: e.target.value as ResumeCustomization['layout'] })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="one-column">One Column</option>
            <option value="two-column">Two Column</option>
          </select>
        </div>
        <div>
          <label className="block font-medium">Font Size</label>
          <select
            value={customization.fontSize}
            onChange={(e) =>
              onChangeCustomization({ fontSize: e.target.value as ResumeCustomization['fontSize'] })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="compact">Compact</option>
            <option value="standard">Standard</option>
            <option value="comfortable">Comfortable</option>
          </select>
        </div>
        <div>
          <label className="block font-medium">Margins</label>
          <select
            value={customization.margins}
            onChange={(e) =>
              onChangeCustomization({ margins: e.target.value as ResumeCustomization['margins'] })
            }
            className="avelora-input mt-1 py-2 text-xs"
          >
            <option value="narrow">Narrow</option>
            <option value="standard">Standard</option>
            <option value="wide">Wide</option>
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={customization.showPhoto}
          onChange={(e) => onChangeCustomization({ showPhoto: e.target.checked })}
        />
        <span>Show Profile Photo (if uploaded)</span>
      </label>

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
                  {SECTION_LABELS[key]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${SECTION_LABELS[key]} up`}
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${SECTION_LABELS[key]} down`}
                    disabled={idx === customization.sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={hidden ? `Show ${SECTION_LABELS[key]}` : `Hide ${SECTION_LABELS[key]}`}
                    onClick={() => toggleVisibility(key)}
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
