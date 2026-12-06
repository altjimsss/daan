import React from 'react';

interface DaanLogoProps {
  variant?: 'badge' | 'mark' | 'dark-badge';
  size?: number;
  className?: string;
}

export const DaanLogo: React.FC<DaanLogoProps> = ({
  variant = 'badge',
  size = 36,
  className = '',
}) => {
  const markPath =
    'M25 27H63C84.5 27 99 41.5 99 61.5C99 70.5 96.2 78.2 91.5 84.2C83.5 76.5 73.5 71.5 64 70.5C58.2 69.8 57.5 64.5 64.5 60.5C72.5 56 76.5 50.8 74.2 46.2C72.2 42.2 64.5 41.5 58 43.2C64.2 43.2 68.5 44.8 68.5 47.5C68.5 51.2 59.5 54.8 50.5 59.2C40.5 64 38.5 71.5 45.2 76.8C50.5 81 51.2 87.5 44.5 94.5L38.2 99L25 27Z';

  if (variant === 'mark') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        className={className}
        aria-label="DAAN logo"
      >
        <path d={markPath} fill="currentColor" />
      </svg>
    );
  }

  const bgFill = variant === 'dark-badge' ? '#101010' : '#B6FF00';
  const fgFill = variant === 'dark-badge' ? '#B6FF00' : '#101010';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-label="DAAN logo"
    >
      <rect width="120" height="120" rx="28" fill={bgFill} />
      <path d={markPath} fill={fgFill} />
    </svg>
  );
};
