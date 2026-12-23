import 'regenerator-runtime/runtime';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { ResumeCustomization, ResumeSectionKey, UserProfileData } from '@shared/types';
import { SECTION_LABELS } from '@/components/resume/ResumeDocument';
import { getResumeTemplateMeta } from '@/data/resumeTemplates';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

const TELUGU_REGEX = /([\u0C00-\u0C7F]+)/g;

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 6 ? clean : '152238', 16);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

async function loadFontBytes(filename: string): Promise<Uint8Array> {
  const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
  if (isNode) {
    const { readFile } = await import('node:fs/promises');
    const path = await import('node:path');
    const fullPath = path.resolve(process.cwd(), 'public', 'fonts', filename);
    return new Uint8Array(await readFile(fullPath));
  }
  const res = await fetch(`/fonts/${filename}`);
  if (!res.ok) throw new Error(`Failed to load font /fonts/${filename}`);
  return new Uint8Array(await res.arrayBuffer());
}

function normalizeControlChars(text: string): string {
  // Preserve all printable Unicode (including Telugu, accents, symbols); only normalize control/newline chars
  return text.replace(/[\r\n\t]+/g, ' ').trim();
}

function segmentByScript(text: string): { text: string; isTelugu: boolean }[] {
  const parts = text.split(TELUGU_REGEX).filter((p) => p.length > 0);
  return parts.map((p) => ({
    text: p,
    isTelugu: /[\u0C00-\u0C7F]/.test(p),
  }));
}

function measureMixedWidth(
  text: string,
  latinFont: PDFFont,
  teluguFont: PDFFont,
  fontSize: number
): number {
  let width = 0;
  for (const seg of segmentByScript(text)) {
    const font = seg.isTelugu ? teluguFont : latinFont;
    width += font.widthOfTextAtSize(seg.text, fontSize);
  }
  return width;
}

function wrapMixedLines(
  text: string,
  latinFont: PDFFont,
  teluguFont: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const cleaned = normalizeControlChars(text);
  if (!cleaned) return [];
  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureMixedWidth(candidate, latinFont, teluguFont, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawMixedText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  latinFont: PDFFont,
  teluguFont: PDFFont,
  color: ReturnType<typeof rgb>
) {
  let cursorX = x;
  for (const seg of segmentByScript(text)) {
    const font = seg.isTelugu ? teluguFont : latinFont;
    page.drawText(seg.text, { x: cursorX, y, size, font, color });
    cursorX += font.widthOfTextAtSize(seg.text, size);
  }
}

export async function generateResumePdfBytes(
  profile: UserProfileData,
  customization: ResumeCustomization
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const [regularBytes, boldBytes, teluguBytes] = await Promise.all([
    loadFontBytes('NotoSans-Regular.ttf'),
    loadFontBytes('NotoSans-Bold.ttf'),
    loadFontBytes('NotoSansTelugu-Regular.ttf'),
  ]);

  const regularFont = await pdfDoc.embedFont(regularBytes, { subset: true });
  const boldFont = await pdfDoc.embedFont(boldBytes, { subset: true });
  const teluguFont = await pdfDoc.embedFont(teluguBytes, { subset: true });

  const margin =
    customization.margins === 'narrow' ? 36 : customization.margins === 'wide' ? 58 : 46;
  const baseFontSize =
    customization.fontSize === 'compact' ? 9.5 : customization.fontSize === 'comfortable' ? 11 : 10;
  const lineHeight =
    baseFontSize *
    (customization.lineSpacing === 'tight' ? 1.3 : customization.lineSpacing === 'relaxed' ? 1.6 : 1.45);
  const sectionGap =
    customization.sectionSpacing === 'compact' ? 4 : customization.sectionSpacing === 'spacious' ? 10 : 6;

  const meta = getResumeTemplateMeta(customization.templateId);
  const isElegantBw = meta.headerStyle === 'monochrome-editorial';
  const isCorporateBand = meta.headerStyle === 'corporate-band';
  const isExecutive = meta.headerStyle === 'centered-double';
  const isSidebarTemplate =
    meta.sidebarStyle === 'navy' ||
    meta.sidebarStyle === 'beige' ||
    meta.sidebarStyle === 'ivory' ||
    (customization.layout === 'two-column' && meta.recommendedLayout === 'two-column');
  const isDarkSidebar = meta.sidebarStyle === 'navy';
  const isBeigeSidebar = meta.sidebarStyle === 'beige';

  const accentColor = isElegantBw
    ? rgb(0.07, 0.09, 0.12)
    : hexToRgb(customization.colorTheme || '#152238');
  const textDark = rgb(0.06, 0.09, 0.15);
  const textMuted = rgb(0.28, 0.31, 0.36);
  const white = rgb(1, 1, 1);

  let page: PDFPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let cursorY = A4_HEIGHT - margin;

  const fullName = normalizeControlChars(profile.personal.fullName || 'Your Name');
  const contacts = [
    profile.personal.email,
    profile.personal.phone,
    profile.personal.location,
    profile.personal.linkedin,
    profile.personal.github,
    profile.personal.website,
  ].filter(Boolean) as string[];

  const drawPhotoIfEnabled = async (xRight: number, yTop: number) => {
    if (!customization.showPhoto || !profile.personal.photoDataUrl) return;
    try {
      const dataUrl = profile.personal.photoDataUrl;
      const base64 = dataUrl.split(',')[1];
      if (!base64) return;
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = dataUrl.includes('image/png')
        ? await pdfDoc.embedPng(bytes)
        : await pdfDoc.embedJpg(bytes);
      const dims = image.scaleToFit(54, 54);
      page.drawImage(image, {
        x: xRight - dims.width,
        y: yTop - dims.height + 12,
        width: dims.width,
        height: dims.height,
      });
    } catch {
      // Skip unsupported image formats gracefully
    }
  };

  if (isCorporateBand) {
    const bandHeight = 96;
    page.drawRectangle({
      x: 0,
      y: A4_HEIGHT - bandHeight,
      width: A4_WIDTH,
      height: bandHeight,
      color: accentColor,
    });
    cursorY = A4_HEIGHT - 34;
    await drawPhotoIfEnabled(A4_WIDTH - margin, cursorY);
    drawMixedText(page, fullName, margin, cursorY, 19, boldFont, teluguFont, white);
    cursorY -= 18;
    if (profile.personal.professionalTitle) {
      drawMixedText(
        page,
        normalizeControlChars(profile.personal.professionalTitle),
        margin,
        cursorY,
        11,
        regularFont,
        teluguFont,
        rgb(0.92, 0.94, 0.98)
      );
      cursorY -= 15;
    }
    if (contacts.length > 0) {
      const contactLines = wrapMixedLines(
        contacts.join(' | '),
        regularFont,
        teluguFont,
        8.5,
        A4_WIDTH - margin * 2 - 64
      );
      for (const line of contactLines) {
        drawMixedText(page, line, margin, cursorY, 8.5, regularFont, teluguFont, rgb(0.85, 0.88, 0.94));
        cursorY -= 11;
      }
    }
    cursorY = A4_HEIGHT - bandHeight - 20;
  } else {
    await drawPhotoIfEnabled(A4_WIDTH - margin, cursorY);
    const nameWidth = measureMixedWidth(fullName, boldFont, teluguFont, 19);
    const nameX = isExecutive ? Math.max(margin, (A4_WIDTH - nameWidth) / 2) : margin;
    drawMixedText(page, fullName, nameX, cursorY, 19, boldFont, teluguFont, accentColor);
    cursorY -= 20;

    if (profile.personal.professionalTitle) {
      const titleText = normalizeControlChars(profile.personal.professionalTitle);
      const titleW = measureMixedWidth(titleText, boldFont, teluguFont, 11);
      drawMixedText(
        page,
        titleText,
        isExecutive ? Math.max(margin, (A4_WIDTH - titleW) / 2) : margin,
        cursorY,
        11,
        boldFont,
        teluguFont,
        textDark
      );
      cursorY -= 15;
    }

    if (contacts.length > 0) {
      const contactLines = wrapMixedLines(
        contacts.join(' | '),
        regularFont,
        teluguFont,
        9,
        A4_WIDTH - margin * 2 - 60
      );
      for (const line of contactLines) {
        const lw = measureMixedWidth(line, regularFont, teluguFont, 9);
        drawMixedText(
          page,
          line,
          isExecutive ? Math.max(margin, (A4_WIDTH - lw) / 2) : margin,
          cursorY,
          9,
          regularFont,
          teluguFont,
          textMuted
        );
        cursorY -= 12;
      }
    }

    cursorY -= 4;
    page.drawLine({
      start: { x: margin, y: cursorY },
      end: { x: A4_WIDTH - margin, y: cursorY },
      thickness: isExecutive ? 1.5 : 1,
      color: accentColor,
    });
    if (isExecutive) {
      page.drawLine({
        start: { x: margin, y: cursorY - 3 },
        end: { x: A4_WIDTH - margin, y: cursorY - 3 },
        thickness: 0.5,
        color: accentColor,
      });
    }
    cursorY -= 16;
  }

  const headerBottomY = cursorY;

  const renderSectionToColumn = (
    key: ResumeSectionKey,
    colX: number,
    colWidth: number,
    state: { page: PDFPage; y: number; allowNewPage: boolean },
    onDark = false
  ) => {
    const headingColor = onDark ? white : accentColor;
    const bodyDark = onDark ? white : textDark;
    const bodyMuted = onDark ? rgb(0.84, 0.87, 0.92) : textMuted;
    const ruleColor = onDark ? rgb(0.4, 0.48, 0.6) : rgb(0.82, 0.8, 0.75);

    const ensureSpace = (needed: number) => {
      if (state.y - needed < margin + 18) {
        if (!state.allowNewPage) return false;
        state.page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
        state.y = A4_HEIGHT - margin;
      }
      return true;
    };

    const drawHeading = (title: string) => {
      if (!ensureSpace(24)) return false;
      state.y -= sectionGap;
      drawMixedText(
        state.page,
        normalizeControlChars(title.toUpperCase()),
        colX,
        state.y,
        9.5,
        boldFont,
        teluguFont,
        headingColor
      );
      state.y -= 5;
      state.page.drawLine({
        start: { x: colX, y: state.y },
        end: { x: colX + colWidth, y: state.y },
        thickness: 0.5,
        color: ruleColor,
      });
      state.y -= 12;
      return true;
    };

    const drawText = (
      text: string,
      font: PDFFont,
      size: number,
      color: ReturnType<typeof rgb>,
      indent = 0
    ) => {
      const lines = wrapMixedLines(text, font, teluguFont, size, colWidth - indent);
      for (const line of lines) {
        if (!ensureSpace(lineHeight)) return;
        drawMixedText(state.page, line, colX + indent, state.y, size, font, teluguFont, color);
        state.y -= lineHeight;
      }
    };

    switch (key) {
      case 'summary':
        if (profile.summary.statement.trim() && drawHeading(SECTION_LABELS.summary)) {
          drawText(profile.summary.statement, regularFont, baseFontSize, bodyMuted);
        }
        break;
      case 'experience':
        if (profile.experience.length > 0 && drawHeading(SECTION_LABELS.experience)) {
          for (const exp of profile.experience) {
            ensureSpace(22);
            const titleLine = `${exp.role}${exp.organization ? ` - ${exp.organization}` : ''} (${[
              exp.startDate,
              exp.endDate,
            ]
              .filter(Boolean)
              .join(' - ')})`;
            drawText(titleLine, boldFont, baseFontSize, bodyDark);
            for (const h of exp.highlights) {
              drawText(`- ${h}`, regularFont, baseFontSize, bodyMuted, 8);
            }
            state.y -= 2;
          }
        }
        break;
      case 'projects':
        if (profile.projects.length > 0 && drawHeading(SECTION_LABELS.projects)) {
          for (const p of profile.projects) {
            ensureSpace(22);
            const heading =
              p.technologies.length > 0 ? `${p.title} [${p.technologies.join(', ')}]` : p.title;
            drawText(heading, boldFont, baseFontSize, bodyDark);
            if (p.description) drawText(p.description, regularFont, baseFontSize, bodyMuted, 6);
            if (p.verifiedResults) {
              drawText(`Outcome: ${p.verifiedResults}`, regularFont, baseFontSize - 0.5, bodyDark, 6);
            }
            state.y -= 2;
          }
        }
        break;
      case 'education':
        if (profile.education.length > 0 && drawHeading(SECTION_LABELS.education)) {
          for (const edu of profile.education) {
            ensureSpace(20);
            const deg = [edu.degree, edu.specialization].filter(Boolean).join(' in ');
            drawText(
              `${deg} - ${edu.institution} (${[edu.startYear, edu.graduationYear]
                .filter(Boolean)
                .join(' - ')})`,
              boldFont,
              baseFontSize,
              bodyDark
            );
            if (edu.grade) drawText(`Grade: ${edu.grade}`, regularFont, baseFontSize - 0.5, bodyMuted, 6);
            if (edu.coursework) {
              drawText(`Coursework: ${edu.coursework}`, regularFont, baseFontSize - 0.5, bodyMuted, 6);
            }
          }
        }
        break;
      case 'skills': {
        const groups = (
          [
            ['Languages', profile.skills.programmingLanguages],
            ['Frameworks', profile.skills.frameworks],
            ['Databases', profile.skills.databases],
            ['Tools', profile.skills.developerTools],
            ['Apps', profile.skills.softwareApplications],
            ['Technical', profile.skills.technicalSkills],
            ['Soft Skills', profile.skills.softSkills],
            ['Spoken', profile.skills.languages],
          ] as [string, string[]][]
        ).filter(([, arr]) => arr.length > 0);
        if (groups.length > 0 && drawHeading(SECTION_LABELS.skills)) {
          for (const [label, arr] of groups) {
            drawText(`${label}: ${arr.join(', ')}`, regularFont, baseFontSize, bodyMuted);
          }
        }
        break;
      }
      case 'certifications':
        if (profile.certifications.length > 0 && drawHeading(SECTION_LABELS.certifications)) {
          for (const c of profile.certifications) {
            drawText(
              `- ${c.name}${c.issuer ? ` (${c.issuer})` : ''}`,
              regularFont,
              baseFontSize,
              bodyMuted
            );
          }
        }
        break;
      case 'achievements':
        if (profile.achievements.length > 0 && drawHeading(SECTION_LABELS.achievements)) {
          for (const a of profile.achievements) {
            drawText(
              `- ${a.title}${a.description ? `: ${a.description}` : ''}`,
              regularFont,
              baseFontSize,
              bodyMuted
            );
          }
        }
        break;
      case 'interests':
        if (profile.interests.length > 0 && drawHeading(SECTION_LABELS.interests)) {
          drawText(profile.interests.join(', '), regularFont, baseFontSize, bodyMuted);
        }
        break;
      case 'customSections':
        for (const cs of profile.customSections) {
          if (drawHeading(cs.title)) {
            for (const entry of cs.entries) {
              if (entry.heading) drawText(entry.heading, boldFont, baseFontSize, bodyDark);
              if (entry.description) drawText(entry.description, regularFont, baseFontSize, bodyMuted, 6);
            }
          }
        }
        break;
    }
  };

  const visibleSections = customization.sectionOrder.filter(
    (s) => !customization.hiddenSections.includes(s)
  );

  if (isSidebarTemplate) {
    const sidebarWidth = 175;
    const sidebarTopY = headerBottomY + 8;
    const sidebarBg = isDarkSidebar
      ? rgb(0.055, 0.09, 0.15)
      : isBeigeSidebar
      ? rgb(0.96, 0.94, 0.9)
      : rgb(0.98, 0.97, 0.95);

    page.drawRectangle({
      x: 0,
      y: 0,
      width: sidebarWidth + margin * 0.5,
      height: sidebarTopY,
      color: sidebarBg,
    });

    const sidebarKeys: ResumeSectionKey[] = ['skills', 'certifications', 'interests'];
    const sideOrder = visibleSections.filter((k) => sidebarKeys.includes(k));
    const mainOrder = visibleSections.filter((k) => !sidebarKeys.includes(k));

    const sideState = { page, y: sidebarTopY - 18, allowNewPage: false };
    for (const k of sideOrder) {
      renderSectionToColumn(k, 24, sidebarWidth - 18, sideState, isDarkSidebar);
    }

    const mainX = sidebarWidth + margin * 0.5 + 22;
    const mainWidth = A4_WIDTH - mainX - margin;
    const mainState = { page, y: headerBottomY, allowNewPage: true };
    for (const k of mainOrder) {
      renderSectionToColumn(k, mainX, mainWidth, mainState, false);
    }
  } else {
    const singleState = { page, y: headerBottomY, allowNewPage: true };
    for (const k of visibleSections) {
      renderSectionToColumn(k, margin, A4_WIDTH - margin * 2, singleState, false);
    }
  }

  const pages = pdfDoc.getPages();
  if (pages.length > 1) {
    pages.forEach((p, idx) => {
      p.drawText(`Page ${idx + 1} of ${pages.length}`, {
        x: A4_WIDTH - margin - 60,
        y: 22,
        size: 8.5,
        font: regularFont,
        color: textMuted,
      });
    });
  }

  return pdfDoc.save();
}

export async function downloadResumePdf(
  profile: UserProfileData,
  customization: ResumeCustomization,
  filename = 'Avelora-Resume.pdf'
): Promise<void> {
  const bytes = await generateResumePdfBytes(profile, customization);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
