import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AveloraLogo } from '@/components/brand/AveloraLogo';
import { PortfolioRenderer } from '@/components/portfolio/PortfolioRenderer';
import { api } from '@/lib/api';
import type { PortfolioCustomization, UserProfileData } from '@shared/types';

export const PublicPortfolioPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<{
    title: string;
    customization: PortfolioCustomization;
    content: UserProfileData;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const res = await api.portfolios.getPublic(slug);
        setData(res.portfolio);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Portfolio not found.');
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  useEffect(() => {
    if (!data) return;
    const name = data.content.personal.fullName || data.title;
    const role = data.content.personal.professionalTitle;
    document.title = role ? `${name} — ${role} | Avelora` : `${name} | Avelora`;
  }, [data]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-50 text-sm text-charcoal-500">
        Loading portfolio...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory-50 px-4 text-center">
        <AveloraLogo size="md" />
        <h1 className="mt-6 font-display text-2xl font-bold text-navy-900">
          Portfolio Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-charcoal-600">
          {error || 'This portfolio does not exist or has not been published yet.'}
        </p>
        <Link to="/" className="avelora-btn-primary mt-6 text-xs">
          Return to Avelora
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-50 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <PortfolioRenderer profile={data.content} customization={data.customization} />
        <footer className="mt-6 flex items-center justify-center gap-2 text-xs text-charcoal-500">
          <span>Built with</span>
          <Link to="/" className="font-semibold text-navy-900 hover:underline">
            Avelora
          </Link>
        </footer>
      </div>
    </div>
  );
};
