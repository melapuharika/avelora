import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Globe, LayoutGrid, Monitor, Smartphone, Tablet } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TemplateDiscoveryModal } from '@/components/templates/TemplateDiscoveryModal';
import {
  PORTFOLIO_SECTION_LABELS,
  PortfolioRenderer,
} from '@/components/portfolio/PortfolioRenderer';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  COLOR_THEMES,
  createEmptyProfile,
  DEFAULT_PORTFOLIO_CUSTOMIZATION,
  FONT_OPTIONS,
  getPortfolioTemplateMeta,
  PORTFOLIO_TEMPLATES,
} from '@/data/templates';
import type {
  FontFamilyOption,
  PortfolioCustomization,
  PortfolioRecord,
  PortfolioSectionKey,
  UserProfileData,
} from '@shared/types';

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
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'templates' | 'style' | 'sections'>('templates');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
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

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...customization.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setCustomization((c) => ({ ...c, sectionOrder: next }));
  };

  const toggleSection = (key: PortfolioSectionKey) => {
    setCustomization((c) => ({
      ...c,
      hiddenSections: c.hiddenSections.includes(key)
        ? c.hiddenSections.filter((k) => k !== key)
        : [...c.hiddenSections, key],
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
        <Navbar user={user} onLogout={logout} />
        <div className="py-20 text-center text-sm text-charcoal-500">Loading Portfolio Builder...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      <div className="border-b border-beige-200 bg-white/90 px-4 py-3 dark:border-navy-800 dark:bg-navy-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              aria-label="Portfolio title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="avelora-input max-w-[200px] py-1.5 text-sm font-semibold"
            />
            <span className="text-xs text-charcoal-500 dark:text-beige-300">
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && 'Saved'}
              {saveStatus === 'error' && 'Save error'}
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
            <Link to="/questionnaire" className="avelora-btn-secondary px-3 py-1.5 text-xs">
              Edit Questionnaire
            </Link>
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
      </div>

      {error && (
        <div className="mx-auto mt-4 max-w-7xl px-4">
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {error}
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-12">
        <aside className="avelora-card h-fit p-4 lg:col-span-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-ivory-100 p-1 dark:bg-navy-800">
            {(
              [
                ['templates', 'Templates'],
                ['style', 'Customize'],
                ['sections', 'Sections'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`rounded-lg py-1.5 text-xs font-medium ${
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
                Browse All {PORTFOLIO_TEMPLATES.length} Portfolio Templates
              </button>
              <p className="text-[11px] text-charcoal-500 dark:text-beige-300">
                Active: <strong>{getPortfolioTemplateMeta(customization.templateId).name}</strong>{' '}
                ({getPortfolioTemplateMeta(customization.templateId).category})
              </p>
              <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {PORTFOLIO_TEMPLATES.slice(0, 12).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setCustomization((c) => ({
                        ...c,
                        templateId: tpl.id,
                        accentColor: tpl.defaultAccent,
                        backgroundStyle: tpl.defaultBackground,
                        fontFamily: tpl.defaultFont,
                      }))
                    }
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      customization.templateId === tpl.id
                        ? 'border-lavender-500 bg-lavender-100/50 dark:bg-lavender-600/20'
                        : 'border-beige-200 hover:bg-ivory-100 dark:border-navy-700 dark:hover:bg-navy-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-xs font-semibold">{tpl.name}</p>
                      <span className="text-[10px] text-charcoal-500 dark:text-beige-300">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-charcoal-600 dark:text-beige-300">
                      {tpl.tagline}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-medium">Public URL Slug</label>
                <div className="mt-1 flex items-center gap-1">
                  <span className="text-charcoal-500">/p/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) =>
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                    }
                    className="avelora-input text-xs"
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
                      onClick={() => setCustomization((p) => ({ ...p, accentColor: c.value }))}
                      className={`h-7 w-7 rounded-full border-2 ${
                        customization.accentColor === c.value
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
                  <label className="block font-medium">Font Family</label>
                  <select
                    value={customization.fontFamily}
                    onChange={(e) =>
                      setCustomization((p) => ({
                        ...p,
                        fontFamily: e.target.value as FontFamilyOption,
                      }))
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
                  <label className="block font-medium">Background</label>
                  <select
                    value={customization.backgroundStyle}
                    onChange={(e) =>
                      setCustomization((p) => ({
                        ...p,
                        backgroundStyle: e.target.value as PortfolioCustomization['backgroundStyle'],
                      }))
                    }
                    className="avelora-input mt-1 text-xs"
                  >
                    <option value="ivory">Warm Ivory</option>
                    <option value="white">Soft White</option>
                    <option value="beige">Warm Beige</option>
                    <option value="navy">Deep Navy</option>
                    <option value="charcoal">Subtle Charcoal</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium">Hero Layout</label>
                  <select
                    value={customization.heroStyle}
                    onChange={(e) =>
                      setCustomization((p) => ({
                        ...p,
                        heroStyle: e.target.value as PortfolioCustomization['heroStyle'],
                      }))
                    }
                    className="avelora-input mt-1 text-xs"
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
                      setCustomization((p) => ({
                        ...p,
                        projectCardStyle: e.target.value as PortfolioCustomization['projectCardStyle'],
                      }))
                    }
                    className="avelora-input mt-1 text-xs"
                  >
                    <option value="elevated">Elevated</option>
                    <option value="bordered">Bordered</option>
                    <option value="compact">Compact Grid</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={customization.showPhoto}
                  onChange={(e) =>
                    setCustomization((p) => ({ ...p, showPhoto: e.target.checked }))
                  }
                />
                <span>Show Profile Photo</span>
              </label>
            </div>
          )}

          {activeTab === 'sections' && (
            <div className="mt-4 space-y-2">
              {customization.sectionOrder.map((key, idx) => {
                const hidden = customization.hiddenSections.includes(key);
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-beige-200 px-3 py-2 text-xs dark:border-navy-700"
                  >
                    <span className={hidden ? 'line-through opacity-50' : 'font-medium'}>
                      {PORTFOLIO_SECTION_LABELS[key]}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === customization.sectionOrder.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="rounded p-1 hover:bg-ivory-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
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
          )}
        </aside>

        <section
          aria-label="Live Portfolio Preview"
          className="lg:col-span-8"
        >
          <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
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
                onClick={() => setPreviewViewport(vp)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium ${
                  previewViewport === vp
                    ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                    : 'border border-beige-200 bg-white text-charcoal-600 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div
            className={`mx-auto transition-all ${
              previewViewport === 'mobile'
                ? 'max-w-[390px]'
                : previewViewport === 'tablet'
                ? 'max-w-[768px]'
                : 'max-w-full'
            }`}
          >
            <PortfolioRenderer profile={profile} customization={customization} />
          </div>
        </section>
      </div>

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
    </div>
  );
};
