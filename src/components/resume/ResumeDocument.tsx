import React from 'react';
import type {
  ResumeCustomization,
  ResumeSectionKey,
  UserProfileData,
} from '@shared/types';
import { getResumeTemplateMeta } from '@/data/resumeTemplates';

interface ResumeDocumentProps {
  profile: UserProfileData;
  customization: ResumeCustomization;
  zoom?: number;
}

const FONT_SIZE_MAP = {
  compact: 'text-[10.5px]',
  standard: 'text-[11.5px]',
  comfortable: 'text-[12.5px]',
};

const LINE_HEIGHT_MAP = {
  tight: 'leading-snug',
  normal: 'leading-normal',
  relaxed: 'leading-relaxed',
};

const SECTION_GAP_MAP = {
  compact: 'space-y-2.5',
  normal: 'space-y-3.5',
  spacious: 'space-y-5',
};

const MARGIN_MAP = {
  narrow: 'p-6',
  standard: 'p-9',
  wide: 'p-12',
};

export const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Experience & Internships',
  projects: 'Projects',
  education: 'Education',
  skills: 'Skills',
  certifications: 'Certifications',
  achievements: 'Achievements & Publications',
  interests: 'Interests',
  customSections: 'Additional Sections',
};

function hasSkills(profile: UserProfileData): boolean {
  return Object.values(profile.skills).some((arr) => arr.length > 0);
}

export const ResumeDocument: React.FC<ResumeDocumentProps> = ({
  profile,
  customization,
  zoom = 1,
}) => {
  const meta = getResumeTemplateMeta(customization.templateId);
  const { colorTheme, nameFont, headingFont, bodyFont, showPhoto } = customization;
  const isSidebarTemplate =
    meta.sidebarStyle === 'navy' ||
    meta.sidebarStyle === 'beige' ||
    meta.sidebarStyle === 'ivory' ||
    (customization.layout === 'two-column' && meta.recommendedLayout === 'two-column');

  const isDarkSidebar = meta.sidebarStyle === 'navy';
  const isBeigeSidebar = meta.sidebarStyle === 'beige';
  const isCorporateBand = meta.headerStyle === 'corporate-band';
  const isCreativeSplit = meta.headerStyle === 'split-tint';
  const isExecutive = meta.headerStyle === 'centered-double';
  const isElegantBw = meta.headerStyle === 'monochrome-editorial';

  const visibleOrder = customization.sectionOrder.filter(
    (k) => !customization.hiddenSections.includes(k)
  );

  const sidebarKeys: ResumeSectionKey[] = ['skills', 'certifications', 'interests'];
  const mainKeys = isSidebarTemplate
    ? visibleOrder.filter((k) => !sidebarKeys.includes(k))
    : visibleOrder;
  const sideKeys = isSidebarTemplate
    ? visibleOrder.filter((k) => sidebarKeys.includes(k))
    : [];

  const renderSectionContent = (key: ResumeSectionKey, onDark = false) => {
    const headingClass = `text-[11px] font-bold uppercase tracking-wider pb-1 mb-1.5 ${
      onDark ? 'text-ivory-50 border-b border-white/25' : 'border-b'
    }`;
    const headingStyle = onDark
      ? { fontFamily: headingFont }
      : { fontFamily: headingFont, color: isElegantBw ? '#111827' : colorTheme, borderColor: `${colorTheme}40` };

    const mutedText = onDark ? 'text-beige-200' : 'text-charcoal-600';

    switch (key) {
      case 'summary': {
        const text = profile.summary.statement.trim();
        if (!text) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.summary}
            </h2>
            <p className={mutedText}>{text}</p>
          </section>
        );
      }

      case 'experience': {
        if (profile.experience.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.experience}
            </h2>
            <div className="space-y-2.5">
              {profile.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">
                      {exp.role}
                      {exp.organization ? ` — ${exp.organization}` : ''}
                    </span>
                    <span className={`shrink-0 text-[10px] ${mutedText}`}>
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                    </span>
                  </div>
                  {exp.highlights.length > 0 && (
                    <ul className={`mt-1 list-disc pl-4 space-y-0.5 ${mutedText}`}>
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
      }

      case 'projects': {
        if (profile.projects.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.projects}
            </h2>
            <div className="space-y-2.5">
              {profile.projects.map((p) => (
                <div key={p.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{p.title}</span>
                    {p.technologies.length > 0 && (
                      <span className={`text-[10px] ${mutedText}`}>
                        {p.technologies.join(', ')}
                      </span>
                    )}
                  </div>
                  {p.description && <p className={`mt-0.5 ${mutedText}`}>{p.description}</p>}
                  {p.verifiedResults && (
                    <p className={`mt-0.5 text-[10.5px] font-medium ${onDark ? 'text-ivory-100' : 'text-navy-800'}`}>
                      Outcome: {p.verifiedResults}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'education': {
        if (profile.education.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.education}
            </h2>
            <div className="space-y-2">
              {profile.education.map((edu) => (
                <div key={edu.id} className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {[edu.degree, edu.specialization].filter(Boolean).join(' in ')}
                    </p>
                    <p className={mutedText}>
                      {edu.institution}
                      {edu.grade ? ` • ${edu.grade}` : ''}
                    </p>
                    {edu.coursework && (
                      <p className={`text-[10px] ${mutedText}`}>Coursework: {edu.coursework}</p>
                    )}
                  </div>
                  <span className={`shrink-0 text-[10px] ${mutedText}`}>
                    {[edu.startYear, edu.graduationYear].filter(Boolean).join(' – ')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'skills': {
        if (!hasSkills(profile)) return null;
        const groups: [string, string[]][] = [
          ['Languages', profile.skills.programmingLanguages],
          ['Frameworks', profile.skills.frameworks],
          ['Databases', profile.skills.databases],
          ['Tools', profile.skills.developerTools],
          ['Applications', profile.skills.softwareApplications],
          ['Technical', profile.skills.technicalSkills],
          ['Soft Skills', profile.skills.softSkills],
          ['Spoken', profile.skills.languages],
        ];
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.skills}
            </h2>
            <div className="space-y-1">
              {groups
                .filter(([, items]) => items.length > 0)
                .map(([label, items]) => (
                  <p key={label} className={mutedText}>
                    <span className={`font-semibold ${onDark ? 'text-ivory-50' : 'text-navy-900'}`}>
                      {label}:{' '}
                    </span>
                    {items.join(', ')}
                  </p>
                ))}
            </div>
          </section>
        );
      }

      case 'certifications': {
        if (profile.certifications.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.certifications}
            </h2>
            <ul className={`space-y-1 ${mutedText}`}>
              {profile.certifications.map((c) => (
                <li key={c.id}>
                  <span className={`font-medium ${onDark ? 'text-ivory-50' : 'text-navy-900'}`}>
                    {c.name}
                  </span>
                  {c.issuer ? ` — ${c.issuer}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );
      }

      case 'achievements': {
        if (profile.achievements.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.achievements}
            </h2>
            <ul className={`list-disc pl-4 space-y-1 ${mutedText}`}>
              {profile.achievements.map((a) => (
                <li key={a.id}>
                  <span className="font-medium">{a.title}</span>
                  {a.description ? ` — ${a.description}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );
      }

      case 'interests': {
        if (profile.interests.length === 0) return null;
        return (
          <section key={key}>
            <h2 className={headingClass} style={headingStyle}>
              {SECTION_LABELS.interests}
            </h2>
            <p className={mutedText}>{profile.interests.join(', ')}</p>
          </section>
        );
      }

      case 'customSections': {
        if (profile.customSections.length === 0) return null;
        return (
          <div key={key} className="space-y-2.5">
            {profile.customSections.map((cs) => (
              <section key={cs.id}>
                <h2 className={headingClass} style={headingStyle}>
                  {cs.title}
                </h2>
                <div className="space-y-1">
                  {cs.entries.map((entry) => (
                    <div key={entry.id}>
                      {entry.heading && <p className="font-semibold">{entry.heading}</p>}
                      {entry.description && <p className={mutedText}>{entry.description}</p>}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        );
      }
    }
  };

  const contactItems = [
    profile.personal.email,
    profile.personal.phone,
    profile.personal.location,
    profile.personal.linkedin,
    profile.personal.github,
    profile.personal.website,
  ].filter(Boolean);

  return (
    <div
      className="origin-top-left bg-white text-navy-900 shadow-card"
      style={{
        width: '794px', // A4 width at 96 DPI
        minHeight: '1123px', // A4 height at 96 DPI
        transform: `scale(${zoom})`,
        fontFamily: bodyFont,
        fontWeight: customization.fontWeight === 'medium' ? 500 : 400,
      }}
    >
      <div
        className={`${FONT_SIZE_MAP[customization.fontSize]} ${
          LINE_HEIGHT_MAP[customization.lineSpacing]
        }`}
      >
        {/* Header */}
        {isCorporateBand ? (
          <header
            className="px-9 py-6 text-white"
            style={{ backgroundColor: colorTheme }}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: nameFont }}>
                  {profile.personal.fullName || 'Your Name'}
                </h1>
                {profile.personal.professionalTitle && (
                  <p className="mt-0.5 text-sm text-white/90">
                    {profile.personal.professionalTitle}
                  </p>
                )}
                <p className="mt-2 text-[10.5px] text-white/80">{contactItems.join(' • ')}</p>
              </div>
              {showPhoto && profile.personal.photoDataUrl && (
                <img
                  src={profile.personal.photoDataUrl}
                  alt={profile.personal.fullName}
                  className="h-20 w-20 rounded-lg bg-white/10 object-contain"
                />
              )}
            </div>
          </header>
        ) : (
          <header
            className={`${MARGIN_MAP[customization.margins]} pb-4 ${
              isExecutive ? 'text-center border-b-2' : isCreativeSplit ? 'bg-lavender-100/60' : 'border-b'
            }`}
            style={{ borderColor: isElegantBw ? '#111827' : `${colorTheme}50` }}
          >
            <div
              className={`flex items-center gap-4 ${
                isExecutive ? 'flex-col' : 'justify-between'
              }`}
            >
              <div>
                <h1
                  className="text-2xl font-bold tracking-tight"
                  style={{
                    fontFamily: nameFont,
                    color: isElegantBw ? '#111827' : colorTheme,
                  }}
                >
                  {profile.personal.fullName || 'Your Name'}
                </h1>
                {profile.personal.professionalTitle && (
                  <p className="mt-0.5 text-sm font-medium text-charcoal-700">
                    {profile.personal.professionalTitle}
                  </p>
                )}
                <p className="mt-1.5 text-[10.5px] text-charcoal-600">
                  {contactItems.join(' • ')}
                </p>
              </div>
              {showPhoto && profile.personal.photoDataUrl && (
                <img
                  src={profile.personal.photoDataUrl}
                  alt={profile.personal.fullName}
                  className="h-20 w-20 shrink-0 rounded-lg border border-beige-200 object-contain"
                />
              )}
            </div>
          </header>
        )}

        {/* Body */}
        {isSidebarTemplate ? (
          <div className="grid min-h-[940px] grid-cols-12">
            <aside
              className={`col-span-4 p-7 ${SECTION_GAP_MAP[customization.sectionSpacing]} ${
                isDarkSidebar
                  ? 'bg-navy-900 text-ivory-50'
                  : isBeigeSidebar
                  ? 'bg-beige-100 text-navy-900'
                  : 'border-r border-beige-200 bg-ivory-50'
              }`}
            >
              {sideKeys.map((k) => renderSectionContent(k, isDarkSidebar))}
            </aside>
            <div className={`col-span-8 p-7 ${SECTION_GAP_MAP[customization.sectionSpacing]}`}>
              {mainKeys.map((k) => renderSectionContent(k, false))}
            </div>
          </div>
        ) : (
          <div
            className={`${MARGIN_MAP[customization.margins]} pt-5 ${
              SECTION_GAP_MAP[customization.sectionSpacing]
            }`}
          >
            {visibleOrder.map((k) => renderSectionContent(k, false))}
          </div>
        )}
      </div>
    </div>
  );
};
