import React from 'react';
import { ExternalLink, Github, Globe, Linkedin, Mail } from 'lucide-react';
import type {
  PortfolioCustomization,
  PortfolioSectionKey,
  UserProfileData,
} from '@shared/types';
import { getPortfolioTemplateMeta } from '@/data/portfolioTemplates';

interface PortfolioRendererProps {
  profile: UserProfileData;
  customization: PortfolioCustomization;
}

export const PORTFOLIO_SECTION_LABELS: Record<PortfolioSectionKey, string> = {
  hero: 'Hero',
  about: 'About Me',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  contact: 'Contact & Social Links',
};

const BG_STYLES: Record<PortfolioCustomization['backgroundStyle'], string> = {
  ivory: 'bg-ivory-50 text-navy-900',
  white: 'bg-white text-navy-900',
  beige: 'bg-beige-100 text-navy-900',
  navy: 'bg-navy-900 text-ivory-50',
  charcoal: 'bg-charcoal-800 text-ivory-50',
};

export const PortfolioRenderer: React.FC<PortfolioRendererProps> = ({
  profile,
  customization,
}) => {
  const meta = getPortfolioTemplateMeta(customization.templateId);
  const isDark =
    customization.backgroundStyle === 'navy' || customization.backgroundStyle === 'charcoal';
  const mutedText = isDark ? 'text-beige-200/85' : 'text-charcoal-600';
  const cardSurface = isDark ? 'border-white/15 bg-white/5' : 'border-beige-200 bg-white';
  const bandAlt = isDark ? 'bg-white/[0.03]' : 'bg-black/[0.025]';

  const radiusClass =
    meta.borderRadius === 'sharp'
      ? 'rounded-md'
      : meta.borderRadius === 'pill'
      ? 'rounded-3xl'
      : 'rounded-2xl';

  const visible = customization.sectionOrder.filter(
    (s) => !customization.hiddenSections.includes(s)
  );

  const allSkills = [
    ...profile.skills.programmingLanguages,
    ...profile.skills.frameworks,
    ...profile.skills.databases,
    ...profile.skills.developerTools,
    ...profile.skills.softwareApplications,
    ...profile.skills.technicalSkills,
    ...profile.skills.softSkills,
  ];

  const navItems = visible
    .filter((k) => k !== 'hero')
    .slice(0, 5)
    .map((k) => ({ id: k, label: PORTFOLIO_SECTION_LABELS[k].split(' ')[0] }));

  const isLeftRail = meta.navStyle === 'left-rail' || meta.layoutArchetype === 'sidebar-rail';
  const isTerminal = meta.layoutArchetype === 'terminal-dev';
  const isAcademic = meta.layoutArchetype === 'academic-cv';

  const renderTopNav = () => {
    if (meta.navStyle === 'none' || isLeftRail) return null;
    if (meta.navStyle === 'centered-monogram') {
      return (
        <nav className="mb-6 flex flex-col items-center gap-3 border-b border-current/10 pb-5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold"
            style={{ borderColor: customization.accentColor, color: customization.accentColor }}
          >
            {(profile.personal.fullName || 'A').slice(0, 2).toUpperCase()}
          </span>
          <div className="flex flex-wrap justify-center gap-5 text-xs font-medium opacity-80">
            {navItems.map((n) => (
              <a key={n.id} href={`#section-${n.id}`} className="hover:underline">
                {n.label}
              </a>
            ))}
          </div>
        </nav>
      );
    }

    return (
      <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-current/10 pb-4">
        <span className="text-sm font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
          {profile.personal.fullName || 'Portfolio'}
        </span>
        <div
          className={`flex flex-wrap items-center gap-2 text-xs ${
            meta.navStyle === 'top-pill'
              ? 'rounded-full border border-current/15 px-3 py-1'
              : 'gap-4'
          }`}
        >
          {navItems.map((n) => (
            <a key={n.id} href={`#section-${n.id}`} className="px-1.5 py-0.5 font-medium opacity-80 hover:underline">
              {n.label}
            </a>
          ))}
        </div>
      </nav>
    );
  };

  const renderProjects = () => {
    if (profile.projects.length === 0) return null;

    if (meta.projectLayout === 'timeline') {
      return (
        <div className="mt-5 space-y-5 border-l-2 pl-5" style={{ borderColor: customization.accentColor }}>
          {profile.projects.map((p) => (
            <article key={p.id} className="relative">
              <span
                className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white"
                style={{ backgroundColor: customization.accentColor }}
              />
              <h3 className="text-base font-semibold" style={{ fontFamily: meta.headingFont }}>
                {p.title}
              </h3>
              {p.description && <p className={`mt-1 text-xs ${mutedText}`}>{p.description}</p>}
              {p.technologies.length > 0 && (
                <p className="mt-1.5 text-[11px] font-medium opacity-80">
                  {p.technologies.join(' • ')}
                </p>
              )}
            </article>
          ))}
        </div>
      );
    }

    if (meta.projectLayout === 'list-editorial') {
      return (
        <div className="mt-4 divide-y divide-current/10">
          {profile.projects.map((p, idx) => (
            <article key={p.id} className="grid gap-3 py-4 sm:grid-cols-12">
              <div className="text-xs font-semibold opacity-50 sm:col-span-2">
                0{idx + 1}
              </div>
              <div className="sm:col-span-10">
                <h3 className="text-base font-semibold" style={{ fontFamily: meta.headingFont }}>
                  {p.title}
                </h3>
                {p.description && <p className={`mt-1 text-xs ${mutedText}`}>{p.description}</p>}
                {p.technologies.length > 0 && (
                  <p className="mt-2 text-[11px] font-medium opacity-75">
                    {p.technologies.join(' · ')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      );
    }

    const gridCols =
      meta.projectLayout === 'grid-3' || customization.projectCardStyle === 'compact'
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2';

    return (
      <div className={`mt-4 grid gap-4 ${gridCols}`}>
        {profile.projects.map((p, idx) => {
          const isLead =
            (meta.projectLayout === 'featured-lead' || meta.projectLayout === 'bento') && idx === 0;
          return (
            <article
              key={p.id}
              className={`border p-5 ${radiusClass} ${cardSurface} ${
                customization.projectCardStyle === 'elevated' ? 'shadow-soft' : ''
              } ${isLead ? 'sm:col-span-2' : ''}`}
            >
              {p.imageDataUrl && (
                <div className={`mb-3 h-36 w-full overflow-hidden bg-black/5 ${radiusClass}`}>
                  <img
                    src={p.imageDataUrl}
                    alt={p.title}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              <h3 className="text-base font-semibold" style={{ fontFamily: meta.headingFont }}>
                {p.title}
              </h3>
              {p.description && <p className={`mt-1.5 text-xs ${mutedText}`}>{p.description}</p>}
              {p.technologies.length > 0 && (
                <p className="mt-2 text-[11px] font-medium opacity-80">
                  {isTerminal ? `> ${p.technologies.join(' / ')}` : p.technologies.join(' • ')}
                </p>
              )}
              <div className="mt-3 flex gap-3 text-xs font-medium">
                {p.githubUrl && (
                  <a
                    href={p.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                    style={{ color: customization.accentColor }}
                  >
                    <Github className="h-3.5 w-3.5" /> Code
                  </a>
                )}
                {p.liveUrl && (
                  <a
                    href={p.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                    style={{ color: customization.accentColor }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Live
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  const renderSection = (key: PortfolioSectionKey, idx: number) => {
    const bandClass =
      meta.sectionVariant === 'alternating-bands' && idx % 2 === 1
        ? `${bandAlt} px-5 ${radiusClass}`
        : '';

    switch (key) {
      case 'hero': {
        const heroMode =
          customization.heroStyle !== 'centered' ? customization.heroStyle : meta.heroComposition;
        const isFullBanner = meta.heroComposition === 'full-banner';
        return (
          <section
            key={key}
            className={`py-10 ${
              isFullBanner ? `px-6 text-white ${radiusClass}` : ''
            } ${heroMode === 'centered' ? 'text-center' : 'text-left'}`}
            style={isFullBanner ? { backgroundColor: customization.accentColor } : undefined}
          >
            <div
              className={`flex flex-col gap-6 ${
                heroMode === 'split'
                  ? 'md:flex-row md:items-center md:justify-between'
                  : heroMode === 'centered'
                  ? 'items-center'
                  : ''
              }`}
            >
              <div className={meta.heroComposition === 'typographic' ? 'max-w-3xl' : 'max-w-2xl'}>
                {profile.personal.professionalTitle && (
                  <p
                    className="text-xs font-semibold uppercase tracking-widest"
                    style={{ color: isFullBanner ? '#EFEBF7' : customization.accentColor }}
                  >
                    {isTerminal ? `// ${profile.personal.professionalTitle}` : profile.personal.professionalTitle}
                  </p>
                )}
                <h1
                  className={`mt-2 font-bold tracking-tight ${
                    meta.heroComposition === 'typographic'
                      ? 'text-4xl sm:text-5xl'
                      : 'text-3xl sm:text-4xl'
                  }`}
                  style={{ fontFamily: meta.headingFont }}
                >
                  {profile.personal.fullName || 'Your Name'}
                </h1>
                {profile.summary.targetRole && (
                  <p className={`mt-2 text-sm font-medium ${isFullBanner ? 'text-white/85' : mutedText}`}>
                    Focused on {profile.summary.targetRole}
                  </p>
                )}
              </div>

              {customization.showPhoto && profile.personal.photoDataUrl && (
                <div className={`h-32 w-32 shrink-0 overflow-hidden border border-beige-200/40 bg-black/5 ${radiusClass}`}>
                  <img
                    src={profile.personal.photoDataUrl}
                    alt={profile.personal.fullName}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'about':
        if (!profile.summary.statement.trim()) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              {isAcademic ? 'Research & Biography' : 'About Me'}
            </h2>
            <p className={`mt-2.5 max-w-3xl text-sm leading-relaxed ${mutedText}`}>
              {profile.summary.statement}
            </p>
          </section>
        );

      case 'skills':
        if (allSkills.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              {isTerminal ? 'Tech Stack & Skills' : 'Skills'}
            </h2>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {allSkills.map((s) => (
                <span
                  key={s}
                  className={`border px-3 py-1 text-xs font-medium ${
                    meta.sectionVariant === 'compact-chips' ? 'rounded-full' : radiusClass
                  } ${cardSurface}`}
                >
                  {isTerminal ? `\`${s}\`` : s}
                </span>
              ))}
            </div>
          </section>
        );

      case 'projects':
        if (profile.projects.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              {isAcademic ? 'Selected Research & Projects' : 'Projects'}
            </h2>
            {renderProjects()}
          </section>
        );

      case 'experience':
        if (profile.experience.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              Experience
            </h2>
            <div className="mt-4 space-y-3.5">
              {profile.experience.map((exp) => (
                <div key={exp.id} className={`border p-4 ${radiusClass} ${cardSurface}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      {exp.role}
                      {exp.organization ? ` • ${exp.organization}` : ''}
                    </h3>
                    <span className={`text-xs ${mutedText}`}>
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                    </span>
                  </div>
                  {exp.highlights.length > 0 && (
                    <ul className={`mt-2 list-disc space-y-1 pl-4 text-xs ${mutedText}`}>
                      {exp.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'education':
        if (profile.education.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              Education
            </h2>
            <div className="mt-4 space-y-3">
              {profile.education.map((edu) => (
                <div key={edu.id} className={`border p-4 ${radiusClass} ${cardSurface}`}>
                  <p className="text-sm font-semibold">
                    {[edu.degree, edu.specialization].filter(Boolean).join(' in ')}
                  </p>
                  <p className={`text-xs ${mutedText}`}>
                    {edu.institution} • {[edu.startYear, edu.graduationYear].filter(Boolean).join(' – ')}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'certifications':
        if (profile.certifications.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              Certifications
            </h2>
            <ul className={`mt-3 space-y-1.5 text-sm ${mutedText}`}>
              {profile.certifications.map((c) => (
                <li key={c.id}>
                  <span className="font-medium">{c.name}</span>
                  {c.issuer ? ` — ${c.issuer}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );

      case 'achievements':
        if (profile.achievements.length === 0) return null;
        return (
          <section id={`section-${key}`} key={key} className={`py-7 ${bandClass}`}>
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
              {isAcademic ? 'Publications & Honors' : 'Achievements'}
            </h2>
            <ul className={`mt-3 space-y-1.5 text-sm ${mutedText}`}>
              {profile.achievements.map((a) => (
                <li key={a.id}>{a.title}</li>
              ))}
            </ul>
          </section>
        );

      case 'contact':
        return (
          <section id={`section-${key}`} key={key} className="py-7">
            <div className={`border p-6 ${radiusClass} ${cardSurface}`}>
              <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: meta.headingFont }}>
                Contact & Links
              </h2>
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium">
                {profile.personal.email && (
                  <a
                    href={`mailto:${profile.personal.email}`}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    {profile.personal.email}
                  </a>
                )}
                {profile.personal.linkedin && (
                  <a
                    href={profile.personal.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Linkedin className="h-4 w-4" />
                    LinkedIn
                  </a>
                )}
                {profile.personal.github && (
                  <a
                    href={profile.personal.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Github className="h-4 w-4" />
                    GitHub
                  </a>
                )}
                {profile.personal.website && (
                  <a
                    href={profile.personal.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Globe className="h-4 w-4" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <div
      className={`min-h-[600px] px-6 py-8 sm:px-10 ${radiusClass} ${
        BG_STYLES[customization.backgroundStyle]
      }`}
      style={{ fontFamily: customization.fontFamily }}
    >
      {isLeftRail ? (
        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-12">
          <aside className="md:col-span-3 md:border-r md:border-current/10 md:pr-5">
            <p className="text-sm font-bold" style={{ fontFamily: meta.headingFont }}>
              {profile.personal.fullName || 'Your Name'}
            </p>
            <p className={`mt-1 text-xs ${mutedText}`}>{meta.name}</p>
            <ul className="mt-5 space-y-2 text-xs font-medium opacity-80">
              {navItems.map((n) => (
                <li key={n.id}>
                  <a href={`#section-${n.id}`} className="hover:underline">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
          <div className="divide-y divide-current/10 md:col-span-9">
            {visible.map((s, idx) => renderSection(s, idx))}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-4xl">
          {renderTopNav()}
          <div className="divide-y divide-current/10">
            {visible.map((s, idx) => renderSection(s, idx))}
          </div>
        </div>
      )}
    </div>
  );
};
