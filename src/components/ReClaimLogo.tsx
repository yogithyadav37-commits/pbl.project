import React, { useId } from 'react';

interface ReClaimLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    icon: 'h-6 w-6',
    wordmark: 'text-base',
    gap: 'gap-2',
  },
  md: {
    icon: 'h-8 w-8',
    wordmark: 'text-xl',
    gap: 'gap-2.5',
  },
  lg: {
    icon: 'h-10 w-10',
    wordmark: 'text-2xl',
    gap: 'gap-3',
  },
} as const;

/**
 * ReClaim Brand Emblem + Wordmark:
 * - Deep Pine & Botanical Emerald squircle crest
 * - 270° Return-"C" recovery arc with directional return arrow ("Re-" + "Claim")
 * - Centered campus locator pin cradling a Warm Marigold beacon core
 */
export const ReClaimLogo: React.FC<ReClaimLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const uid = useId();
  const crestGradId = `reclaim-crest-${uid}`;
  const arcGradId = `reclaim-arc-${uid}`;
  const pinGradId = `reclaim-pin-${uid}`;
  const dims = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center ${dims.gap} select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${dims.icon} shrink-0 drop-shadow-[0_1px_2px_rgba(19,34,26,0.18)] transition-transform duration-200 ease-out group-hover:scale-[1.04]`}
      >
        <defs>
          <linearGradient
            id={crestGradId}
            x1="4"
            y1="2"
            x2="36"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#13221A" />
            <stop offset="52%" stopColor="#14532D" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient
            id={arcGradId}
            x1="10"
            y1="30"
            x2="30"
            y2="10"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="55%" stopColor="#ECFDF5" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient
            id={pinGradId}
            x1="20"
            y1="12.6"
            x2="20"
            y2="27.6"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCFCE7" />
          </linearGradient>
        </defs>

        {/* Botanical Forest Squircle Crest */}
        <rect x="1.5" y="1.5" width="37" height="37" rx="10.5" fill={`url(#${crestGradId})`} />
        <rect
          x="2.25"
          y="2.25"
          width="35.5"
          height="35.5"
          rx="9.75"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="1"
        />

        {/* Sweeping Return-"C" Recovery Loop ("Re-" + "C") */}
        <path
          d="M 27.9 28.77 A 11.8 11.8 0 1 1 28.34 11.66"
          stroke={`url(#${arcGradId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Crisp Geometric Return Arrowhead */}
        <path
          d="M 24.3 11.66 L 28.5 11.66 L 28.5 7.46"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Centered Campus Locator Pin ("Claim") */}
        <path
          d="M 20 12.8 C 16.9 12.8 14.5 15.2 14.5 18.3 C 14.5 22.1 20 27.4 20 27.4 C 20 27.4 25.5 22.1 25.5 18.3 C 25.5 15.2 23.1 12.8 20 12.8 Z"
          fill={`url(#${pinGradId})`}
        />

        {/* Warm Marigold Lost-to-Found Beacon Core */}
        <circle cx="20" cy="18.25" r="2.5" fill="#F59E0B" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display ${dims.wordmark} font-extrabold leading-none tracking-[-0.025em] text-[#13221A] whitespace-nowrap`}
        >
          Re<span className="text-[#15803D]">Claim</span>
        </span>
      )}
    </span>
  );
};
