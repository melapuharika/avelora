import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  LayoutGrid,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ResumeDocument, SECTION_LABELS } from '@/components/resume/ResumeDocument';
import { TemplateDiscoveryModal } from '@/components/templates/TemplateDiscoveryModal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  COLOR_THEMES,
  createEmptyProfile,
  DEFAULT_RESUME_CUSTOMIZATION,
  FONT_OPTIONS,
  getResumeTemplateMeta,
  RESUME_TEMPLATES,
} from '@/data/templates';
import type {
  FontFamilyOption,
  ResumeCustomization,
  ResumeRecord,
  ResumeSectionKey,
  UserProfileData,
} from '@shared/types';

export const ResumeBuilderPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const resumeIdParam = searchParams.get('id');

  const [resume, setResume] = useState<ResumeRecord | null>(null);
  const [title, setTitle] = useState('My Resume');
  const [profile, setProfile] = useState<UserProfileData>(() => createEmptyProfile());
  const [customization, setCustomization] = useState<ResumeCustomization>(
    DEFAULT_RESUME_CUSTOMIZATION
  );

  // Undo / redo stacks for customization + content
  const [undoStack, setUndoStack] = useState<
    { profile: UserProfileData; customization: ResumeCustomization }[]
  >([]);
  const [redoStack, setRedoStack] = useState<
    { profile: UserProfileData; customization: ResumeCustomization }[]
  >([]);

  const [zoom, setZoom] = useState(0.78);
  const [activeTab, setActiveTab] = useState<'templates' | 'style' | 'sections' | 'content'>(
    'templates'
  );
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [exporting, setExporting] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const hydratedRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        let target: ResumeRecord | null = null;
        if (resumeIdParam) {
          const res = await api.resumes.get(resumeIdParam);
          target = res.resume;
        } else {
          const list = await api.resumes.list();
          if (list.resumes.length > 0) {
            target = list.resumes[0];
          } else {
            const created = await api.resumes.create({ title: 'Primary Resume' });
            target = created.resume;
          }
        }
        if (target) {
          setResume(target);
          setTitle(target.title);
          setProfile(target.content);
          setCustomization(target.customization);
        }
      } catch {
        // fallback handled by loading state
      } finally {
        hydratedRef.current = true;
        setLoading(false);
      }
    })();
  }, [resumeIdParam]);

  // Autosave
  useEffect(() => {
    if (!hydratedRef.current || !resume) return;
    setSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await api.resumes.update(resume.id, {
          title,
          templateId: customization.templateId,
          customization: customization as unknown as Record<string, unknown>,
          content: profile,
        });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [title, profile, customization, resume]);

  const pushHistory = () => {
    setUndoStack((prev) => [...prev.slice(-19), { profile, customization }]);
    setRedoStack([]);
  };

  const updateCustomization = (patch: Partial<ResumeCustomization>) => {
    pushHistory();
    setCustomization((prev) => ({ ...prev, ...patch }));
  };

  const updateProfile = (next: UserProfileData) => {
    pushHistory();
    setProfile(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { profile, customization }]);
    setUndoStack((u) => u.slice(0, -1));
    setProfile(prev.profile);
    setCustomization(prev.customization);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { profile, customization }]);
    setRedoStack((r) => r.slice(0, -1));
    setProfile(next.profile);
    setCustomization(next.customization);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...customization.sectionOrder];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    updateCustomization({ sectionOrder: next });
  };

  const toggleSectionVisibility = (key: ResumeSectionKey) => {
    const hidden = customization.hiddenSections.includes(key)
      ? customization.hiddenSections.filter((k) => k !== key)
      : [...customization.hiddenSections, key];
    updateCustomization({ hiddenSections: hidden });
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { downloadResumePdf } = await import('@/lib/pdfExport');
      const safeName = (profile.personal.fullName || title || 'Avelora-Resume')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/^-+|-+$/g, '');
      await downloadResumePdf(profile, customization, `${safeName}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
        <Navbar user={user} onLogout={logout} />
        <div className="py-20 text-center text-sm text-charcoal-500">Loading Resume Builder...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      {/* Toolbar */}
      <div className="border-b border-beige-200 bg-white/90 px-4 py-3 dark:border-navy-800 dark:bg-navy-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <input
              type="text"
              aria-label="Resume title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="avelora-input max-w-[220px] py-1.5 text-sm font-semibold"
            />
            <span className="text-xs text-charcoal-500 dark:text-beige-300">
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && 'Saved'}
              {saveStatus === 'error' && 'Save error'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo"
              className="avelora-btn-secondary px-2.5 py-1.5 text-xs"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo"
              className="avelora-btn-secondary px-2.5 py-1.5 text-xs"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="avelora-btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[44px] text-center text-xs font-medium">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="avelora-btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <Link to="/questionnaire" className="avelora-btn-secondary px-3 py-1.5 text-xs">
              Edit Questionnaire
            </Link>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportPdf()}
              className="avelora-btn-primary px-4 py-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Generating PDF...' : 'Download A4 PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Controls Sidebar */}
        <aside className="avelora-card h-fit p-4 lg:col-span-4">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-ivory-100 p-1 dark:bg-navy-800">
            {(
              [
                ['templates', 'Templates'],
                ['style', 'Style'],
                ['sections', 'Sections'],
                ['content', 'Quick Edit'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  activeTab === id
                    ? 'bg-white text-navy-900 shadow-sm dark:bg-navy-900 dark:text-ivory-50'
                    : 'text-charcoal-600 dark:text-beige-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'templates' && (
            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="avelora-btn-primary w-full py-2 text-xs"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Browse All {RESUME_TEMPLATES.length} Resume Templates
              </button>
              <div className="max-h-[580px] space-y-2.5 overflow-y-auto pr-1">
                {RESUME_TEMPLATES.map((tpl) => {
                const active = customization.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      updateCustomization({
                        templateId: tpl.id,
                        colorTheme: tpl.defaultColor,
                        headingFont: tpl.defaultHeadingFont,
                        bodyFont: tpl.defaultBodyFont,
                        layout: tpl.recommendedLayout,
                      })
                    }
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-lavender-500 bg-lavender-100/50 dark:bg-lavender-600/20'
                        : 'border-beige-200 hover:bg-ivory-100 dark:border-navy-700 dark:hover:bg-navy-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-semibold">{tpl.name}</span>
                      <span className="rounded bg-beige-100 px-1.5 py-0.5 text-[10px] text-charcoal-600 dark:bg-navy-800 dark:text-beige-200">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-charcoal-600 dark:text-beige-300">
                      {tpl.tagline}
                    </p>
                  </button>
                );
              })}
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <span className="block font-medium">Color Theme</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOR_THEMES.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.name}
                      aria-label={c.name}
                      onClick={() => updateCustomization({ colorTheme: c.value })}
                      className={`h-7 w-7 rounded-full border-2 ${
                        customization.colorTheme === c.value
                          ? 'border-lavender-500 scale-110'
                          : 'border-transparent'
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
                      updateCustomization({ nameFont: e.target.value as FontFamilyOption })
                    }
                    className="avelora-input mt-1 text-xs"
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
                      updateCustomization({ headingFont: e.target.value as FontFamilyOption })
                    }
                    className="avelora-input mt-1 text-xs"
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
                      updateCustomization({ bodyFont: e.target.value as FontFamilyOption })
                    }
                    className="avelora-input mt-1 text-xs"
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
                      updateCustomization({
                        layout: e.target.value as ResumeCustomization['layout'],
                      })
                    }
                    className="avelora-input mt-1 text-xs"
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
                      updateCustomization({
                        fontSize: e.target.value as ResumeCustomization['fontSize'],
                      })
                    }
                    className="avelora-input mt-1 text-xs"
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
                      updateCustomization({
                        margins: e.target.value as ResumeCustomization['margins'],
                      })
                    }
                    className="avelora-input mt-1 text-xs"
                  >
                    <option value="narrow">Narrow</option>
                    <option value="standard">Standard</option>
                    <option value="wide">Wide</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium">Line Spacing</label>
                  <select
                    value={customization.lineSpacing}
                    onChange={(e) =>
                      updateCustomization({
                        lineSpacing: e.target.value as ResumeCustomization['lineSpacing'],
                      })
                    }
                    className="avelora-input mt-1 text-xs"
                  >
                    <option value="tight">Tight</option>
                    <option value="normal">Normal</option>
                    <option value="relaxed">Relaxed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium">Section Spacing</label>
                  <select
                    value={customization.sectionSpacing}
                    onChange={(e) =>
                      updateCustomization({
                        sectionSpacing: e.target.value as ResumeCustomization['sectionSpacing'],
                      })
                    }
                    className="avelora-input mt-1 text-xs"
                  >
                    <option value="compact">Compact</option>
                    <option value="normal">Normal</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={customization.showPhoto}
                  onChange={(e) => updateCustomization({ showPhoto: e.target.checked })}
                />
                <span>Show Profile Photo (if uploaded)</span>
              </label>
            </div>
          )}

          {activeTab === 'sections' && (
            <div className="mt-4 space-y-2">
              <p className="text-[11px] text-charcoal-500 dark:text-beige-300">
                Reorder or hide sections. Empty sections are always hidden automatically.
              </p>
              {customization.sectionOrder.map((key, idx) => {
                const isHidden = customization.hiddenSections.includes(key);
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-beige-200 px-3 py-2 text-xs dark:border-navy-700"
                  >
                    <span className={isHidden ? 'line-through opacity-50' : 'font-medium'}>
                      {SECTION_LABELS[key]}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${SECTION_LABELS[key]} up`}
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30 dark:hover:bg-navy-800"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${SECTION_LABELS[key]} down`}
                        disabled={idx === customization.sectionOrder.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30 dark:hover:bg-navy-800"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={
                          isHidden
                            ? `Show ${SECTION_LABELS[key]}`
                            : `Hide ${SECTION_LABELS[key]}`
                        }
                        onClick={() => toggleSectionVisibility(key)}
                        className="rounded p-1 hover:bg-ivory-100 dark:hover:bg-navy-800"
                      >
                        {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'content' && (
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium">Full Name</label>
                <input
                  type="text"
                  value={profile.personal.fullName}
                  onChange={(e) =>
                    updateProfile({
                      ...profile,
                      personal: { ...profile.personal, fullName: e.target.value },
                    })
                  }
                  className="avelora-input mt-1"
                />
              </div>
              <div>
                <label className="block font-medium">Professional Title</label>
                <input
                  type="text"
                  value={profile.personal.professionalTitle}
                  onChange={(e) =>
                    updateProfile({
                      ...profile,
                      personal: { ...profile.personal, professionalTitle: e.target.value },
                    })
                  }
                  className="avelora-input mt-1"
                />
              </div>
              <div>
                <label className="block font-medium">Summary Statement</label>
                <textarea
                  rows={4}
                  value={profile.summary.statement}
                  onChange={(e) =>
                    updateProfile({
                      ...profile,
                      summary: { ...profile.summary, statement: e.target.value },
                    })
                  }
                  className="avelora-input mt-1"
                />
              </div>
              <p className="text-[11px] text-charcoal-500">
                For Education, Projects, Experience, and Skills, use{' '}
                <Link to="/questionnaire" className="text-lavender-600 underline">
                  Edit Questionnaire
                </Link>
                .
              </p>
            </div>
          )}
        </aside>

        {/* Live A4 Preview */}
        <section
          aria-label="Live Resume Preview"
          className="flex justify-center overflow-auto rounded-2xl border border-beige-200 bg-beige-100/70 p-4 dark:border-navy-800 dark:bg-navy-900/50 lg:col-span-8"
        >
          <div style={{ height: `${1123 * zoom + 20}px` }}>
            <ResumeDocument profile={profile} customization={customization} zoom={zoom} />
          </div>
        </section>
      </div>

      <TemplateDiscoveryModal
        open={galleryOpen}
        mode="resume"
        selectedTemplateId={customization.templateId}
        profile={profile}
        onSelect={(tplId) => {
          const tpl = getResumeTemplateMeta(tplId);
          updateCustomization({
            templateId: tpl.id,
            colorTheme: tpl.defaultColor,
            headingFont: tpl.defaultHeadingFont,
            bodyFont: tpl.defaultBodyFont,
            layout: tpl.recommendedLayout,
          });
        }}
        onClose={() => setGalleryOpen(false)}
      />
    </div>
  );
};
