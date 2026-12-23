import React from 'react';

interface AveloraLogoProps {
  showWordmark?: boolean;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AveloraLogo: React.FC<AveloraLogoProps> = ({
  showWordmark = true,
  showTagline = false,
  size = 'md',
  className = '',
}) => {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSizes[size]} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          className="fill-navy-900 dark:fill-ivory-50"
        />
        {/* Geometric A-inspired ascender */}
        <path
          d="M20 8L10.5 31H15.2L20 18.8L24.8 31H29.5L20 8Z"
          className="fill-ivory-50 dark:fill-navy-900"
        />
        {/* Muted lavender crossbar */}
        <path
          d="M15.4 23.5H24.6L23.3 26.8H16.7L15.4 23.5Z"
          className="fill-lavender-400 dark:fill-lavender-500"
        />
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-tight text-navy-900 dark:text-ivory-50 ${textSizes[size]}`}
          >
            Avelora
          </span>
          {showTagline && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wider text-charcoal-500 uppercase dark:text-beige-300">
              Build Your Identity
            </span>
          )}
        </span>
      )}
    </span>
  );
};
