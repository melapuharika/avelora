import type {
  AuthUser,
  PortfolioRecord,
  ResumeRecord,
  UserProfileData,
} from '@shared/types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  auth: {
    me: () => request<{ user: AuthUser | null }>('/api/auth/me'),
    register: (payload: { email: string; password: string; fullName: string }) =>
      request<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
    updatePreferences: (payload: { theme?: 'light' | 'dark'; language?: 'en' | 'te'; fullName?: string }) =>
      request<{ user: AuthUser }>('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    deleteAccount: () => request<{ ok: boolean }>('/api/auth/account', { method: 'DELETE' }),
  },
  profile: {
    get: () => request<{ profile: UserProfileData }>('/api/profile'),
    save: (profile: UserProfileData) =>
      request<{ ok: boolean; savedAt: string }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      }),
  },
  resumes: {
    list: () => request<{ resumes: ResumeRecord[] }>('/api/resumes'),
    get: (id: string) => request<{ resume: ResumeRecord }>(`/api/resumes/${id}`),
    create: (payload: {
      title: string;
      templateId?: string;
      customization?: Record<string, unknown>;
      content?: UserProfileData;
    }) =>
      request<{ resume: ResumeRecord }>('/api/resumes', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (
      id: string,
      payload: {
        title?: string;
        templateId?: string;
        customization?: Record<string, unknown>;
        content?: UserProfileData;
      }
    ) =>
      request<{ resume: ResumeRecord }>(`/api/resumes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    duplicate: (id: string) =>
      request<{ resume: ResumeRecord }>(`/api/resumes/${id}/duplicate`, { method: 'POST' }),
    delete: (id: string) => request<{ ok: boolean }>(`/api/resumes/${id}`, { method: 'DELETE' }),
  },
  portfolios: {
    list: () => request<{ portfolios: PortfolioRecord[] }>('/api/portfolios'),
    get: (id: string) => request<{ portfolio: PortfolioRecord }>(`/api/portfolios/${id}`),
    create: (payload: {
      title: string;
      slug?: string;
      templateId?: string;
      customization?: Record<string, unknown>;
      content?: UserProfileData;
    }) =>
      request<{ portfolio: PortfolioRecord }>('/api/portfolios', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (
      id: string,
      payload: {
        title?: string;
        slug?: string;
        templateId?: string;
        customization?: Record<string, unknown>;
        content?: UserProfileData;
        isPublished?: boolean;
        explicitApproval?: boolean;
      }
    ) =>
      request<{ portfolio: PortfolioRecord }>(`/api/portfolios/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) => request<{ ok: boolean }>(`/api/portfolios/${id}`, { method: 'DELETE' }),
    getPublic: (slug: string) =>
      request<{
        portfolio: {
          title: string;
          slug: string;
          publishedAt: string | null;
          templateId: PortfolioRecord['templateId'];
          customization: PortfolioRecord['customization'];
          content: UserProfileData;
        };
      }>(`/api/public/portfolio/${encodeURIComponent(slug)}`),
  },
  assets: {
    upload: (payload: { filename: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp'; dataBase64: string }) =>
      request<{ assetId: string; mimeType: string; sizeBytes: number }>('/api/assets', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  ai: {
    status: () =>
      request<{ available: boolean; provider: string | null; languages: ('en' | 'te')[] }>('/api/ai/status'),
    assist: (payload: {
      prompt: string;
      language: 'en' | 'te';
      contextPage: string;
      section?: string;
      profileSnippet?: Record<string, unknown>;
    }) =>
      request<{ available: boolean; code?: string; message?: string; suggestion?: string }>(
        '/api/ai/assist',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      ),
    history: () => request<{ messages: { id: string; role: 'user' | 'assistant'; text: string }[] }>('/api/ai/history'),
    saveHistory: (messages: { id: string; role: 'user' | 'assistant'; text: string }[]) =>
      request<{ ok: boolean }>('/api/ai/history', {
        method: 'PUT',
        body: JSON.stringify({ messages }),
      }),
    clearHistory: () => request<{ ok: boolean }>('/api/ai/history', { method: 'DELETE' }),
  },
};
