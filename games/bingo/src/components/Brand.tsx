import { useId } from 'react';

export interface BrandProps {
  compact?: boolean;
  className?: string;
}

export function Brand({ compact = false, className }: BrandProps) {
  const gradientId = `brand-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <span className={['brand', compact ? 'brand--compact' : '', className ?? ''].filter(Boolean).join(' ')}>
      <svg className="brand__mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#85967c" />
            <stop offset="0.55" stopColor="#9ca88a" />
            <stop offset="1" stopColor="#bec09a" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="15" fill={`url(#${gradientId})`} />
        <rect
          x="2.75"
          y="2.75"
          width="42.5"
          height="42.5"
          rx="14.25"
          fill="none"
          stroke="rgba(255, 255, 255, 0.5)"
          strokeWidth="1.5"
        />
        <g transform="translate(10 9) scale(1.22)">
          <path
            d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"
            fill="#FFF9EF"
            stroke="#675849"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M34.5 12.2c.35 1.55.9 2.1 2.45 2.45-1.55.35-2.1.9-2.45 2.45-.35-1.55-.9-2.1-2.45-2.45 1.55-.35 2.1-.9 2.45-2.45Z"
          fill="#FFF9EF"
          opacity=".92"
        />
        <circle cx="38.4" cy="24.2" r="1.3" fill="#FFF9EF" opacity=".8" />
        <circle cx="12" cy="35.4" r="1.15" fill="#FFF9EF" opacity=".7" />
      </svg>
      {!compact && (
        <span className="brand__text">
          <span className="brand__name">Тихое бинго</span>
          <span className="brand__tag">вечерняя игра на двоих</span>
        </span>
      )}
    </span>
  );
}
