import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AveloraLogo } from '@/components/brand/AveloraLogo';
import { useTheme } from '@/context/ThemeContext';
import type { AuthUser } from '@shared/types';

interface NavbarProps {
  user?: AuthUser | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, onLogout }) => {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const navLinks = user
    ? [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Questionnaire', to: '/questionnaire' },
        { label: 'Resume Builder', to: '/resume-builder' },
        { label: 'Portfolio Builder', to: '/portfolio-builder' },
        { label: 'Career Tools', to: '/career-tools' },
      ]
    : [
        { label: 'How It Works', to: '/#how-it-works' },
        { label: 'Templates', to: '/#templates' },
        { label: 'Avelora AI', to: '/#avelora-ai' },
        { label: 'FAQ', to: '/#faq' },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-beige-200/80 bg-ivory-50/95 backdrop-blur-sm dark:border-navy-800 dark:bg-navy-950/95">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-navy-900 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-ivory-50"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={user ? '/dashboard' : '/'} className="focus-visible:outline-none">
          <AveloraLogo size="md" showTagline={isLanding} />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                className="text-sm font-medium text-charcoal-600 transition-colors hover:text-navy-900 dark:text-beige-200 dark:hover:text-ivory-50"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`text-sm font-medium transition-colors ${
                  location.pathname === item.to
                    ? 'text-lavender-600 dark:text-lavender-400'
                    : 'text-charcoal-600 hover:text-navy-900 dark:text-beige-200 dark:hover:text-ivory-50'
                }`}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-charcoal-600 transition-colors hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200 dark:hover:bg-navy-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/settings"
                className="text-sm font-medium text-charcoal-600 hover:text-navy-900 dark:text-beige-200 dark:hover:text-ivory-50"
              >
                {user.fullName.split(' ')[0]}
              </Link>
              <button type="button" onClick={onLogout} className="avelora-btn-secondary px-4 py-2 text-xs">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=login"
                className="text-sm font-medium text-navy-900 hover:text-lavender-600 dark:text-ivory-50 dark:hover:text-lavender-400"
              >
                Sign in
              </Link>
              <Link to="/auth?mode=register" className="avelora-btn-primary px-4 py-2 text-sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-charcoal-600 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-beige-200 bg-white text-navy-900 dark:border-navy-700 dark:bg-navy-900 dark:text-ivory-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-beige-200 bg-ivory-50 px-4 py-4 dark:border-navy-800 dark:bg-navy-950 md:hidden">
          <nav className="flex flex-col gap-3">
            {navLinks.map((item) =>
              item.to.startsWith('/#') ? (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-sm font-medium text-charcoal-700 dark:text-beige-200"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-sm font-medium text-charcoal-700 dark:text-beige-200"
                >
                  {item.label}
                </Link>
              )
            )}
            <hr className="border-beige-200 dark:border-navy-800" />
            {user ? (
              <div className="flex items-center justify-between pt-1">
                <Link
                  to="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-navy-900 dark:text-ivory-50"
                >
                  Account Settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout?.();
                  }}
                  className="avelora-btn-secondary px-3 py-1.5 text-xs"
                >
                  Log out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  to="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="avelora-btn-secondary w-full"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="avelora-btn-primary w-full"
                >
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
