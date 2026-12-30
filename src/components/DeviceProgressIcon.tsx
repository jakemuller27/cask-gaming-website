import { useId } from 'react';

interface DeviceProgressIconProps {
  deviceType: string;
  isPlaying: boolean;
  progressPercent: number;
  isTimeUp: boolean;
}

type NormalizedKind = 'ps5' | 'pool' | 'pc' | 'air_hockey' | 'table_tennis' | 'other';

function resolveDeviceKind(raw: string | null | undefined): NormalizedKind {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (s.includes('ps5') || s.includes('ps4') || s.includes('playstation') || s.includes('بلاي')) {
    return 'ps5';
  }
  if (s.includes('pool') || s.includes('billiard') || s.includes('بلياردو')) {
    return 'pool';
  }
  if (s.includes('pc') || s.includes('computer') || s.includes('كمبيوتر')) {
    return 'pc';
  }
  if (s.includes('hockey') || s.includes('هوكي')) {
    return 'air_hockey';
  }
  if (s.includes('tennis') || s.includes('ping') || s.includes('تنس')) {
    return 'table_tennis';
  }
  return 'other';
}

const PERIMETERS: Record<
  NormalizedKind,
  {
    viewBox: string;
    path: string;
    startX: number;
    startY: number;
  }
> = {
  ps5: {
    viewBox: '0 0 160 120',
    path: 'M 80 20 L 105 20 C 118 20 126 28 131 43 C 139 67 146 90 137 102 C 130 110 118 107 111 94 L 100 73 L 60 73 L 49 94 C 42 107 30 110 23 102 C 14 90 21 67 29 43 C 34 28 42 20 55 20 Z',
    startX: 80,
    startY: 20,
  },
  pool: {
    viewBox: '0 0 140 120',
    path: 'M 70 15 A 45 45 0 1 1 69.99 15 Z',
    startX: 70,
    startY: 15,
  },
  pc: {
    viewBox: '0 0 150 120',
    path: 'M 75 16 L 122 16 Q 132 16 132 26 L 132 76 Q 132 86 122 86 L 86 86 L 89 100 L 104 104 L 46 104 L 61 100 L 64 86 L 28 86 Q 18 86 18 76 L 18 26 Q 18 16 28 16 Z',
    startX: 75,
    startY: 16,
  },
  air_hockey: {
    viewBox: '0 0 160 120',
    path: 'M 80 20 L 116 20 A 40 40 0 0 1 116 100 L 44 100 A 40 40 0 0 1 44 20 Z',
    startX: 80,
    startY: 20,
  },
  table_tennis: {
    viewBox: '0 0 140 120',
    path: 'M 70 14 C 95 14 112 31 112 53 C 112 69 100 81 84 85 L 82 104 Q 82 109 76 109 L 64 109 Q 58 109 58 104 L 56 85 C 40 81 28 69 28 53 C 28 31 45 14 70 14 Z',
    startX: 70,
    startY: 14,
  },
  other: {
    viewBox: '0 0 140 120',
    path: 'M 70 16 L 108 16 Q 124 16 124 32 L 124 88 Q 124 104 108 104 L 32 104 Q 16 104 16 88 L 16 32 Q 16 16 32 16 Z',
    startX: 70,
    startY: 16,
  },
};

export function DeviceProgressIcon({
  deviceType,
  isPlaying,
  progressPercent,
  isTimeUp,
}: DeviceProgressIconProps) {
  const uid = useId().replace(/:/g, '');
  const kind = resolveDeviceKind(deviceType);
  const spec = PERIMETERS[kind];
  const clampedProgress = isPlaying ? Math.max(0, Math.min(100, progressPercent)) : 0;
  const dashOffset = 100 - clampedProgress;

  const activeStrokeColor = isTimeUp ? '#F43F5E' : '#BAE6FD';
  const reticleColor = isTimeUp ? '#F43F5E' : '#C084FC';

  return (
    <div className="relative w-44 h-36 flex items-center justify-center select-none">
      {isPlaying && (
        <svg
          viewBox="0 0 160 160"
          className="reticle-spin absolute inset-0 w-full h-full pointer-events-none opacity-55"
          aria-hidden="true"
        >
          <circle
            cx="80"
            cy="80"
            r="68"
            fill="none"
            stroke={reticleColor}
            strokeWidth="0.9"
            strokeDasharray="6 10"
          />
          <circle
            cx="80"
            cy="80"
            r="61"
            fill="none"
            stroke={activeStrokeColor}
            strokeWidth="0.6"
            strokeDasharray="2 14"
          />
        </svg>
      )}
      <svg
        viewBox={spec.viewBox}
        className="relative z-10 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Shadow Monarch obsidian-violet active core vs quiet slate idle body */}
        <path
          d={spec.path}
          fill={isPlaying ? '#100826' : '#0B0818'}
          stroke={isPlaying ? '#581C87' : '#1E293B'}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Icon Inner Details */}
        {kind === 'ps5' && (
          <g>
            {/* DualSense Touchpad */}
            <path
              d="M 62 23 L 98 23 L 95 45 L 65 45 Z"
              fill={isPlaying ? '#190E3A' : '#130F26'}
              stroke={isPlaying ? '#BAE6FD' : '#334155'}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Left D-Pad */}
            <path
              d="M 42 42 H 46 V 47 H 51 V 51 H 46 V 56 H 42 V 51 H 37 V 47 H 42 Z"
              fill={isPlaying ? '#F0F9FF' : '#475569'}
            />
            {/* Right PlayStation face buttons */}
            <circle cx="116" cy="42" r="2.3" fill={isPlaying ? '#4ADE80' : '#475569'} />
            <circle cx="123" cy="49" r="2.3" fill={isPlaying ? '#F0F9FF' : '#475569'} />
            <circle cx="116" cy="56" r="2.3" fill={isPlaying ? '#C084FC' : '#475569'} />
            <circle cx="109" cy="49" r="2.3" fill={isPlaying ? '#F0F9FF' : '#475569'} />
            {/* Dual Analog Sticks */}
            <circle
              cx="60"
              cy="60"
              r="7.5"
              fill={isPlaying ? '#0D0620' : '#130F26'}
              stroke={isPlaying ? '#C084FC' : '#334155'}
              strokeWidth="1.5"
            />
            <circle
              cx="100"
              cy="60"
              r="7.5"
              fill={isPlaying ? '#0D0620' : '#130F26'}
              stroke={isPlaying ? '#C084FC' : '#334155'}
              strokeWidth="1.5"
            />
            {/* Center badge dot */}
            <circle cx="80" cy="59" r="2.4" fill={isPlaying ? '#F59E0B' : '#475569'} />
          </g>
        )}

        {kind === 'pool' && (
          <g>
            {/* Pool 8-Ball Inner White Circle */}
            <circle
              cx="70"
              cy="56"
              r="18"
              fill={isPlaying ? '#F8FAFC' : '#1E293B'}
              stroke={isPlaying ? '#BAE6FD' : '#334155'}
              strokeWidth="1.6"
            />
            <text
              x="70"
              y="63"
              textAnchor="middle"
              fill={isPlaying ? '#03020A' : '#64748B'}
              fontSize="20"
              fontWeight="800"
              fontFamily="Changa, Cairo, sans-serif"
            >
              8
            </text>
            <path
              d="M 43 34 A 34 34 0 0 1 60 25"
              fill="none"
              stroke={isPlaying ? 'rgba(192,132,252,0.45)' : 'rgba(148,163,184,0.2)'}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        )}

        {kind === 'pc' && (
          <g>
            <rect
              x="26"
              y="24"
              width="98"
              height="54"
              rx="4"
              fill={isPlaying ? '#190E3A' : '#130F26'}
              stroke={isPlaying ? '#BAE6FD' : '#334155'}
              strokeWidth="1.4"
            />
            <path
              d="M 55 51 L 67 39 L 79 49 L 95 36"
              fill="none"
              stroke={isPlaying ? '#4ADE80' : '#475569'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="95" cy="36" r="3" fill={isPlaying ? '#F59E0B' : '#475569'} />
            <line
              x1="46"
              y1="65"
              x2="104"
              y2="65"
              stroke={isPlaying ? '#C084FC' : '#334155'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {kind === 'air_hockey' && (
          <g>
            <line
              x1="80"
              y1="24"
              x2="80"
              y2="96"
              stroke={isPlaying ? '#C084FC' : '#334155'}
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <circle
              cx="80"
              cy="60"
              r="14"
              fill="none"
              stroke={isPlaying ? '#BAE6FD' : '#334155'}
              strokeWidth="2"
            />
            <circle
              cx="50"
              cy="60"
              r="9"
              fill={isPlaying ? '#F59E0B' : '#475569'}
            />
            <circle
              cx="106"
              cy="52"
              r="5.5"
              fill={isPlaying ? '#F0F9FF' : '#334155'}
            />
          </g>
        )}

        {kind === 'table_tennis' && (
          <g>
            <circle
              cx="70"
              cy="52"
              r="30"
              fill={isPlaying ? '#6D28D9' : '#130F26'}
              opacity={isPlaying ? 0.95 : 1}
              stroke={isPlaying ? '#BAE6FD' : '#334155'}
              strokeWidth="1.5"
            />
            <rect
              x="64"
              y="84"
              width="12"
              height="20"
              rx="2"
              fill={isPlaying ? '#2E1065' : '#334155'}
            />
            <circle
              cx="96"
              cy="32"
              r="7.5"
              fill={isPlaying ? '#F59E0B' : '#475569'}
              stroke="#03020A"
              strokeWidth="1.5"
            />
          </g>
        )}

        {kind === 'other' && (
          <g>
            <circle
              cx="70"
              cy="60"
              r="22"
              fill="none"
              stroke={isPlaying ? '#C084FC' : '#334155'}
              strokeWidth="3"
            />
            <polygon
              points="64,50 82,60 64,70"
              fill={isPlaying ? '#F0F9FF' : '#475569'}
            />
          </g>
        )}

        {/* Base subtle mana track along exact icon edges */}
        <path
          d={spec.path}
          fill="none"
          stroke={isPlaying ? 'rgba(168, 85, 247, 0.28)' : 'rgba(186, 230, 253, 0.12)'}
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Luminous electric-cyan / crimson progress path */}
        {isPlaying && (
          <path
            d={spec.path}
            pathLength={100}
            fill="none"
            stroke={activeStrokeColor}
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="100"
            strokeDashoffset={dashOffset}
            filter={`url(#glow-${uid})`}
            style={{
              transition: 'stroke-dashoffset 0.85s linear',
            }}
          />
        )}

        {/* Start Point anchor dot on icon edge */}
        <circle
          cx={spec.startX}
          cy={spec.startY}
          r={isPlaying ? 4.4 : 3.2}
          fill={isPlaying ? '#F0F9FF' : '#475569'}
          stroke={isPlaying ? activeStrokeColor : '#1E293B'}
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
