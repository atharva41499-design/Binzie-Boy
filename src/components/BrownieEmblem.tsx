import React from 'react';

interface BrownieEmblemProps {
  className?: string;
}

export const BrownieEmblem: React.FC<BrownieEmblemProps> = ({ className = 'h-16 w-16' }) => {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-400/45 bg-[#1b140d] shadow-lg ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
        <defs>
          <radialGradient id="brownieBgGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#140e09" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#brownieBgGlow)" />

        {/* Fluffy ginger neck ruff */}
        <path
          d="M24 108 C22 86 35 76 60 76 C85 76 98 86 96 108 Z"
          fill="#f3b267"
        />
        <path
          d="M36 108 C38 92 48 86 60 86 C72 86 82 92 84 108 Z"
          fill="#fff3df"
        />

        {/* Ears */}
        <path d="M26 52 L22 19 L50 36 Z" fill="#d9752b" />
        <path d="M94 52 L98 19 L70 36 Z" fill="#d9752b" />
        <path d="M30 47 L28 27 L44 37 Z" fill="#f7b7a3" />
        <path d="M90 47 L92 27 L76 37 Z" fill="#f7b7a3" />

        {/* Head silhouette */}
        <ellipse cx="60" cy="60" rx="35" ry="30" fill="#e58335" />
        <ellipse cx="60" cy="67" rx="23" ry="17" fill="#fae5ca" />

        {/* Tabby forehead M markings */}
        <path
          d="M46 37 L51 47 M60 34 L60 47 M74 37 L69 47"
          stroke="#9c4814"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M29 56 Q36 57 41 59 M91 56 Q84 57 79 59"
          stroke="#a84e17"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Expressive amber-green cat eyes */}
        <ellipse cx="45" cy="57" rx="6.2" ry="7.2" fill="#84cc16" />
        <ellipse cx="75" cy="57" rx="6.2" ry="7.2" fill="#84cc16" />
        <ellipse cx="45" cy="57" rx="2.6" ry="5.5" fill="#140e09" />
        <ellipse cx="75" cy="57" rx="2.6" ry="5.5" fill="#140e09" />
        <circle cx="43.5" cy="54.2" r="1.7" fill="#fffdf8" />
        <circle cx="73.5" cy="54.2" r="1.7" fill="#fffdf8" />

        {/* Pink nose & mischievous grin */}
        <path d="M55 66 L65 66 L60 72 Z" fill="#ea7a7a" />
        <path
          d="M60 72 L60 76 M52 76 Q56 80 60 76 Q64 80 68 76"
          stroke="#4a2810"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Whiskers */}
        <path
          d="M20 64 L39 67 M18 71 L38 71 M100 64 L81 67 M102 71 L82 71"
          stroke="#fff6ea"
          strokeOpacity="0.85"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
