import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
}) => {
  const boxSize =
    size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        className={`${boxSize} shrink-0 drop-shadow-sm`}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0F2942" />
        <path
          d="M26 14H38M28 14V24.5L17.6 43.2C16.4 45.3 17.9 48 20.4 48H43.6C46.1 48 47.6 45.3 46.4 43.2L36 24.5V14"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21.5 39H42.5L44.6 42.8C45.2 43.9 44.4 45.2 43.1 45.2H20.9C19.6 45.2 18.8 43.9 19.4 42.8L21.5 39Z"
          fill="#14B8A6"
        />
        <path
          d="M32 28L36.5 30.6V35.8L32 38.4L27.5 35.8V30.6L32 28Z"
          stroke="#5EEAD4"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="leading-tight">
          <span
            className={`font-extrabold tracking-tight text-[#0F2942] dark:text-white block ${
              size === 'lg' ? 'text-xl' : 'text-base'
            }`}
          >
            Victor Kimya
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
