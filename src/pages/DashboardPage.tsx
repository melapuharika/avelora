import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AveloraLogo } from '@/components/brand/AveloraLogo';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  PortfolioThumbnail,
  ResumeThumbnail,
  TemplateDiscoveryModal,
} from '@/components/templates/TemplateDiscoveryModal';
import { ResumeDocument } from '@/components/resume/ResumeDocument';
import { PortfolioRenderer } from '@/components/portfolio/PortfolioRenderer';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/lib/api';
import type { PortfolioRecord, ResumeRecord, UserProfileData } from '@shared/types';
import {
  getPortfolioTemplateMeta,
  getResumeTemplateMeta,
  PORTFOLIO_TEMPLATES,
  RESUME_TEMPLATES,
} from '@/data/templates';

type SidebarView = 'overview' | 'resumes' | 'portfolios';

interface ProfileBreakdown {
  percentage: number;
  completed: string[];
  missing: string[];
}

function analyzeProfileCompletion(profile: UserProfileData | null): ProfileBreakdown {
  if (!profile) {
    return {
      percentage: 0,
      completed: [],
      missing: ['Personal Info', 'Summary', 'Education', 'Skills', 'Projects / Experience'],
    };
  }

  const checks: { label: string; weight: number; done: boolean }[] = [
    {
      label: 'Personal Info',
      weight: 25,
      done: Boolean(
        profile.personal.fullName.trim() &&
          profile.personal.professionalTitle.trim() &&
          profile.personal.email.trim()
      ),
    },
    {
      label: 'Professional Summary',
      weight: 15,
      done: Boolean(profile.summary.statement.trim() || profile.summary.targetRole.trim()),
    },
    {
      label: 'Education',
      weight: 20,
      done: profile.education.length > 0,
    },
    {
      label: 'Skills',
      weight: 20,
      done: Object.values(profile.skills).some((arr) => arr.length > 0),
    },
    {
      label: 'Projects / Experience',
      weight: 20,
      done: profile.projects.length > 0 || profile.experience.length > 0,
    },
  ];

  const percentage = checks.reduce((sum, c) => (c.done ? sum + c.weight : sum), 0);
  return {
    percentage,
    completed: checks.filter((c) => c.done).map((c) => c.label),
    missing: checks.filter((c) => !c.done).map((c) => c.label),
  };
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatName(raw?: string): string {
  if (!raw?.trim()) return 'Creator';
  return raw
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [portfolios, setPortfolios] = useState<PortfolioRecord[]>([]);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Navigation & UI state
  const [activeView, setActiveView] = useState<SidebarView>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Modals & previews
  const [galleryMode, setGalleryMode] = useState<'portfolio' | 'resume' | null>(null);
  const [previewResume, setPreviewResume] = useState<ResumeRecord | null>(null);
  const [previewPortfolio, setPreviewPortfolio] = useState<PortfolioRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [publishTarget, setPublishTarget] = useState<PortfolioRecord | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const [renameTarget, setRenameTarget] = useState<{
    type: 'resume' | 'portfolio';
    id: string;
    title: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'resume' | 'portfolio';
    id: string;
    title: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, rRes, pfRes, aiRes] = await Promise.all([
        api.profile.get(),
        api.resumes.list(),
        api.portfolios.list(),
        api.ai.status().catch(() => ({ available: false })),
      ]);
      setProfile(pRes.profile);
      setResumes(rRes.resumes);
      setPortfolios(pfRes.portfolios);
      setAiAvailable(aiRes.available);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const breakdown = useMemo(() => analyzeProfileCompletion(profile), [profile]);
  const displayName = formatName(user?.fullName);

  const filteredResumes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return resumes;
    return resumes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        getResumeTemplateMeta(r.templateId).name.toLowerCase().includes(q)
    );
  }, [resumes, searchQuery]);

  const filteredPortfolios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return portfolios;
    return portfolios.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        getPortfolioTemplateMeta(p.templateId).name.toLowerCase().includes(q)
    );
  }, [portfolios, searchQuery]);

  const recentActivity = useMemo(() => {
    const items = [
      ...resumes.map((r) => ({
        id: `res-${r.id}`,
        kind: 'Resume' as const,
        title: r.title,
        updatedAt: r.updatedAt,
        to: `/resume-builder?id=${r.id}`,
      })),
      ...portfolios.map((p) => ({
        id: `pf-${p.id}`,
        kind: 'Portfolio' as const,
        title: p.title,
        updatedAt: p.updatedAt,
        to: `/portfolio-builder?id=${p.id}`,
      })),
    ];
    return items
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }, [resumes, portfolios]);

  // Real notifications derived strictly from actual workspace state
  const realNotifications = useMemo(() => {
    const list: { id: string; text: string; to: string }[] = [];
    if (breakdown.missing.length > 0 && !loading) {
      list.push({
        id: 'profile-incomplete',
        text: `Profile ${breakdown.percentage}% complete — add ${breakdown.missing[0]}.`,
        to: '/questionnaire',
      });
    }
    const drafts = portfolios.filter((p) => !p.isPublished);
    if (drafts.length > 0) {
      list.push({
        id: 'portfolio-draft',
        text: `${drafts.length} portfolio draft${drafts.length > 1 ? 's' : ''} ready to preview or publish.`,
        to: `/portfolio-builder?id=${drafts[0].id}`,
      });
    }
    return list;
  }, [breakdown, portfolios, loading]);

  const openAiAssistant = (prompt?: string) => {
    window.dispatchEvent(new CustomEvent('avelora:open-ai', { detail: { prompt } }));
  };

  const handleCreateResume = async (templateId?: string) => {
    try {
      const title = `Resume ${resumes.length + 1}`;
      const res = await api.resumes.create({ title, templateId });
      navigate(`/resume-builder?id=${res.resume.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create resume.');
    }
  };

  const handleCreatePortfolio = async (templateId?: string) => {
    try {
      const title = `Portfolio ${portfolios.length + 1}`;
      const res = await api.portfolios.create({ title, templateId });
      navigate(`/portfolio-builder?id=${res.portfolio.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create portfolio.');
    }
  };

  const handleDuplicateResume = async (id: string) => {
    try {
      const res = await api.resumes.duplicate(id);
      setResumes((prev) => [res.resume, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to duplicate resume.');
    }
  };

  const handleDownloadResumePdf = async (r: ResumeRecord) => {
    setDownloadingId(r.id);
    try {
      const { downloadResumePdf } = await import('@/lib/pdfExport');
      const safeName = (r.content.personal.fullName || r.title || 'Avelora-Resume')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/^-+|-+$/g, '');
      await downloadResumePdf(r.content, r.customization, `${safeName}.pdf`);
    } catch {
      setError('Failed to generate PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleTogglePublish = async (p: PortfolioRecord, explicitApproval = false) => {
    if (!p.isPublished && !explicitApproval) {
      setPublishTarget(p);
      return;
    }
    setPublishingId(p.id);
    try {
      const res = await api.portfolios.update(p.id, {
        isPublished: !p.isPublished,
        explicitApproval,
      });
      setPortfolios((prev) => prev.map((x) => (x.id === res.portfolio.id ? res.portfolio : x)));
      setPublishTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update publishing status.');
    } finally {
      setPublishingId(null);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameTarget.title.trim()) return;
    try {
      if (renameTarget.type === 'resume') {
        const res = await api.resumes.update(renameTarget.id, { title: renameTarget.title.trim() });
        setResumes((prev) => prev.map((r) => (r.id === res.resume.id ? res.resume : r)));
      } else {
        const res = await api.portfolios.update(renameTarget.id, {
          title: renameTarget.title.trim(),
        });
        setPortfolios((prev) => prev.map((p) => (p.id === res.portfolio.id ? res.portfolio : p)));
      }
      setRenameTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rename failed.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'resume') {
        await api.resumes.delete(deleteTarget.id);
        setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      } else {
        await api.portfolios.delete(deleteTarget.id);
        setPortfolios((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const breadcrumbLabel =
    activeView === 'resumes'
      ? 'My Resumes'
      : activeView === 'portfolios'
      ? 'My Portfolios'
      : 'Overview';

  const sidebarNavContent = (onItemClick?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-3 py-4">
          <Link to="/" onClick={onItemClick}>
            <AveloraLogo size="sm" showWordmark={!sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 dark:text-beige-300 dark:hover:bg-navy-800 lg:inline-flex"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav aria-label="Dashboard navigation" className="mt-2 space-y-1 px-2">
          {(
            [
              {
                id: 'overview',
                label: 'Overview',
                icon: LayoutDashboard,
                action: () => setActiveView('overview'),
                active: activeView === 'overview',
              },
              {
                id: 'resumes',
                label: `My Resumes (${resumes.length})`,
                icon: FileText,
                action: () => setActiveView('resumes'),
                active: activeView === 'resumes',
              },
              {
                id: 'portfolios',
                label: `My Portfolios (${portfolios.length})`,
                icon: Globe,
                action: () => setActiveView('portfolios'),
                active: activeView === 'portfolios',
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onItemClick?.();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
                  item.active
                    ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                    : 'text-charcoal-600 hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setGalleryMode('portfolio');
              onItemClick?.();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-charcoal-600 transition-colors hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800"
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">Template Library</span>}
          </button>

          <Link
            to="/career-tools"
            onClick={onItemClick}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-charcoal-600 transition-colors hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800"
          >
            <Target className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">Career Tools</span>}
          </Link>

          <button
            type="button"
            onClick={() => {
              openAiAssistant();
              onItemClick?.();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-charcoal-600 transition-colors hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-lavender-600 dark:text-lavender-400" />
            {!sidebarCollapsed && <span className="truncate">Avelora AI</span>}
          </button>

          <Link
            to="/settings"
            onClick={onItemClick}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-charcoal-600 transition-colors hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800"
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">Account Settings</span>}
          </Link>
        </nav>
      </div>

      {/* Bottom User Profile */}
      <div className="border-t border-beige-200 p-3 dark:border-navy-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lavender-100 text-xs font-bold text-lavender-600 dark:bg-lavender-600/25 dark:text-lavender-400">
              {displayName.slice(0, 2).toUpperCase()}
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{displayName}</p>
                <p className="truncate text-[10px] text-charcoal-500 dark:text-beige-300">
                  {user?.email}
                </p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Log out"
              className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory-50 text-navy-900 dark:bg-navy-950 dark:text-ivory-50">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-beige-200 bg-white transition-all duration-200 dark:border-navy-800 dark:bg-navy-900 lg:block ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarNavContent()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-beige-200 bg-white dark:border-navy-800 dark:bg-navy-900">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-charcoal-500"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarNavContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-beige-200/80 bg-ivory-50/95 px-4 py-3 backdrop-blur-sm dark:border-navy-800 dark:bg-navy-950/95 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-navy-900 dark:border-navy-700 dark:bg-navy-900 dark:text-ivory-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <nav aria-label="Breadcrumb" className="text-xs text-charcoal-500 dark:text-beige-300">
                <span>Avelora</span>
                <span className="mx-1.5">/</span>
                <span>Dashboard</span>
                <span className="mx-1.5">/</span>
                <span className="font-semibold text-navy-900 dark:text-ivory-50">
                  {breadcrumbLabel}
                </span>
              </nav>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2.5 sm:max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-charcoal-500" />
                <input
                  type="search"
                  aria-label="Search resumes and portfolios"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search resumes or portfolios..."
                  className="avelora-input py-1.5 pl-8 text-xs"
                />
              </div>

              {/* Real Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Workspace notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-charcoal-600 hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200"
                >
                  <Bell className="h-4 w-4" />
                  {realNotifications.length > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-lavender-600" />
                  )}
                </button>
                {notifOpen && (
                  <div className="avelora-card absolute right-0 mt-2 w-72 p-3 text-xs shadow-card">
                    <p className="font-display font-semibold">Workspace Updates</p>
                    {realNotifications.length === 0 ? (
                      <p className="mt-2 text-charcoal-500">All workspace items are up to date.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {realNotifications.map((n) => (
                          <li key={n.id}>
                            <Link
                              to={n.to}
                              onClick={() => setNotifOpen(false)}
                              className="block rounded-lg bg-ivory-50 p-2 hover:bg-ivory-100 dark:bg-navy-800"
                            >
                              {n.text}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-charcoal-600 hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  aria-label="Open profile menu"
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-beige-200 bg-white px-2.5 text-xs font-semibold dark:border-navy-700 dark:bg-navy-900"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-[10px] text-ivory-50 dark:bg-ivory-50 dark:text-navy-900">
                    {displayName.slice(0, 2).toUpperCase()}
                  </span>
                </button>
                {profileMenuOpen && (
                  <div className="avelora-card absolute right-0 mt-2 w-48 p-2 text-xs shadow-card">
                    <Link
                      to="/questionnaire"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-ivory-100 dark:hover:bg-navy-800"
                    >
                      Edit Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-ivory-100 dark:hover:bg-navy-800"
                    >
                      Account Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => void logout()}
                      className="block w-full rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-7 sm:px-6 lg:px-8">
          {/* Hero Welcome & Career Profile Overview */}
          {activeView === 'overview' && (
            <section className="avelora-fade-in grid gap-6 lg:grid-cols-12">
              <div className="avelora-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
                <div>
                  <span className="avelora-pill">Career Command Center</span>
                  <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    {getTimeGreeting()}, {displayName}
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-charcoal-600 dark:text-beige-200/85">
                    Welcome back, {user?.fullName || displayName}. Craft accurate resumes, refine
                    your personal portfolio, and prepare for your next career milestone from one
                    unified profile.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleCreateResume()}
                    className="avelora-btn-primary"
                  >
                    <Plus className="h-4 w-4" />
                    Create Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreatePortfolio()}
                    className="avelora-btn-secondary"
                  >
                    <Globe className="h-4 w-4" />
                    Create Portfolio
                  </button>
                </div>
              </div>

              {/* Career Profile Overview */}
              <div className="avelora-card flex flex-col justify-between p-6 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-500 dark:text-beige-300">
                      <UserCheck className="h-4 w-4 text-lavender-600 dark:text-lavender-400" />
                      Career Profile
                    </span>
                    <span className="font-display text-xl font-bold text-lavender-600 dark:text-lavender-400">
                      {breakdown.percentage}%
                    </span>
                  </div>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-beige-200 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full bg-lavender-600 transition-all duration-500 dark:bg-lavender-400"
                      style={{ width: `${breakdown.percentage}%` }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-[11px]">
                    <div>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Completed ({breakdown.completed.length})
                      </p>
                      <ul className="mt-1 space-y-0.5 text-charcoal-600 dark:text-beige-300">
                        {breakdown.completed.length > 0 ? (
                          breakdown.completed.map((c) => <li key={c}>✓ {c}</li>)
                        ) : (
                          <li>None yet</li>
                        )}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400">
                        Missing ({breakdown.missing.length})
                      </p>
                      <ul className="mt-1 space-y-0.5 text-charcoal-600 dark:text-beige-300">
                        {breakdown.missing.length > 0 ? (
                          breakdown.missing.map((m) => <li key={m}>• {m}</li>)
                        ) : (
                          <li>All core sections complete</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                <Link
                  to="/questionnaire"
                  className="avelora-btn-secondary mt-4 w-full py-2 text-xs"
                >
                  {breakdown.percentage === 0 ? 'Start Profile Questionnaire' : 'Continue Profile'}
                </Link>
              </div>
            </section>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Quick Actions */}
          {activeView === 'overview' && (
            <section aria-label="Quick actions">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-charcoal-500 dark:text-beige-300">
                Quick Actions
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  {
                    label: 'Create Resume',
                    icon: FileText,
                    onClick: () => void handleCreateResume(),
                  },
                  {
                    label: 'Create Portfolio',
                    icon: Globe,
                    onClick: () => void handleCreatePortfolio(),
                  },
                  {
                    label: '100 Portfolio Templates',
                    icon: LayoutGrid,
                    onClick: () => setGalleryMode('portfolio'),
                  },
                  {
                    label: '30 Resume Templates',
                    icon: Layers,
                    onClick: () => setGalleryMode('resume'),
                  },
                  {
                    label: 'Complete Profile',
                    icon: UserCheck,
                    onClick: () => navigate('/questionnaire'),
                  },
                  {
                    label: 'Career Tools',
                    icon: Target,
                    onClick: () => navigate('/career-tools'),
                  },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      type="button"
                      onClick={act.onClick}
                      className="avelora-card avelora-card-hover flex flex-col items-start gap-2 p-3.5 text-left"
                    >
                      <Icon className="h-4 w-4 text-lavender-600 dark:text-lavender-400" />
                      <span className="text-xs font-semibold">{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Inline Rename Form */}
          {renameTarget && (
            <form
              onSubmit={handleRenameSubmit}
              className="avelora-card flex flex-wrap items-center gap-3 p-4"
            >
              <label htmlFor="rename-input" className="text-xs font-semibold">
                Rename {renameTarget.type}:
              </label>
              <input
                id="rename-input"
                type="text"
                value={renameTarget.title}
                onChange={(e) => setRenameTarget({ ...renameTarget, title: e.target.value })}
                className="avelora-input max-w-xs"
                autoFocus
              />
              <button type="submit" className="avelora-btn-primary px-4 py-2 text-xs">
                Save Name
              </button>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="avelora-btn-secondary px-4 py-2 text-xs"
              >
                Cancel
              </button>
            </form>
          )}

          {/* My Career Documents: Resumes */}
          {(activeView === 'overview' || activeView === 'resumes') && (
            <section aria-labelledby="my-resumes-heading">
              <div className="flex items-center justify-between">
                <h2 id="my-resumes-heading" className="font-display text-lg font-semibold">
                  My Resumes ({filteredResumes.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCreateResume()}
                  className="text-xs font-semibold text-lavender-600 hover:underline dark:text-lavender-400"
                >
                  + New Resume
                </button>
              </div>

              {loading ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="avelora-card space-y-3 p-5">
                      <div className="h-24 animate-pulse rounded-xl bg-beige-100 dark:bg-navy-800" />
                      <div className="h-4 w-1/2 animate-pulse rounded bg-beige-200 dark:bg-navy-800" />
                    </div>
                  ))}
                </div>
              ) : filteredResumes.length === 0 ? (
                <div className="avelora-card mt-4 p-8 text-center">
                  <FileText className="mx-auto h-8 w-8 text-charcoal-500/60" />
                  <p className="mt-2 text-sm font-medium">
                    {searchQuery ? 'No resumes match your search' : 'No resumes yet'}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                    Choose from 30 distinct resume templates and export selectable-text A4 PDFs.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCreateResume()}
                    className="avelora-btn-primary mt-4 text-xs"
                  >
                    Create Resume
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredResumes.map((r) => {
                    const tpl = getResumeTemplateMeta(r.templateId);
                    return (
                      <article
                        key={r.id}
                        className="avelora-card avelora-card-hover flex flex-col justify-between p-4"
                      >
                        <div>
                          <ResumeThumbnail tpl={tpl} />
                          <div className="mt-3 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={`/resume-builder?id=${r.id}`}
                                className="block truncate font-display text-sm font-semibold hover:text-lavender-600"
                              >
                                {r.title}
                              </Link>
                              <p className="mt-0.5 text-[11px] text-charcoal-500 dark:text-beige-300">
                                {tpl.name} • {new Date(r.updatedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-beige-200 pt-3 dark:border-navy-800">
                          <Link
                            to={`/resume-builder?id=${r.id}`}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPreviewResume(r)}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                          <button
                            type="button"
                            disabled={downloadingId === r.id}
                            onClick={() => void handleDownloadResumePdf(r)}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            <Download className="h-3 w-3" />
                            {downloadingId === r.id ? 'PDF...' : 'PDF'}
                          </button>
                          <div className="ml-auto flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setRenameTarget({ type: 'resume', id: r.id, title: r.title })
                              }
                              aria-label={`Rename ${r.title}`}
                              className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDuplicateResume(r.id)}
                              aria-label={`Duplicate ${r.title}`}
                              className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ type: 'resume', id: r.id, title: r.title })
                              }
                              aria-label={`Delete ${r.title}`}
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* My Career Documents: Portfolios */}
          {(activeView === 'overview' || activeView === 'portfolios') && (
            <section aria-labelledby="my-portfolios-heading">
              <div className="flex items-center justify-between">
                <h2 id="my-portfolios-heading" className="font-display text-lg font-semibold">
                  My Portfolios ({filteredPortfolios.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCreatePortfolio()}
                  className="text-xs font-semibold text-lavender-600 hover:underline dark:text-lavender-400"
                >
                  + New Portfolio
                </button>
              </div>

              {loading ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="avelora-card space-y-3 p-5">
                      <div className="h-24 animate-pulse rounded-xl bg-beige-100 dark:bg-navy-800" />
                      <div className="h-4 w-1/2 animate-pulse rounded bg-beige-200 dark:bg-navy-800" />
                    </div>
                  ))}
                </div>
              ) : filteredPortfolios.length === 0 ? (
                <div className="avelora-card mt-4 p-8 text-center">
                  <Globe className="mx-auto h-8 w-8 text-charcoal-500/60" />
                  <p className="mt-2 text-sm font-medium">
                    {searchQuery ? 'No portfolios match your search' : 'No portfolios yet'}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                    Pick from 100 portfolio designs and publish only when you approve.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCreatePortfolio()}
                    className="avelora-btn-primary mt-4 text-xs"
                  >
                    Create Portfolio
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPortfolios.map((p) => {
                    const tpl = getPortfolioTemplateMeta(p.templateId);
                    return (
                      <article
                        key={p.id}
                        className="avelora-card avelora-card-hover flex flex-col justify-between p-4"
                      >
                        <div>
                          <PortfolioThumbnail tpl={tpl} />
                          <div className="mt-3 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/portfolio-builder?id=${p.id}`}
                                  className="truncate font-display text-sm font-semibold hover:text-lavender-600"
                                >
                                  {p.title}
                                </Link>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    p.isPublished
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                      : 'bg-beige-200 text-charcoal-600 dark:bg-navy-800 dark:text-beige-300'
                                  }`}
                                >
                                  {p.isPublished ? 'Published' : 'Draft'}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-charcoal-500 dark:text-beige-300">
                                {tpl.name} • /p/{p.slug} •{' '}
                                {new Date(p.updatedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-beige-200 pt-3 dark:border-navy-800">
                          <Link
                            to={`/portfolio-builder?id=${p.id}`}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPreviewPortfolio(p)}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                          <button
                            type="button"
                            disabled={publishingId === p.id}
                            onClick={() => void handleTogglePublish(p)}
                            className="avelora-btn-secondary px-2.5 py-1.5 text-[11px]"
                          >
                            {p.isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                          {p.isPublished && (
                            <Link
                              to={`/p/${p.slug}`}
                              target="_blank"
                              aria-label={`View public site for ${p.title}`}
                              className="rounded-lg p-1.5 text-lavender-600 hover:bg-lavender-100/50 dark:text-lavender-400"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <div className="ml-auto flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setRenameTarget({ type: 'portfolio', id: p.id, title: p.title })
                              }
                              aria-label={`Rename ${p.title}`}
                              className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 dark:hover:bg-navy-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ type: 'portfolio', id: p.id, title: p.title })
                              }
                              aria-label={`Delete ${p.title}`}
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Career Development Overview & Avelora AI Widget */}
          {activeView === 'overview' && (
            <section className="grid gap-6 lg:grid-cols-12">
              {/* Career Development Overview */}
              <div className="avelora-card p-6 lg:col-span-7">
                <h2 className="font-display text-base font-semibold">
                  Career Development Overview
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-beige-200 bg-ivory-50/70 p-4 dark:border-navy-700 dark:bg-navy-800/50">
                    <p className="text-xs font-semibold text-charcoal-500 dark:text-beige-300">
                      Creation Status
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-lavender-600 dark:text-lavender-400" />
                        <span>{resumes.length} Resume(s) saved</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-lavender-600 dark:text-lavender-400" />
                        <span>
                          {portfolios.length} Portfolio(s) (
                          {portfolios.filter((p) => p.isPublished).length} published)
                        </span>
                      </li>
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        to="/career-tools?tab=analyzer"
                        className="text-[11px] font-semibold text-lavender-600 hover:underline dark:text-lavender-400"
                      >
                        Analyze Resume →
                      </Link>
                      <Link
                        to="/career-tools?tab=job-match"
                        className="text-[11px] font-semibold text-lavender-600 hover:underline dark:text-lavender-400"
                      >
                        Job Match →
                      </Link>
                    </div>
                  </div>

                  <div className="rounded-xl border border-beige-200 bg-ivory-50/70 p-4 dark:border-navy-700 dark:bg-navy-800/50">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-charcoal-500 dark:text-beige-300">
                      <Clock className="h-3.5 w-3.5" />
                      Recently Updated
                    </p>
                    {recentActivity.length === 0 ? (
                      <p className="mt-2 text-xs text-charcoal-500">
                        No recent documents yet. Create a resume or portfolio to begin.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {recentActivity.map((item) => (
                          <li key={item.id} className="flex items-center justify-between gap-2">
                            <Link to={item.to} className="truncate font-medium hover:text-lavender-600">
                              {item.kind}: {item.title}
                            </Link>
                            <span className="shrink-0 text-[10px] text-charcoal-500">
                              {new Date(item.updatedAt).toLocaleDateString()}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {breakdown.missing.length > 0 && (
                  <p className="mt-4 text-xs text-charcoal-600 dark:text-beige-300">
                    <strong>Recommended next step:</strong> Add{' '}
                    <Link to="/questionnaire" className="font-semibold text-lavender-600 underline">
                      {breakdown.missing.join(', ')}
                    </Link>{' '}
                    to your profile so every template stays complete.
                  </p>
                )}
              </div>

              {/* Avelora AI Integrated Card */}
              <div className="avelora-card flex flex-col justify-between bg-navy-900 p-6 text-ivory-50 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-400">
                      <Sparkles className="h-4 w-4" />
                      Avelora AI Assistant
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        aiAvailable
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-white/10 text-beige-200'
                      }`}
                    >
                      {aiAvailable ? 'Live AI Ready' : 'API Key Not Configured'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-beige-200">
                    {aiAvailable
                      ? 'Ask career questions or request phrasing suggestions in English or Telugu.'
                      : 'Live AI generation is unavailable until AI_API_KEY is configured on the server. Open the assistant for guided help.'}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  {[
                    {
                      label: 'Ask a career question',
                      prompt: 'What should I focus on to strengthen my career profile?',
                    },
                    {
                      label: 'Resume improvement suggestion',
                      prompt: 'How can I make my project descriptions clearer and more impactful?',
                    },
                    {
                      label: 'Portfolio assistance',
                      prompt: 'How should I organize my portfolio sections for recruiters?',
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => openAiAssistant(item.prompt)}
                      className="flex w-full items-center justify-between rounded-xl border border-navy-700 bg-navy-800/80 px-3.5 py-2 text-left text-xs font-medium text-ivory-50 transition-colors hover:bg-navy-800"
                    >
                      <span>{item.label}</span>
                      <ChevronLeft className="h-3.5 w-3.5 rotate-180 text-lavender-400" />
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type ?? 'item'}?`}
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Explicit Portfolio Publish Confirmation */}
      <ConfirmDialog
        open={Boolean(publishTarget)}
        title="Publish Portfolio Publicly?"
        description={`Your portfolio will become publicly accessible at /p/${publishTarget?.slug}. Private dashboard data, resumes, and unpublished drafts remain strictly private.`}
        confirmLabel="Approve & Publish"
        loading={Boolean(publishingId)}
        onConfirm={() => publishTarget && void handleTogglePublish(publishTarget, true)}
        onCancel={() => setPublishTarget(null)}
      />

      {/* Template Discovery Modal */}
      {galleryMode && (
        <TemplateDiscoveryModal
          open={Boolean(galleryMode)}
          mode={galleryMode}
          selectedTemplateId={
            galleryMode === 'portfolio' ? PORTFOLIO_TEMPLATES[0].id : RESUME_TEMPLATES[0].id
          }
          profile={profile ?? undefined}
          onSelect={(tplId) => {
            if (galleryMode === 'portfolio') {
              void handleCreatePortfolio(tplId);
            } else {
              void handleCreateResume(tplId);
            }
          }}
          onClose={() => setGalleryMode(null)}
        />
      )}

      {/* Resume Live Preview Modal */}
      {previewResume && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewResume.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
        >
          <div className="avelora-card flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-beige-200 px-5 py-3 dark:border-navy-800">
              <h3 className="font-display text-sm font-semibold">{previewResume.title}</h3>
              <div className="flex items-center gap-2">
                <Link
                  to={`/resume-builder?id=${previewResume.id}`}
                  className="avelora-btn-primary px-3 py-1.5 text-xs"
                >
                  Open in Studio
                </Link>
                <button
                  type="button"
                  onClick={() => setPreviewResume(null)}
                  aria-label="Close resume preview"
                  className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 justify-center overflow-auto bg-beige-100/70 p-4 dark:bg-navy-950/60">
              <ResumeDocument
                profile={previewResume.content}
                customization={previewResume.customization}
                zoom={0.74}
              />
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Live Preview Modal */}
      {previewPortfolio && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewPortfolio.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
        >
          <div className="avelora-card flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-beige-200 px-5 py-3 dark:border-navy-800">
              <h3 className="font-display text-sm font-semibold">{previewPortfolio.title}</h3>
              <div className="flex items-center gap-2">
                <Link
                  to={`/portfolio-builder?id=${previewPortfolio.id}`}
                  className="avelora-btn-primary px-3 py-1.5 text-xs"
                >
                  Open in Studio
                </Link>
                <button
                  type="button"
                  onClick={() => setPreviewPortfolio(null)}
                  aria-label="Close portfolio preview"
                  className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-beige-100/70 p-4 dark:bg-navy-950/60">
              <PortfolioRenderer
                profile={previewPortfolio.content}
                customization={previewPortfolio.customization}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
