import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FolderGit2,
  GraduationCap,
  Languages,
  Layers,
  LayoutGrid,
  Maximize2,
  Palette,
  Redo2,
  Sparkles,
  Undo2,
  User,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ResumeDocument } from '@/components/resume/ResumeDocument';
import {
  ResumeSectionEditor,
  type ResumeEditorSection,
} from '@/components/resume/ResumeSectionEditor';
import { TemplateDiscoveryModal } from '@/components/templates/TemplateDiscoveryModal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  createEmptyProfile,
  DEFAULT_RESUME_CUSTOMIZATION,
  getResumeTemplateMeta,
  RESUME_TEMPLATES,
} from '@/data/templates';
import type {
  ResumeCustomization,
  ResumeRecord,
  UserProfileData,
} from '@shared/types';

const SECTION_NAV: {
  id: ResumeEditorSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'personal', label: 'Personal Information', icon: User },
  { id: 'summary', label: 'Professional Summary', icon: FileText },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'experience', label: 'Work Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'achievements', label: 'Achievements', icon: Sparkles },
  { id: 'languages', label: 'Languages', icon: Languages },
  { id: 'customSections', label: 'Custom Sections', icon: Layers },
  { id: 'design', label: 'Design & Templates', icon: Palette },
];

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

  // Undo / redo history
  const [undoStack, setUndoStack] = useState<
    { profile: UserProfileData; customization: ResumeCustomization }[]
  >([]);
  const [redoStack, setRedoStack] = useState<
    { profile: UserProfileData; customization: ResumeCustomization }[]
  >([]);

  const [activeSection, setActiveSection] = useState<ResumeEditorSection>('personal');
  const [mobilePane, setMobilePane] = useState<'sections' | 'editor' | 'preview'>('editor');
  const [zoom, setZoom] = useState(0.62);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [fullScreenPreview, setFullScreenPreview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [exporting, setExporting] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const hydratedRef = useRef(false);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const previewDocRef = useRef<HTMLDivElement | null>(null);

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
        // handled by loading state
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

  // Estimate page count from rendered document height
  useEffect(() => {
    const el = previewDocRef.current;
    if (!el) return;
    const pages = Math.max(1, Math.ceil(el.scrollHeight / 1123));
    setTotalPages(pages);
    setCurrentPage((p) => Math.min(p, pages));
  }, [profile, customization, zoom]);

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

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    if (previewContainerRef.current) {
      previewContainerRef.current.scrollTo({
        top: (clamped - 1) * 1123 * zoom,
        behavior: 'smooth',
      });
    }
  };

  const getSectionBadge = (id: ResumeEditorSection): string | null => {
    switch (id) {
      case 'education':
        return String(profile.education.length);
      case 'experience':
        return String(profile.experience.length);
      case 'projects':
        return String(profile.projects.length);
      case 'certifications':
        return String(profile.certifications.length);
      case 'achievements':
        return String(profile.achievements.length);
      case 'languages':
        return String(profile.skills.languages.length);
      case 'customSections':
        return String(profile.customSections.length);
      case 'skills': {
        const total = Object.values(profile.skills).reduce((s, a) => s + a.length, 0);
        return String(total);
      }
      default:
        return null;
    }
  };

  const activeTemplateMeta = getResumeTemplateMeta(customization.templateId);
  const currentNavIdx = SECTION_NAV.findIndex((s) => s.id === activeSection);

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
        <Navbar user={user} onLogout={logout} />
        <div className="py-20 text-center text-sm text-charcoal-500">
          Loading Resume Studio...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      {/* Top Studio Bar */}
      <div className="sticky top-16 z-30 border-b border-beige-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm dark:border-navy-800 dark:bg-navy-900/95">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-medium text-charcoal-600 hover:text-navy-900 dark:text-beige-300 dark:hover:text-ivory-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <input
              type="text"
              aria-label="Resume title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="avelora-input max-w-[210px] py-1.5 text-sm font-semibold"
            />
            <span
              aria-live="polite"
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                saveStatus === 'error'
                  ? 'bg-red-100 text-red-700'
                  : saveStatus === 'saving'
                  ? 'bg-beige-100 text-charcoal-600'
                  : 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
              }`}
            >
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'saved'
                ? 'All changes saved'
                : saveStatus === 'error'
                ? 'Save failed'
                : 'Ready'}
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
              onClick={() => setGalleryOpen(true)}
              className="avelora-btn-secondary px-3 py-1.5 text-xs"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Templates ({RESUME_TEMPLATES.length})
            </button>
            <button
              type="button"
              onClick={() => setFullScreenPreview(true)}
              className="avelora-btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full Screen
            </button>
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

        {/* Mobile / Tablet Pane Switcher */}
        <div className="mx-auto mt-2.5 grid max-w-md grid-cols-3 gap-1 rounded-xl bg-ivory-100 p-1 dark:bg-navy-800 lg:hidden">
          {(
            [
              ['sections', 'Sections'],
              ['editor', 'Editor'],
              ['preview', 'A4 Preview'],
            ] as const
          ).map(([pane, label]) => (
            <button
              key={pane}
              type="button"
              onClick={() => setMobilePane(pane)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                mobilePane === pane
                  ? 'bg-white text-navy-900 shadow-sm dark:bg-navy-900 dark:text-ivory-50'
                  : 'text-charcoal-600 dark:text-beige-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Three-Part Desktop Workspace */}
      <main
        id="main-content"
        className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 lg:grid-cols-12"
      >
        {/* LEFT PANEL: Sections Navigation */}
        <aside
          aria-label="Resume sections navigation"
          className={`avelora-card h-fit p-3 lg:col-span-3 ${
            mobilePane === 'sections' ? 'block' : 'hidden lg:block'
          }`}
        >
          <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal-500 dark:text-beige-300">
            Resume Sections
          </p>
          <nav className="space-y-1">
            {SECTION_NAV.map((item) => {
              const Icon = item.icon;
              const badge = getSectionBadge(item.id);
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobilePane('editor');
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                      : 'text-charcoal-700 hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {badge !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? 'bg-white/20 text-white dark:bg-navy-900/15 dark:text-navy-900'
                          : 'bg-beige-100 text-charcoal-600 dark:bg-navy-800 dark:text-beige-300'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* CENTER PANEL: Focused Section Editor */}
        <section
          aria-label="Focused section editor"
          className={`avelora-card flex flex-col justify-between p-5 lg:col-span-4 ${
            mobilePane === 'editor' ? 'block' : 'hidden lg:flex'
          }`}
        >
          <ResumeSectionEditor
            section={activeSection}
            profile={profile}
            customization={customization}
            onChangeProfile={updateProfile}
            onChangeCustomization={updateCustomization}
            onOpenTemplateGallery={() => setGalleryOpen(true)}
          />

          <div className="mt-6 flex items-center justify-between border-t border-beige-200 pt-4 dark:border-navy-800">
            <button
              type="button"
              disabled={currentNavIdx <= 0}
              onClick={() => setActiveSection(SECTION_NAV[currentNavIdx - 1].id)}
              className="avelora-btn-secondary px-3 py-1.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              type="button"
              disabled={currentNavIdx >= SECTION_NAV.length - 1}
              onClick={() => setActiveSection(SECTION_NAV[currentNavIdx + 1].id)}
              className="avelora-btn-primary px-3.5 py-1.5 text-xs"
            >
              Next Section <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: Live A4 Preview */}
        <section
          aria-label="Live A4 Resume Preview"
          className={`lg:col-span-5 ${mobilePane === 'preview' ? 'block' : 'hidden lg:block'}`}
        >
          <div className="avelora-card sticky top-32 overflow-hidden">
            {/* Preview Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-beige-200 bg-ivory-50/80 px-4 py-2.5 text-xs dark:border-navy-800 dark:bg-navy-950/60">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Quick switch resume template"
                  value={customization.templateId}
                  onChange={(e) => {
                    const tpl = getResumeTemplateMeta(e.target.value);
                    updateCustomization({
                      templateId: tpl.id,
                      colorTheme: tpl.defaultColor,
                      headingFont: tpl.defaultHeadingFont,
                      bodyFont: tpl.defaultBodyFont,
                      layout: tpl.recommendedLayout,
                    });
                  }}
                  className="avelora-input max-w-[180px] py-1 text-xs"
                >
                  {RESUME_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <span className="hidden text-[11px] text-charcoal-500 xl:inline">
                  {activeTemplateMeta.category}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 disabled:opacity-40 dark:border-navy-700"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-medium">
                  Page {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 disabled:opacity-40 dark:border-navy-700"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-beige-200 dark:bg-navy-700" />

                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.42, Number((z - 0.08).toFixed(2))))}
                  aria-label="Zoom out"
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 dark:border-navy-700"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[38px] text-center text-[11px] font-medium">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.0, Number((z + 0.08).toFixed(2))))}
                  aria-label="Zoom in"
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 dark:border-navy-700"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable A4 Viewport */}
            <div
              ref={previewContainerRef}
              className="flex max-h-[75vh] justify-center overflow-auto bg-beige-100/70 p-4 dark:bg-navy-950/60"
            >
              <div
                ref={previewDocRef}
                style={{
                  width: `${794 * zoom}px`,
                  minHeight: `${1123 * zoom}px`,
                }}
              >
                <ResumeDocument profile={profile} customization={customization} zoom={zoom} />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Template Discovery Modal */}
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

      {/* Full-Screen Preview Modal */}
      {fullScreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen A4 resume preview"
          className="fixed inset-0 z-50 flex flex-col bg-navy-950/85 p-4 backdrop-blur-sm"
        >
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between rounded-t-2xl bg-white px-5 py-3 dark:bg-navy-900">
            <div>
              <h2 className="font-display text-sm font-semibold">{title}</h2>
              <p className="text-[11px] text-charcoal-500">
                {activeTemplateMeta.name} • A4 Preview
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportPdf()}
                className="avelora-btn-primary px-4 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? 'Generating PDF...' : 'Download A4 PDF'}
              </button>
              <button
                type="button"
                onClick={() => setFullScreenPreview(false)}
                aria-label="Close full-screen preview"
                className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-5xl flex-1 justify-center overflow-auto rounded-b-2xl bg-beige-100/85 p-6 dark:bg-navy-950/80">
            <ResumeDocument profile={profile} customization={customization} zoom={0.85} />
          </div>
        </div>
      )}
    </div>
  );
};
