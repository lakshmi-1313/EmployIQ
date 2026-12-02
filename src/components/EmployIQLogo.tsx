import React, { useId } from 'react';

interface EmployIQIconProps {
  className?: string;
}

export const EmployIQIcon: React.FC<EmployIQIconProps> = ({ className = 'w-11 h-10 shrink-0' }) => {
  const rawId = useId().replace(/:/g, '');
  const leftGradId = `employiq-left-grad-${rawId}`;
  const rightGradId = `employiq-right-grad-${rawId}`;
  const leftMaskId = `employiq-left-mask-${rawId}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leftGradId} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#d916b8" />
          <stop offset="32%" stopColor="#e879f9" />
          <stop offset="60%" stopColor="#60a5fa" />
          <stop offset="85%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#a21caf" />
        </linearGradient>
        <linearGradient id={rightGradId} x1="10%" y1="100%" x2="90%" y2="10%">
          <stop offset="0%" stopColor="#d916b8" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#4f83ff" />
        </linearGradient>
        <mask id={leftMaskId}>
          <rect x="0" y="0" width="112" height="96" fill="white" />
          <rect x="0" y="21.5" width="53" height="2.4" fill="black" />
          <rect x="30" y="33.2" width="23" height="6.8" rx="0.5" fill="black" />
          <rect x="30" y="48.2" width="23" height="6.8" rx="0.5" fill="black" />
          <rect x="0" y="64" width="53" height="2.4" fill="black" />
          <rect x="0" y="33.2" width="19" height="2.2" fill="black" />
          <rect x="0" y="40.7" width="19" height="2.2" fill="black" />
          <rect x="0" y="48.2" width="19" height="2.2" fill="black" />
          <rect x="0" y="55.7" width="19" height="2.2" fill="black" />
        </mask>
      </defs>

      {/* Left Hemisphere: Magenta-to-purple-to-blue gradient with horizontal cut-out stripes forming "E" */}
      <path
        d="M 52.5 16 C 50 9, 36 5, 29 12 C 23 11, 14 16, 13 26 C 7 29, 4 38, 7 45 C 4 53, 8 62, 14 66 C 14 75, 24 81, 35 79 C 41 82, 49 80, 52.5 76 Z"
        fill={`url(#${leftGradId})`}
        mask={`url(#${leftMaskId})`}
      />

      {/* Right Hemisphere: Blue-to-purple gradient with bottom stem */}
      <path
        d="M 56.5 16 C 59 9, 73 5, 80 12 C 86 11, 95 16, 96 26 C 102 29, 105 38, 102 45 C 105 53, 101 62, 95 66 C 95 75, 85 81, 74 79 L 77 91 C 77.3 92.2, 76.2 93, 74.8 92.6 L 67 89 C 65.5 88.4, 64.5 86.8, 64 84 L 62.5 78 C 59.5 78.2, 57.5 77.2, 56.5 76 Z"
        fill={`url(#${rightGradId})`}
      />

      {/* Dark Neural Network Nodes/Lines & Cut-out "IQ" */}
      <g stroke="#091128" fill="#091128">
        <polyline
          points="63.5,24.5 69.5,17 72.8,26.5 80.5,21 87.5,29.5"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="63.5" cy="24.5" r="2.2" stroke="none" />
        <circle cx="69.5" cy="17" r="2.4" stroke="none" />
        <circle cx="72.8" cy="26.5" r="2.1" stroke="none" />
        <circle cx="80.5" cy="21" r="2.4" stroke="none" />
        <circle cx="87.5" cy="29.5" r="2.2" stroke="none" />

        <line x1="82.5" y1="46.5" x2="93.5" y2="46.5" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="93.5" cy="46.5" r="2.4" stroke="none" />

        <polyline
          points="66.5,69.5 73.5,63 80.5,69 87,61.5"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="66.5" cy="69.5" r="2.2" stroke="none" />
        <circle cx="73.5" cy="63" r="2.1" stroke="none" />
        <circle cx="80.5" cy="69" r="2.3" stroke="none" />
        <circle cx="87" cy="61.5" r="2.2" stroke="none" />

        <rect x="61.6" y="38.5" width="3.8" height="16" rx="0.5" stroke="none" />
        <circle cx="75.5" cy="46.5" r="5.7" fill="none" strokeWidth="3.5" />
        <line x1="76.5" y1="48.5" x2="82.8" y2="55.2" strokeWidth="3.3" strokeLinecap="round" />
      </g>
    </svg>
  );
};

interface EmployIQLogoProps {
  /** 'dark' for dark-surface headers/footers (white "Employ"), 'auto' for light/dark themed surfaces */
  surface?: 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg';
}

export const EmployIQLogo: React.FC<EmployIQLogoProps> = ({
  surface = 'dark',
  size = 'md',
}) => {
  const iconSize =
    size === 'lg'
      ? 'w-12 h-10 shrink-0'
      : size === 'sm'
      ? 'w-9 h-8 shrink-0'
      : 'w-11 h-9 shrink-0';

  const titleSize =
    size === 'lg'
      ? 'text-xl'
      : size === 'sm'
      ? 'text-base'
      : 'text-lg';

  const employColor = surface === 'dark' ? 'text-white' : 'text-slate-900';
  const subtitleColor = surface === 'dark' ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="flex items-center gap-3 select-none">
      <EmployIQIcon className={iconSize} />
      <div>
        <div className={`${titleSize} font-black leading-tight tracking-tight flex items-center`}>
          <span className={employColor}>Employ</span>
          <span className="text-[#8b2cf5]">IQ</span>
          <span className="ml-2 text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-slate-800/90 text-white border border-slate-700/80 leading-none">
            PLATFORM
          </span>
        </div>
        <div className={`text-[11px] ${subtitleColor} font-medium leading-tight mt-0.5`}>
          Skill &amp; Employment Intelligence System
        </div>
      </div>
    </div>
  );
};
