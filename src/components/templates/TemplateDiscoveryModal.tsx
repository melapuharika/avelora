import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Monitor,
  Search,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_TEMPLATES,
  type PortfolioTemplateMeta,
} from '@/data/portfolioTemplates';
import {
  RESUME_CATEGORIES,
  RESUME_TEMPLATES,
  type ResumeTemplateMeta,
} from '@/data/resumeTemplates';
import {
  createEmptyProfile,
  DEFAULT_PORTFOLIO_CUSTOMIZATION,
  DEFAULT_RESUME_CUSTOMIZATION,
} from '@/data/templates';
import { PortfolioRenderer } from '@/components/portfolio/PortfolioRenderer';
import { ResumeDocument } from '@/components/resume/ResumeDocument';
import type { UserProfileData } from '@shared/types';

interface TemplateDiscoveryModalProps {
  open: boolean;
  mode: 'portfolio' | 'resume';
  selectedTemplateId: string;
  profile?: UserProfileData;
  onSelect: (templateId: string) => void;
  onClose: () => void;
}

const PAGE_SIZE = 12;

function getSampleProfile(): UserProfileData {
  const p = createEmptyProfile('Ananya Rao', 'ananya.rao@example.com');
  p.personal.professionalTitle = 'Product & Full-Stack Engineer';
  p.personal.location = 'Hyderabad, India';
  p.summary.statement =
    'Designing reliable web applications and accessible digital experiences with clean typography and thoughtful architecture.';
  p.skills.programmingLanguages = ['TypeScript', 'Python', 'SQL'];
  p.skills.frameworks = ['React', 'Tailwind CSS', 'Hono'];
  p.projects = [
    {
      id: 'sample-1',
      title: 'CivicTrack Portal',
      description: 'Local issue reporting platform with role-based workflows and mobile forms.',
      technologies: ['React', 'TypeScript', 'SQLite'],
    },
    {
      id: 'sample-2',
      title: 'Lumen Design System',
      description: 'Accessible UI component library built with WCAG AA contrast tokens.',
      technologies: ['Tailwind CSS', 'Storybook', 'Vitest'],
    },
    {
      id: 'sample-3',
      title: 'Pulse Analytics',
      description: 'Lightweight telemetry dashboard for student engineering teams.',
      technologies: ['TypeScript', 'Workers', 'D1'],
    },
  ];
  p.education = [
    {
      id: 'edu-1',
      institution: 'JNTU Hyderabad',
      degree: 'B.Tech',
      specialization: 'Computer Science',
      startYear: '2021',
      graduationYear: '2025',
    },
  ];
  return p;
}

function readStoredList(key: string): string[] {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return [];
  }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredList(key: string, items: string[]) {
  if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
    window.localStorage.setItem(key, JSON.stringify(items));
  }
}

export const PortfolioThumbnail: React.FC<{ tpl: PortfolioTemplateMeta }> = ({ tpl }) => {
  const isDark = tpl.defaultBackground === 'navy' || tpl.defaultBackground === 'charcoal';
  const bg =
    tpl.defaultBackground === 'navy'
      ? '#0E1726'
      : tpl.defaultBackground === 'charcoal'
      ? '#1F2329'
      : tpl.defaultBackground === 'beige'
      ? '#F5EFE6'
      : tpl.defaultBackground === 'ivory'
      ? '#FDFBF7'
      : '#FFFFFF';
  const fg = isDark ? '#FDFBF7' : '#0E1726';

  return (
    <div
      className="relative h-28 w-full overflow-hidden rounded-xl border border-beige-200 p-2.5 dark:border-navy-700"
      style={{ backgroundColor: bg, color: fg }}
    >
      {tpl.navStyle === 'left-rail' ? (
        <div className="flex h-full gap-2">
          <div className="w-8 shrink-0 border-r border-current/15 pr-1.5">
            <div className="h-2 w-5 rounded" style={{ backgroundColor: tpl.defaultAccent }} />
            <div className="mt-2 space-y-1 opacity-40">
              <div className="h-1 w-full rounded bg-current" />
              <div className="h-1 w-4/5 rounded bg-current" />
              <div className="h-1 w-3/5 rounded bg-current" />
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 rounded bg-current opacity-80" />
            <div className="grid grid-cols-2 gap-1.5">
              <div className="h-10 rounded border border-current/15 bg-current/5" />
              <div className="h-10 rounded border border-current/15 bg-current/5" />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col justify-between">
          <div className="flex items-center justify-between border-b border-current/10 pb-1">
            <div className="h-1.5 w-8 rounded" style={{ backgroundColor: tpl.defaultAccent }} />
            <div className="flex gap-1 opacity-40">
              <div className="h-1 w-3 rounded bg-current" />
              <div className="h-1 w-3 rounded bg-current" />
            </div>
          </div>
          <div
            className={`my-1 ${
              tpl.heroComposition === 'centered'
                ? 'mx-auto w-2/3 text-center'
                : tpl.heroComposition === 'full-banner'
                ? 'rounded p-1.5 text-white'
                : 'w-3/4'
            }`}
            style={
              tpl.heroComposition === 'full-banner'
                ? { backgroundColor: tpl.defaultAccent }
                : undefined
            }
          >
            <div className="h-2 w-3/4 rounded bg-current opacity-85" />
            <div className="mt-1 h-1 w-1/2 rounded bg-current opacity-45" />
          </div>
          <div
            className={`grid gap-1.5 ${
              tpl.projectLayout === 'grid-3' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <div className="h-7 rounded border border-current/15 bg-current/5" />
            <div className="h-7 rounded border border-current/15 bg-current/5" />
            {tpl.projectLayout === 'grid-3' && (
              <div className="h-7 rounded border border-current/15 bg-current/5" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const ResumeThumbnail: React.FC<{ tpl: ResumeTemplateMeta }> = ({ tpl }) => {
  const isBand = tpl.headerStyle === 'corporate-band';
  const hasSidebar = tpl.sidebarStyle && tpl.sidebarStyle !== 'none';

  return (
    <div className="relative h-28 w-full overflow-hidden rounded-xl border border-beige-200 bg-white p-2 text-navy-900 dark:border-navy-700">
      {isBand ? (
        <div className="-mx-2 -mt-2 mb-2 px-2 py-2" style={{ backgroundColor: tpl.defaultColor }}>
          <div className="h-2 w-16 rounded bg-white/90" />
          <div className="mt-1 h-1 w-10 rounded bg-white/60" />
        </div>
      ) : (
        <div
          className={`mb-2 border-b pb-1.5 ${
            tpl.headerStyle === 'centered-double' ? 'flex flex-col items-center' : ''
          }`}
          style={{ borderColor: tpl.defaultColor }}
        >
          <div className="h-2 w-16 rounded" style={{ backgroundColor: tpl.defaultColor }} />
          <div className="mt-1 h-1 w-24 rounded bg-charcoal-500/30" />
        </div>
      )}

      {hasSidebar ? (
        <div className="grid h-16 grid-cols-12 gap-1.5">
          <div
            className="col-span-4 rounded p-1"
            style={{
              backgroundColor:
                tpl.sidebarStyle === 'navy'
                  ? '#152238'
                  : tpl.sidebarStyle === 'beige'
                  ? '#F5EFE6'
                  : '#FDFBF7',
            }}
          >
            <div className="h-1 w-full rounded bg-current opacity-30" />
            <div className="mt-1 h-1 w-3/4 rounded bg-current opacity-20" />
          </div>
          <div className="col-span-8 space-y-1.5">
            <div className="h-1.5 w-10 rounded" style={{ backgroundColor: tpl.defaultColor }} />
            <div className="h-1 w-full rounded bg-charcoal-500/20" />
            <div className="h-1 w-4/5 rounded bg-charcoal-500/20" />
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="h-1.5 w-12 rounded" style={{ backgroundColor: tpl.defaultColor }} />
          <div className="h-1 w-full rounded bg-charcoal-500/20" />
          <div className="h-1 w-5/6 rounded bg-charcoal-500/20" />
          <div className="mt-2 h-1.5 w-12 rounded" style={{ backgroundColor: tpl.defaultColor }} />
          <div className="h-1 w-4/5 rounded bg-charcoal-500/20" />
        </div>
      )}
    </div>
  );
};

export const TemplateDiscoveryModal: React.FC<TemplateDiscoveryModalProps> = ({
  open,
  mode,
  selectedTemplateId,
  profile,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'az'>('featured');
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const favKey = `avelora_fav_${mode}_templates`;
  const recentKey = `avelora_recent_${mode}_templates`;
  const [favorites, setFavorites] = useState<string[]>(() => readStoredList(favKey));
  const [recent, setRecent] = useState<string[]>(() => readStoredList(recentKey));

  const categories = mode === 'portfolio' ? PORTFOLIO_CATEGORIES : RESUME_CATEGORIES;
  const allTemplates = mode === 'portfolio' ? PORTFOLIO_TEMPLATES : RESUME_TEMPLATES;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allTemplates.filter((t) => {
      const matchesQuery =
        !q || t.name.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q);
      const matchesCat =
        category === 'All'
          ? true
          : category === 'Favorites'
          ? favorites.includes(t.id)
          : category === 'Recently Viewed'
          ? recent.includes(t.id)
          : t.category === category;
      return matchesQuery && matchesCat;
    });
    if (sortBy === 'az') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [allTemplates, search, category, favorites, recent, sortBy]);

  if (!open) return null;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(next);
    writeStoredList(favKey, next);
  };

  const openPreview = (id: string) => {
    setPreviewId(id);
    const nextRecent = [id, ...recent.filter((r) => r !== id)].slice(0, 12);
    setRecent(nextRecent);
    writeStoredList(recentKey, nextRecent);
  };

  const previewProfile =
    profile && (profile.personal.fullName || profile.projects.length > 0)
      ? profile
      : getSampleProfile();

  const previewPortfolioMeta =
    mode === 'portfolio' && previewId
      ? PORTFOLIO_TEMPLATES.find((t) => t.id === previewId) ?? null
      : null;
  const previewResumeMeta =
    mode === 'resume' && previewId
      ? RESUME_TEMPLATES.find((t) => t.id === previewId) ?? null
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${mode === 'portfolio' ? 'Portfolio' : 'Resume'} Template Gallery`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="avelora-card flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige-200 px-5 py-4 dark:border-navy-800">
          <div>
            <h2 className="font-display text-lg font-bold">
              {previewId
                ? `Live Preview: ${
                    previewPortfolioMeta?.name ?? previewResumeMeta?.name ?? 'Template'
                  }`
                : mode === 'portfolio'
                ? `Portfolio Template Library (${PORTFOLIO_TEMPLATES.length} Designs)`
                : `Resume Template Library (${RESUME_TEMPLATES.length} Designs)`}
            </h2>
            <p className="text-xs text-charcoal-500 dark:text-beige-300">
              {previewId
                ? 'Inspect layout and responsiveness before applying.'
                : 'Search, filter by category, favorite designs, or preview live.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {previewId && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewId(null)}
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  ← Back to Gallery
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(previewId);
                    onClose();
                  }}
                  className="avelora-btn-primary px-4 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" /> Select Template
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close template gallery"
              className="rounded-xl p-2 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {previewId ? (
          <div className="flex-1 overflow-auto bg-beige-100/60 p-4 dark:bg-navy-950/60 sm:p-6">
            {mode === 'portfolio' && previewPortfolioMeta && (
              <>
                <div className="mb-4 flex justify-center gap-2">
                  {(
                    [
                      ['desktop', 'Desktop', Monitor],
                      ['tablet', 'Tablet', Tablet],
                      ['mobile', 'Mobile', Smartphone],
                    ] as const
                  ).map(([vp, label, Icon]) => (
                    <button
                      key={vp}
                      type="button"
                      onClick={() => setViewport(vp)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                        viewport === vp
                          ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                          : 'border border-beige-300 bg-white text-charcoal-600 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
                <div
                  className={`mx-auto transition-all ${
                    viewport === 'mobile'
                      ? 'max-w-[390px]'
                      : viewport === 'tablet'
                      ? 'max-w-[768px]'
                      : 'max-w-5xl'
                  }`}
                >
                  <PortfolioRenderer
                    profile={previewProfile}
                    customization={{
                      ...DEFAULT_PORTFOLIO_CUSTOMIZATION,
                      templateId: previewPortfolioMeta.id,
                      accentColor: previewPortfolioMeta.defaultAccent,
                      backgroundStyle: previewPortfolioMeta.defaultBackground,
                      fontFamily: previewPortfolioMeta.defaultFont,
                      heroStyle:
                        previewPortfolioMeta.heroComposition === 'split'
                          ? 'split'
                          : previewPortfolioMeta.heroComposition === 'minimal'
                          ? 'minimal'
                          : 'centered',
                    }}
                  />
                </div>
              </>
            )}

            {mode === 'resume' && previewResumeMeta && (
              <div className="flex justify-center overflow-auto">
                <ResumeDocument
                  profile={previewProfile}
                  customization={{
                    ...DEFAULT_RESUME_CUSTOMIZATION,
                    templateId: previewResumeMeta.id,
                    colorTheme: previewResumeMeta.defaultColor,
                    headingFont: previewResumeMeta.defaultHeadingFont,
                    bodyFont: previewResumeMeta.defaultBodyFont,
                    layout: previewResumeMeta.recommendedLayout,
                  }}
                  zoom={0.78}
                />
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Search & Filters */}
            <div className="space-y-3 border-b border-beige-200 bg-ivory-50/70 px-5 py-3.5 dark:border-navy-800 dark:bg-navy-950/50">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-charcoal-500" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search templates by name or style..."
                    className="avelora-input pl-9 py-2 text-xs"
                  />
                </div>
                <select
                  aria-label="Sort templates"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'featured' | 'az')}
                  className="avelora-input w-auto py-2 text-xs"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="az">Sort: A – Z</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All', 'Favorites', 'Recently Viewed', ...categories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                      category === cat
                        ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                        : 'border border-beige-200 bg-white text-charcoal-600 hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200'
                    }`}
                  >
                    {cat === 'Favorites' && <Heart className="h-3 w-3" />}
                    {cat === 'Recently Viewed' && <Clock className="h-3 w-3" />}
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {pageItems.length === 0 ? (
                <div className="py-16 text-center text-sm text-charcoal-500">
                  No templates match your current filter. Try clearing your search.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pageItems.map((tpl) => {
                    const isSelected = tpl.id === selectedTemplateId;
                    const isFav = favorites.includes(tpl.id);
                    return (
                      <div
                        key={tpl.id}
                        className={`avelora-card avelora-card-hover flex flex-col justify-between p-3.5 ${
                          isSelected ? 'ring-2 ring-lavender-500' : ''
                        }`}
                      >
                        <div>
                          {mode === 'portfolio' ? (
                            <PortfolioThumbnail tpl={tpl as PortfolioTemplateMeta} />
                          ) : (
                            <ResumeThumbnail tpl={tpl as ResumeTemplateMeta} />
                          )}
                          <div className="mt-3 flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display text-xs font-semibold">{tpl.name}</h3>
                              <span className="text-[10px] font-medium text-lavender-600 dark:text-lavender-400">
                                {tpl.category}
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={isFav ? `Unfavorite ${tpl.name}` : `Favorite ${tpl.name}`}
                              onClick={() => toggleFavorite(tpl.id)}
                              className="rounded-lg p-1 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${
                                  isFav ? 'fill-red-500 text-red-500' : ''
                                }`}
                              />
                            </button>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-charcoal-600 dark:text-beige-300">
                            {tpl.tagline}
                          </p>
                        </div>

                        <div className="mt-3 flex gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => openPreview(tpl.id)}
                            className="avelora-btn-secondary flex-1 px-2.5 py-1.5 text-[11px]"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(tpl.id);
                              onClose();
                            }}
                            className="avelora-btn-primary flex-1 px-2.5 py-1.5 text-[11px]"
                          >
                            {isSelected ? 'Selected' : 'Use'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-beige-200 px-5 py-3 text-xs dark:border-navy-800">
              <span className="text-charcoal-500 dark:text-beige-300">
                Showing {pageItems.length} of {filtered.length} templates (Page {safePage} of{' '}
                {totalPages})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
