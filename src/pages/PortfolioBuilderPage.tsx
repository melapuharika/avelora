import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  Maximize2,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
  Tablet,
  User,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TemplateDiscoveryModal } from '@/components/templates/TemplateDiscoveryModal';
import { PortfolioRenderer } from '@/components/portfolio/PortfolioRenderer';
import {
  PortfolioSectionEditor,
  type PortfolioEditorSection,
} from '@/components/portfolio/PortfolioSectionEditor';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  createEmptyProfile,
  DEFAULT_PORTFOLIO_CUSTOMIZATION,
  getPortfolioTemplateMeta,
  PORTFOLIO_TEMPLATES,
} from '@/data/templates';
import type {
  PortfolioCustomization,
  PortfolioRecord,
  UserProfileData,
} from '@shared/types';

const STRUCTURE_NAV: {
  id: PortfolioEditorSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'hero', label: 'Hero', icon: User },
  { id: 'about', label: 'About Me', icon: FileText },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'achievements', label: 'Achievements', icon: Sparkles },
  { id: 'contact', label: 'Contact', icon: Mail },
  { id: 'customSections', label: 'Custom Sections', icon: Layers },
  { id: 'design', label: 'Design Settings', icon: Palette },
];

export const PortfolioBuilderPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const portfolioIdParam = searchParams.get('id');

  const [portfolio, setPortfolio] = useState<PortfolioRecord | null>(null);
  const [title, setTitle] = useState('My Portfolio');
  const [slug, setSlug] = useState('');
  const [profile, setProfile] = useState<UserProfileData>(() => createEmptyProfile());
  const [customization, setCustomization] = useState<PortfolioCustomization>(
    DEFAULT_PORTFOLIO_CUSTOMIZATION
  );

  const [activeSection, setActiveSection] = useState<PortfolioEditorSection>('overview');
  const [mobilePane, setMobilePane] = useState<'structure' | 'editor' | 'preview'>('editor');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(1);
  const [fullScreenPreview, setFullScreenPreview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const hydratedRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        let target: PortfolioRecord | null = null;
        if (portfolioIdParam) {
          const res = await api.portfolios.get(portfolioIdParam);
          target = res.portfolio;
        } else {
          const list = await api.portfolios.list();
          if (list.portfolios.length > 0) {
            target = list.portfolios[0];
          } else {
            const created = await api.portfolios.create({ title: 'Primary Portfolio' });
            target = created.portfolio;
          }
        }
        if (target) {
          setPortfolio(target);
          setTitle(target.title);
          setSlug(target.slug);
          setProfile(target.content);
          setCustomization(target.customization);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load portfolio.');
      } finally {
        hydratedRef.current = true;
        setLoading(false);
      }
    })();
  }, [portfolioIdParam]);

  useEffect(() => {
    if (!hydratedRef.current || !portfolio) return;
    setSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.portfolios.update(portfolio.id, {
          title,
          slug: slug || undefined,
          templateId: customization.templateId,
          customization: customization as unknown as Record<string, unknown>,
          content: profile,
        });
        setPortfolio(res.portfolio);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [title, slug, customization, profile, portfolio?.id]);

  const handlePublishApproved = async () => {
    if (!portfolio) return;
    setPublishing(true);
    setError(null);
    try {
      const res = await api.portfolios.update(portfolio.id, {
        isPublished: true,
        explicitApproval: true,
      });
      setPortfolio(res.portfolio);
      setPublishConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!portfolio) return;
    setPublishing(true);
    try {
      const res = await api.portfolios.update(portfolio.id, { isPublished: false });
      setPortfolio(res.portfolio);
    } finally {
      setPublishing(false);
    }
  };

  const getBadge = (id: PortfolioEditorSection): string | null => {
    switch (id) {
      case 'experience':
        return String(profile.experience.length);
      case 'education':
        return String(profile.education.length);
      case 'projects':
        return String(profile.projects.length);
      case 'certifications':
        return String(profile.certifications.length);
      case 'achievements':
        return String(profile.achievements.length);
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

  const activeMeta = getPortfolioTemplateMeta(customization.templateId);
  const currentNavIdx = STRUCTURE_NAV.findIndex((s) => s.id === activeSection);

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
        <Navbar user={user} onLogout={logout} />
        <div className="py-20 text-center text-sm text-charcoal-500">
          Loading Portfolio Studio...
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
              aria-label="Portfolio title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="avelora-input max-w-[200px] py-1.5 text-sm font-semibold"
            />
            <span
              aria-live="polite"
              className="text-xs text-charcoal-500 dark:text-beige-300"
            >
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'saved'
                ? 'Saved'
                : saveStatus === 'error'
                ? 'Save failed'
                : 'Ready'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                portfolio?.isPublished
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                  : 'bg-beige-200 text-charcoal-600 dark:bg-navy-800 dark:text-beige-300'
              }`}
            >
              {portfolio?.isPublished ? 'Published' : 'Private Draft'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="avelora-btn-secondary px-3 py-1.5 text-xs"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Templates ({PORTFOLIO_TEMPLATES.length})
            </button>
            <button
              type="button"
              onClick={() => setFullScreenPreview(true)}
              className="avelora-btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full Screen
            </button>
            {portfolio?.isPublished ? (
              <>
                <Link
                  to={`/p/${portfolio.slug}`}
                  target="_blank"
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Public Site
                </Link>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handleUnpublish()}
                  className="avelora-btn-secondary px-3.5 py-1.5 text-xs"
                >
                  Unpublish
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setPublishConfirmOpen(true)}
                className="avelora-btn-primary px-4 py-1.5 text-xs"
              >
                <Globe className="h-3.5 w-3.5" />
                Publish Portfolio
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Tab Switcher */}
        <div className="mx-auto mt-2.5 grid max-w-md grid-cols-3 gap-1 rounded-xl bg-ivory-100 p-1 dark:bg-navy-800 lg:hidden">
          {(
            [
              ['structure', 'Structure'],
              ['editor', 'Editor'],
              ['preview', 'Preview'],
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

      {error && (
        <div className="mx-auto mt-4 max-w-[1440px] px-4">
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {error}
          </div>
        </div>
      )}

      {/* Three-Part Desktop Workspace */}
      <main
        id="main-content"
        className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 lg:grid-cols-12"
      >
        {/* LEFT PANEL: Website Structure */}
        <aside
          aria-label="Website structure navigation"
          className={`avelora-card h-fit p-3 lg:col-span-3 ${
            mobilePane === 'structure' ? 'block' : 'hidden lg:block'
          }`}
        >
          <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal-500 dark:text-beige-300">
            Website Structure
          </p>
          <nav className="space-y-1">
            {STRUCTURE_NAV.map((item) => {
              const Icon = item.icon;
              const badge = getBadge(item.id);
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

        {/* CENTER PANEL: Content Editor */}
        <section
          aria-label="Portfolio content editor"
          className={`avelora-card flex flex-col justify-between p-5 lg:col-span-4 ${
            mobilePane === 'editor' ? 'block' : 'hidden lg:flex'
          }`}
        >
          <PortfolioSectionEditor
            section={activeSection}
            slug={slug}
            isPublished={Boolean(portfolio?.isPublished)}
            profile={profile}
            customization={customization}
            onChangeSlug={setSlug}
            onChangeProfile={setProfile}
            onChangeCustomization={(patch) => setCustomization((c) => ({ ...c, ...patch }))}
            onOpenTemplateGallery={() => setGalleryOpen(true)}
            onJumpSection={setActiveSection}
          />

          <div className="mt-6 flex items-center justify-between border-t border-beige-200 pt-4 dark:border-navy-800">
            <button
              type="button"
              disabled={currentNavIdx <= 0}
              onClick={() => setActiveSection(STRUCTURE_NAV[currentNavIdx - 1].id)}
              className="avelora-btn-secondary px-3 py-1.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              type="button"
              disabled={currentNavIdx >= STRUCTURE_NAV.length - 1}
              onClick={() => setActiveSection(STRUCTURE_NAV[currentNavIdx + 1].id)}
              className="avelora-btn-primary px-3.5 py-1.5 text-xs"
            >
              Next Section <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: Live Website Preview */}
        <section
          aria-label="Live Portfolio Preview"
          className={`lg:col-span-5 ${mobilePane === 'preview' ? 'block' : 'hidden lg:block'}`}
        >
          <div className="avelora-card sticky top-32 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-beige-200 bg-ivory-50/80 px-4 py-2.5 text-xs dark:border-navy-800 dark:bg-navy-950/60">
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold">{activeMeta.name}</span>
                <span className="hidden text-[11px] text-charcoal-500 xl:inline">
                  ({activeMeta.category})
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    ['desktop', 'Desktop Preview', Monitor],
                    ['tablet', 'Tablet Preview', Tablet],
                    ['mobile', 'Mobile Preview', Smartphone],
                  ] as const
                ).map(([vp, label, Icon]) => (
                  <button
                    key={vp}
                    type="button"
                    aria-label={label}
                    onClick={() => setPreviewViewport(vp)}
                    className={`rounded-lg p-1.5 ${
                      previewViewport === vp
                        ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                        : 'border border-beige-200 bg-white text-charcoal-600 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}

                <span className="mx-0.5 h-4 w-px bg-beige-200 dark:bg-navy-700" />

                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 dark:border-navy-700"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[36px] text-center text-[11px] font-medium">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.1, Number((z + 0.1).toFixed(2))))}
                  className="rounded-lg border border-beige-200 p-1 hover:bg-ivory-100 dark:border-navy-700"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-auto bg-beige-100/60 p-4 dark:bg-navy-950/60">
              <div
                className={`mx-auto origin-top transition-all ${
                  previewViewport === 'mobile'
                    ? 'max-w-[390px]'
                    : previewViewport === 'tablet'
                    ? 'max-w-[768px]'
                    : 'max-w-full'
                }`}
                style={{ transform: zoom !== 1 ? `scale(${zoom})` : undefined }}
              >
                <PortfolioRenderer profile={profile} customization={customization} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <ConfirmDialog
        open={publishConfirmOpen}
        title="Publish Portfolio Publicly?"
        description={`Your portfolio will become publicly accessible at /p/${slug}. Private dashboard data, resumes, and unpublished drafts remain strictly private.`}
        confirmLabel="Approve & Publish"
        loading={publishing}
        onConfirm={() => void handlePublishApproved()}
        onCancel={() => setPublishConfirmOpen(false)}
      />

      <TemplateDiscoveryModal
        open={galleryOpen}
        mode="portfolio"
        selectedTemplateId={customization.templateId}
        profile={profile}
        onSelect={(tplId) => {
          const tpl = getPortfolioTemplateMeta(tplId);
          setCustomization((c) => ({
            ...c,
            templateId: tpl.id,
            accentColor: tpl.defaultAccent,
            backgroundStyle: tpl.defaultBackground,
            fontFamily: tpl.defaultFont,
          }));
        }}
        onClose={() => setGalleryOpen(false)}
      />

      {/* Full-Screen Preview Modal */}
      {fullScreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen portfolio preview"
          className="fixed inset-0 z-50 flex flex-col bg-navy-950/85 p-4 backdrop-blur-sm"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between rounded-t-2xl bg-white px-5 py-3 dark:bg-navy-900">
            <div>
              <h2 className="font-display text-sm font-semibold">{title}</h2>
              <p className="text-[11px] text-charcoal-500">
                {activeMeta.name} • /p/{slug}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFullScreenPreview(false)}
              aria-label="Close full-screen preview"
              className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mx-auto w-full max-w-6xl flex-1 overflow-auto rounded-b-2xl bg-beige-100/80 p-6 dark:bg-navy-950/80">
            <PortfolioRenderer profile={profile} customization={customization} />
          </div>
        </div>
      )}
    </div>
  );
};
