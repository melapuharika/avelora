import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/lib/api';

export const SettingsPage: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [language, setLanguage] = useState<'en' | 'te'>(user?.language ?? 'en');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await api.auth.updatePreferences({
        fullName: fullName.trim() || undefined,
        theme,
        language,
      });
      await refreshUser();
      setStatus('Settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.auth.deleteAccount();
      await refreshUser();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Account Settings</h1>
        <p className="mt-1 text-sm text-charcoal-600 dark:text-beige-200/80">
          Manage your account preferences, AI language, and privacy controls.
        </p>

        <form onSubmit={handleSave} className="avelora-card mt-6 space-y-5 p-6">
          <div>
            <label htmlFor="settings-email" className="block text-xs font-medium">
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user?.email ?? ''}
              className="avelora-input mt-1.5 opacity-70"
            />
          </div>

          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium">
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="avelora-input mt-1.5"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-theme" className="block text-xs font-medium">
                Theme
              </label>
              <select
                id="settings-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className="avelora-input mt-1.5"
              >
                <option value="light">Light (Warm Ivory)</option>
                <option value="dark">Dark (Deep Navy)</option>
              </select>
            </div>

            <div>
              <label htmlFor="settings-lang" className="block text-xs font-medium">
                Avelora AI Language
              </label>
              <select
                id="settings-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'te')}
                className="avelora-input mt-1.5"
              >
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
              </select>
            </div>
          </div>

          {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{status}</p>}
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button type="submit" disabled={saving} className="avelora-btn-primary">
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        <section className="avelora-card mt-8 border-red-200 p-6 dark:border-red-900/50">
          <h2 className="font-display text-base font-semibold text-red-700 dark:text-red-400">
            Danger Zone — Delete Account
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-charcoal-600 dark:text-beige-200/80">
            Permanently delete your Avelora account, profile data, resumes, portfolios, uploaded
            assets, and AI conversation history. This cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
          >
            Delete My Account
          </button>
        </section>
      </main>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your Avelora account?"
        description="All your resumes, portfolios, profile data, and uploaded images will be permanently erased. This action cannot be reversed."
        confirmLabel="Yes, Delete Everything"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};
