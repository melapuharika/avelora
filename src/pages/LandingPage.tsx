import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe,
  Layers,
  LayoutGrid,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { TemplateDiscoveryModal } from '@/components/templates/TemplateDiscoveryModal';
import { PORTFOLIO_TEMPLATES, RESUME_TEMPLATES } from '@/data/templates';

const FAQS = [
  {
    q: 'Do I need design or coding skills to use Avelora?',
    a: 'No. Answer the guided questionnaire once, pick from 30 resume templates or 100 portfolio designs, and Avelora handles typography, spacing, alignment, and layout automatically.',
  },
  {
    q: 'Can freshers and students build a complete resume without work experience?',
    a: 'Yes. Avelora adapts to students and freshers by highlighting education, projects, internships, skills, certifications, and coursework without forcing empty experience sections.',
  },
  {
    q: 'Are exported PDFs selectable-text and Unicode-ready?',
    a: 'Yes. Avelora generates real A4 PDFs with embedded Unicode fonts supporting both English and Telugu, clean reading order, and consistent margins.',
  },
  {
    q: 'Does Avelora alter my uploaded profile or project photos?',
    a: 'Never. Uploaded images remain completely original—no AI retouching, filters, or background replacement. Images display proportionally with object-fit: contain.',
  },
  {
    q: 'Is my portfolio published automatically?',
    a: 'No. Your profile and resumes remain private by default. A portfolio only becomes publicly visible at its unique URL after you preview it and explicitly confirm publishing.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [previewMode, setPreviewMode] = useState<'resume' | 'portfolio'>('resume');
  const [galleryTab, setGalleryTab] = useState<'resume' | 'portfolio'>('portfolio');
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-ivory-50 text-navy-900 dark:bg-navy-950 dark:text-ivory-50">
      <Navbar />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-beige-200/80 bg-ivory-50 py-16 dark:border-navy-800 dark:bg-navy-950 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="avelora-fade-in lg:col-span-6">
              <div className="avelora-pill">
                <Sparkles className="h-3.5 w-3.5 text-lavender-600 dark:text-lavender-400" />
                <span>One profile. Multiple professional possibilities.</span>
              </div>

              <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-navy-900 dark:text-ivory-50 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Your Career Story, Beautifully Built.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-charcoal-600 dark:text-beige-200/90 sm:text-lg">
                Create professional resumes and personal portfolio websites in one place. Present
                your skills, showcase your work and build your professional identity — without
                design or coding experience.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/auth?mode=register&goal=resume"
                  className="avelora-btn-primary px-6 py-3 text-sm"
                >
                  Build My Resume
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/auth?mode=register&goal=portfolio"
                  className="avelora-btn-secondary px-6 py-3 text-sm"
                >
                  Create My Portfolio
                </Link>
                <Link
                  to="/auth?mode=register&goal=both"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-400/50 bg-lavender-100/70 px-5 py-3 text-sm font-medium text-navy-900 transition-colors hover:bg-lavender-200/70 dark:border-lavender-500/40 dark:bg-lavender-600/20 dark:text-ivory-50 dark:hover:bg-lavender-600/30"
                >
                  Create Both
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-charcoal-600 dark:text-beige-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lavender-600 dark:text-lavender-400" />
                  {RESUME_TEMPLATES.length} Resume Templates
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lavender-600 dark:text-lavender-400" />
                  {PORTFOLIO_TEMPLATES.length} Portfolio Designs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lavender-600 dark:text-lavender-400" />
                  English & Telugu A4 PDF
                </span>
              </div>
            </div>

            {/* Interactive Application Preview */}
            <div className="avelora-fade-in lg:col-span-6">
              <div className="avelora-card overflow-hidden p-4 sm:p-5">
                <div className="flex items-center justify-between border-b border-beige-200 pb-3 dark:border-navy-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('resume')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        previewMode === 'resume'
                          ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                          : 'text-charcoal-600 hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Resume Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('portfolio')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        previewMode === 'portfolio'
                          ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                          : 'text-charcoal-600 hover:bg-ivory-100 dark:text-beige-200 dark:hover:bg-navy-800'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Portfolio Preview
                    </button>
                  </div>
                  <span className="rounded-md bg-beige-100 px-2 py-0.5 text-[11px] font-medium text-charcoal-600 dark:bg-navy-800 dark:text-beige-200">
                    Sample Preview
                  </span>
                </div>

                {previewMode === 'resume' ? (
                  <div className="mt-4 rounded-xl border border-beige-200 bg-white p-6 text-navy-900 shadow-sm">
                    <div className="border-b border-navy-900/15 pb-3">
                      <h3 className="font-display text-lg font-bold text-navy-900">Ananya Rao</h3>
                      <p className="text-xs font-medium text-lavender-600">
                        Software Engineer • Hyderabad, India
                      </p>
                      <p className="mt-1 text-[11px] text-charcoal-600">
                        ananya.rao@example.com • github.com/ananyarao • linkedin.com/in/ananyarao
                      </p>
                    </div>

                    <div className="mt-3 space-y-3 text-xs">
                      <div>
                        <h4 className="font-semibold uppercase tracking-wider text-navy-900">
                          Summary
                        </h4>
                        <p className="mt-1 leading-relaxed text-charcoal-600">
                          Computer Science graduate focused on TypeScript, React, and accessible
                          web applications with clean API architecture.
                        </p>
                      </div>
                      <div>
                        <h4 className="font-semibold uppercase tracking-wider text-navy-900">
                          Projects
                        </h4>
                        <div className="mt-1">
                          <p className="font-medium text-navy-900">
                            CivicTrack — Local Issue Reporting Portal
                          </p>
                          <p className="text-charcoal-600">
                            Built REST endpoints, role-based views, and responsive forms using React,
                            TypeScript, and SQLite.
                          </p>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold uppercase tracking-wider text-navy-900">
                          Skills
                        </h4>
                        <p className="mt-1 text-charcoal-600">
                          TypeScript, React, Tailwind CSS, SQL, Git, Accessibility (WCAG)
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 overflow-hidden rounded-xl border border-beige-200 bg-navy-900 p-6 text-ivory-50">
                    <div className="flex items-center justify-between text-[11px] text-beige-300">
                      <span>avelora.app/p/ananya-rao</span>
                      <span className="rounded bg-lavender-500/20 px-2 py-0.5 text-lavender-200">
                        DevMatrix Core
                      </span>
                    </div>
                    <div className="mt-5">
                      <p className="text-xs uppercase tracking-widest text-lavender-400">
                        Software Engineer
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-ivory-50">
                        Ananya Rao
                      </h3>
                      <p className="mt-2 max-w-md text-xs leading-relaxed text-beige-200">
                        Designing reliable full-stack web applications with clear typography and
                        thoughtful user experience.
                      </p>
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-navy-700 bg-navy-800/80 p-3">
                        <p className="text-xs font-semibold text-ivory-50">CivicTrack Portal</p>
                        <p className="mt-1 text-[11px] text-beige-300">
                          React • TypeScript • SQLite
                        </p>
                      </div>
                      <div className="rounded-lg border border-navy-700 bg-navy-800/80 p-3">
                        <p className="text-xs font-semibold text-ivory-50">Campus Notes</p>
                        <p className="mt-1 text-[11px] text-beige-300">
                          Vite • Tailwind • Markdown
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                How Avelora Works
              </h2>
              <p className="mt-2 text-sm text-charcoal-600 dark:text-beige-200/80 sm:text-base">
                Complete your profile once and turn it into tailored resumes and a live portfolio.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Guided Profile Questionnaire',
                  desc: 'Answer clear, industry-adapted questions for your background. Freshers and students are never forced to fill irrelevant fields.',
                },
                {
                  step: '02',
                  title: 'Choose From 130+ Templates',
                  desc: 'Switch effortlessly between 30 resume layouts and 100 portfolio website designs. Customize fonts, colors, spacing, and section order.',
                },
                {
                  step: '03',
                  title: 'Export PDF & Publish Safely',
                  desc: 'Download selectable-text Unicode A4 PDFs, refine with Resume Analyzer and Job Match, and publish your portfolio only when you approve.',
                },
              ].map((item) => (
                <div key={item.step} className="avelora-card avelora-card-hover p-6">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-lavender-100 text-xs font-bold text-lavender-600 dark:bg-lavender-600/20 dark:text-lavender-400">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-600 dark:text-beige-200/80">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section className="border-y border-beige-200/80 bg-ivory-100/50 py-16 dark:border-navy-800 dark:bg-navy-900/40 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Built for Accuracy, Privacy, and Real-World Readiness
            </h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Layers,
                  title: 'One Profile, Multiple Outputs',
                  desc: 'Reuse your education, skills, projects, and experience across multiple resumes and portfolios.',
                },
                {
                  icon: FileText,
                  title: 'Selectable-Text Unicode PDFs',
                  desc: 'Export clean, multi-page A4 PDFs in English and Telugu that match your live preview.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Original Image Preservation',
                  desc: 'Uploaded photos stay completely untouched—no AI filters, face edits, or surprise cropping.',
                },
                {
                  icon: Target,
                  title: 'Resume Analyzer & Job Match',
                  desc: 'Inspect readability, grammar, missing sections, and keyword alignment without false ATS guarantees.',
                },
                {
                  icon: MessageSquare,
                  title: '10-Industry Interview Coach',
                  desc: 'Practice role-specific, technical, and HR questions with structured answer frameworks.',
                },
                {
                  icon: Sparkles,
                  title: 'Avelora AI (English & Telugu)',
                  desc: 'Context-aware writing help with Accept, Edit, and Reject controls—never fabricating credentials.',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="avelora-card avelora-card-hover p-6">
                    <Icon className="h-5 w-5 text-lavender-600 dark:text-lavender-400" />
                    <h3 className="mt-3 font-display text-base font-semibold">{feat.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-charcoal-600 dark:text-beige-200/80">
                      {feat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Template Gallery Preview */}
        <section id="templates" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Template Gallery
                </h2>
                <p className="mt-2 text-sm text-charcoal-600 dark:text-beige-200/80">
                  {PORTFOLIO_TEMPLATES.length} portfolio designs across 10 categories &{' '}
                  {RESUME_TEMPLATES.length} distinct resume layouts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl border border-beige-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900">
                  <button
                    type="button"
                    onClick={() => setGalleryTab('portfolio')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
                      galleryTab === 'portfolio'
                        ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                        : 'text-charcoal-600 dark:text-beige-200'
                    }`}
                  >
                    Portfolio ({PORTFOLIO_TEMPLATES.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryTab('resume')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
                      galleryTab === 'resume'
                        ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                        : 'text-charcoal-600 dark:text-beige-200'
                    }`}
                  >
                    Resume ({RESUME_TEMPLATES.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDiscoveryOpen(true)}
                  className="avelora-btn-primary px-4 py-2 text-xs"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Browse All {galleryTab === 'portfolio' ? PORTFOLIO_TEMPLATES.length : RESUME_TEMPLATES.length}
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {galleryTab === 'resume'
                ? RESUME_TEMPLATES.slice(0, 8).map((tpl) => (
                    <div key={tpl.id} className="avelora-card avelora-card-hover flex flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: tpl.defaultColor }}
                          />
                          <span className="rounded-md bg-beige-100 px-2 py-0.5 text-[11px] font-medium text-charcoal-600 dark:bg-navy-800 dark:text-beige-200">
                            {tpl.category}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-sm font-semibold">{tpl.name}</h3>
                        <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                          {tpl.tagline}
                        </p>
                      </div>
                      <Link
                        to="/auth?mode=register&goal=resume"
                        className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-lavender-600 hover:underline dark:text-lavender-400"
                      >
                        Use template <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ))
                : PORTFOLIO_TEMPLATES.filter((_, idx) => idx % 10 === 0)
                    .slice(0, 8)
                    .map((tpl) => (
                      <div key={tpl.id} className="avelora-card avelora-card-hover flex flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: tpl.defaultAccent }}
                            />
                            <span className="rounded-md bg-beige-100 px-2 py-0.5 text-[11px] font-medium text-charcoal-600 dark:bg-navy-800 dark:text-beige-200">
                              {tpl.category}
                            </span>
                          </div>
                          <h3 className="mt-3 font-display text-sm font-semibold">{tpl.name}</h3>
                          <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
                            {tpl.tagline}
                          </p>
                        </div>
                        <Link
                          to="/auth?mode=register&goal=portfolio"
                          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-lavender-600 hover:underline dark:text-lavender-400"
                        >
                          Use template <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    ))}
            </div>
          </div>
        </section>

        {/* Avelora AI Intro */}
        <section
          id="avelora-ai"
          className="border-y border-beige-200/80 bg-navy-900 py-16 text-ivory-50 dark:border-navy-800 sm:py-20"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender-500/20 px-3 py-1 text-xs font-medium text-lavender-200">
                <Sparkles className="h-3.5 w-3.5" />
                Avelora AI Assistant
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Thoughtful Career Guidance — Never Fabricated, Always Under Your Control
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-beige-200 sm:text-base">
                Available across every workspace in English and Telugu. Draft summaries, refine
                project descriptions, and explore role expectations. Every suggestion requires your
                explicit Accept, Edit, or Reject approval.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-navy-700 bg-navy-800/80 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-lavender-400">
                  Transparency Guarantee
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-beige-100">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lavender-400" />
                    <span>Never invents skills, degrees, or metrics.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lavender-400" />
                    <span>Accept, Edit, or Reject before any text changes.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lavender-400" />
                    <span>Clearly reports when an AI provider key is not configured.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="avelora-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-beige-200 px-5 py-3.5 text-sm leading-relaxed text-charcoal-600 dark:border-navy-800 dark:text-beige-200/80">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <TemplateDiscoveryModal
        open={discoveryOpen}
        mode={galleryTab}
        selectedTemplateId={
          galleryTab === 'portfolio' ? PORTFOLIO_TEMPLATES[0].id : RESUME_TEMPLATES[0].id
        }
        onSelect={() => {
          navigate(`/auth?mode=register&goal=${galleryTab}`);
        }}
        onClose={() => setDiscoveryOpen(false)}
      />
    </div>
  );
};
