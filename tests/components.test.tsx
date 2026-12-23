import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../src/context/ThemeContext';
import { LandingPage } from '../src/pages/LandingPage';
import { ResumeDocument } from '../src/components/resume/ResumeDocument';
import {
  createEmptyProfile,
  DEFAULT_RESUME_CUSTOMIZATION,
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_TEMPLATES,
  RESUME_CATEGORIES,
  RESUME_TEMPLATES,
} from '../src/data/templates';

describe('Avelora UI Components', () => {
  it('renders the LandingPage with hero headline and primary CTAs', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText('Your Career Story, Beautifully Built.')).toBeInTheDocument();
    expect(screen.getByText('Build My Resume')).toBeInTheDocument();
    expect(screen.getByText('Create My Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Create Both')).toBeInTheDocument();
  });

  it('hides empty sections in ResumeDocument', () => {
    const profile = createEmptyProfile('Ananya Rao', 'ananya@example.com');
    profile.summary.statement = 'Focused on accessible web apps.';

    render(<ResumeDocument profile={profile} customization={DEFAULT_RESUME_CUSTOMIZATION} />);

    expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
    expect(screen.getByText('Professional Summary')).toBeInTheDocument();
    expect(screen.queryByText('Experience & Internships')).not.toBeInTheDocument();
    expect(screen.queryByText('Certifications')).not.toBeInTheDocument();
  });

  it('provides exactly 100 unique portfolio templates across 10 categories and 30 unique resume templates across 10 categories', () => {
    expect(PORTFOLIO_TEMPLATES).toHaveLength(100);
    expect(PORTFOLIO_CATEGORIES).toHaveLength(10);
    const portfolioIds = new Set(PORTFOLIO_TEMPLATES.map((t) => t.id));
    expect(portfolioIds.size).toBe(100);
    for (const cat of PORTFOLIO_CATEGORIES) {
      expect(PORTFOLIO_TEMPLATES.filter((t) => t.category === cat)).toHaveLength(10);
    }

    expect(RESUME_TEMPLATES).toHaveLength(30);
    expect(RESUME_CATEGORIES).toHaveLength(10);
    const resumeIds = new Set(RESUME_TEMPLATES.map((t) => t.id));
    expect(resumeIds.size).toBe(30);
    for (const cat of RESUME_CATEGORIES) {
      expect(RESUME_TEMPLATES.filter((t) => t.category === cat)).toHaveLength(3);
    }
  });
});
