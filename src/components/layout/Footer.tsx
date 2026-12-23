import React from 'react';
import { Link } from 'react-router-dom';
import { AveloraLogo } from '@/components/brand/AveloraLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-beige-200 bg-ivory-100/70 dark:border-navy-800 dark:bg-navy-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <AveloraLogo size="md" showTagline />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-charcoal-600 dark:text-beige-200/80">
              Build Your Identity. Shape Your Future. Avelora helps students, freshers, and
              experienced professionals craft accurate resumes, personal portfolios, and career
              materials from one unified profile.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-900 dark:text-ivory-50">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-charcoal-600 dark:text-beige-200/80">
              <li>
                <Link to="/auth?mode=register&goal=resume" className="hover:text-navy-900 dark:hover:text-ivory-50">
                  Resume Builder
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=register&goal=portfolio" className="hover:text-navy-900 dark:hover:text-ivory-50">
                  Portfolio Builder
                </Link>
              </li>
              <li>
                <Link to="/#templates" className="hover:text-navy-900 dark:hover:text-ivory-50">
                  Template Gallery
                </Link>
              </li>
              <li>
                <Link to="/#avelora-ai" className="hover:text-navy-900 dark:hover:text-ivory-50">
                  Avelora AI
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-navy-900 dark:text-ivory-50">
              Trust & Privacy
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-charcoal-600 dark:text-beige-200/80">
              <li>No fabricated achievements</li>
              <li>Original photo preservation</li>
              <li>Explicit portfolio publishing</li>
              <li>Private-by-default data</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-beige-200 pt-6 text-xs text-charcoal-500 dark:border-navy-800 dark:text-beige-300/70 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Avelora. All rights reserved.</p>
          <p>One profile. Multiple professional possibilities.</p>
        </div>
      </div>
    </footer>
  );
};
