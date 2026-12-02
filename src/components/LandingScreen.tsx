import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';

const CAPABILITY_ITEMS = [
  {
    code: '01 · 0–100 Readiness Engine',
    description:
      'Weighted 6-dimension diagnostic scoring across skills, projects, and ATS alignment.',
  },
  {
    code: '02 · Adaptive Sprint Roadmaps',
    description:
      'Structured, customizable preparation tracks tailored to your target engineering roles.',
  },
  {
    code: '03 · Interview & Outreach Studio',
    description:
      'Automated mock interview rubrics and persona-calibrated recruiter outreach.',
  },
] as const;

const RADAR_AXES = [
  { label: 'Skills', angle: -90, radius: 192 },
  { label: 'Projects', angle: -30, radius: 170 },
  { label: 'ATS Match', angle: 30, radius: 186 },
  { label: 'DSA', angle: 90, radius: 158 },
  { label: 'System Design', angle: 150, radius: 180 },
  { label: 'Interview', angle: 210, radius: 196 },
] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildPolygonPoints(cx: number, cy: number, scale: number) {
  return RADAR_AXES.map((axis) => {
    const pt = polarToCartesian(cx, cy, axis.radius * scale, axis.angle);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');
}

function buildRingPoints(cx: number, cy: number, r: number) {
  return RADAR_AXES.map((axis) => {
    const pt = polarToCartesian(cx, cy, r, axis.angle);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');
}

export interface LandingScreenProps {
  authView: 'welcome' | 'login' | 'register';
  setAuthView: (view: 'welcome' | 'login' | 'register') => void;
  showThankYouScreen: boolean;
  setShowThankYouScreen: (val: boolean) => void;
  loginEmail: string;
  setLoginEmail: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  loginError: string;
  setLoginError: (val: string) => void;
  handleLogin: (e: React.FormEvent) => void;
  registerName: string;
  setRegisterName: (val: string) => void;
  registerEmail: string;
  setRegisterEmail: (val: string) => void;
  registerPassword: string;
  setRegisterPassword: (val: string) => void;
  registerConfirm: string;
  setRegisterConfirm: (val: string) => void;
  registerError: string;
  setRegisterError: (val: string) => void;
  handleRegister: (e: React.FormEvent) => void;
  showAdminModal: boolean;
  setShowAdminModal: (val: boolean) => void;
  adminLoginEmail: string;
  setAdminLoginEmail: (val: string) => void;
  adminLoginPassword: string;
  setAdminLoginPassword: (val: string) => void;
  adminLoginError: string;
  setAdminLoginError: (val: string) => void;
  handleAdminLogin: (e: React.FormEvent) => void;
}

export default function LandingScreen({
  authView,
  setAuthView,
  showThankYouScreen,
  setShowThankYouScreen,
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  loginError,
  setLoginError,
  handleLogin,
  registerName,
  setRegisterName,
  registerEmail,
  setRegisterEmail,
  registerPassword,
  setRegisterPassword,
  registerConfirm,
  setRegisterConfirm,
  registerError,
  setRegisterError,
  handleRegister,
  showAdminModal,
  setShowAdminModal,
  adminLoginEmail,
  setAdminLoginEmail,
  adminLoginPassword,
  setAdminLoginPassword,
  adminLoginError,
  setAdminLoginError,
  handleAdminLogin,
}: LandingScreenProps) {
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'admin' | null>(null);

  const loginEmailInputRef = useRef<HTMLInputElement>(null);
  const registerNameInputRef = useRef<HTMLInputElement>(null);
  const adminEmailInputRef = useRef<HTMLInputElement>(null);

  const effectiveModalMode: 'login' | 'register' | 'admin' | null =
    showAdminModal ? 'admin' : authModalMode;

  const closeAuthModal = () => {
    setAuthModalMode(null);
    setShowAdminModal(false);
  };

  useEffect(() => {
    if (!effectiveModalMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [effectiveModalMode]);

  const openAuthModal = (mode: 'login' | 'register' | 'admin') => {
    if (mode === 'admin') {
      setAdminLoginError('');
      setShowAdminModal(true);
      setAuthModalMode('admin');
      window.setTimeout(() => adminEmailInputRef.current?.focus(), 60);
      return;
    }

    setShowAdminModal(false);
    setAuthView(mode);
    if (mode === 'login') setLoginError('');
    if (mode === 'register') setRegisterError('');
    setAuthModalMode(mode);

    window.setTimeout(() => {
      if (mode === 'register') {
        registerNameInputRef.current?.focus();
      } else {
        loginEmailInputRef.current?.focus();
      }
    }, 60);
  };

  const radarCx = 992;
  const radarCy = 500;

  return (
    <div
      className="min-h-screen text-[#F8FAFC] flex flex-col font-sans relative overflow-x-hidden selection:bg-[#7C3AED] selection:text-white"
      style={{
        background:
          'radial-gradient(ellipse 80% 60% at 72% 28%, #0E1225 0%, #070913 65%, #060810 100%)',
      }}
    >
      {/* Full-Viewport Edge-to-Edge Architectural Grid & Telemetry Schematic Canvas */}
      <div className="pointer-events-none fixed inset-0 w-full h-full z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Ultra-Fine Architectural Grid Overlay */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(139, 92, 246, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Soft Royal Purple Atmospheric Wash around Radar Core */}
        <div
          className="absolute top-1/2 left-[62%] -translate-x-1/2 -translate-y-1/2 w-[56rem] h-[56rem] rounded-full blur-3xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(124, 58, 237, 0.24) 0%, rgba(139, 92, 246, 0.1) 48%, transparent 74%)',
          }}
        />

        {/* Edge-to-Edge Full-Viewport SVG Career Telemetry & 6-Axis Radar Canvas */}
        <svg
          viewBox="0 0 1600 1000"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="absolute inset-0 w-full h-full"
        >
          <defs>
            <radialGradient id="radar-fill-grad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="rgba(124, 58, 237, 0.22)" />
              <stop offset="70%" stopColor="rgba(124, 58, 237, 0.14)" />
              <stop offset="100%" stopColor="rgba(124, 58, 237, 0.04)" />
            </radialGradient>
            <filter id="purple-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Edge-to-Edge Horizontal & Diagonal Architectural Vector Lines */}
          <line x1="0" y1="500" x2="1600" y2="500" stroke="rgba(139, 92, 246, 0.1)" strokeWidth="1" />
          <line x1="992" y1="0" x2="992" y2="1000" stroke="rgba(139, 92, 246, 0.1)" strokeWidth="1" />
          <line x1="120" y1="1000" x2="1492" y2="0" stroke="rgba(139, 92, 246, 0.08)" strokeWidth="1" strokeDasharray="4 8" />
          <line x1="0" y1="180" x2="1600" y2="740" stroke="rgba(139, 92, 246, 0.07)" strokeWidth="1" />

          {/* Subtle Coordinate Tick Marks Along Horizontal Axis */}
          {Array.from({ length: 32 }).map((_, idx) => {
            const x = idx * 50 + 25;
            const tall = idx % 4 === 0;
            return (
              <line
                key={idx}
                x1={x}
                y1={tall ? 492 : 496}
                x2={x}
                y2={tall ? 508 : 504}
                stroke="rgba(192, 132, 252, 0.22)"
                strokeWidth="1"
              />
            );
          })}

          {/* Expansive Outer Orbital Rings (Bleed Seamlessly Off Top, Bottom & Right Edges) */}
          <circle
            cx={radarCx}
            cy={radarCy}
            r="520"
            stroke="rgba(139, 92, 246, 0.13)"
            strokeWidth="1.2"
            strokeDasharray="6 10"
          />
          <circle
            cx={radarCx}
            cy={radarCy}
            r="360"
            stroke="rgba(168, 85, 247, 0.2)"
            strokeWidth="1.2"
            className="animate-radar-pulse"
          />
          <circle
            cx={radarCx}
            cy={radarCy}
            r="220"
            stroke="rgba(139, 92, 246, 0.24)"
            strokeWidth="1.2"
          />

          {/* Rotating Degree Ticks Ring Around r=360 */}
          <g
            className="animate-radar-spin"
            style={{ transformOrigin: `${radarCx}px ${radarCy}px` }}
          >
            {Array.from({ length: 48 }).map((_, idx) => {
              const angle = idx * 7.5;
              const inner = idx % 4 === 0 ? 344 : 351;
              const outer = 362;
              const p1 = polarToCartesian(radarCx, radarCy, inner, angle);
              const p2 = polarToCartesian(radarCx, radarCy, outer, angle);
              return (
                <line
                  key={idx}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={
                    idx % 4 === 0
                      ? 'rgba(192, 132, 252, 0.45)'
                      : 'rgba(139, 92, 246, 0.18)'
                  }
                  strokeWidth={idx % 4 === 0 ? '1.4' : '0.9'}
                />
              );
            })}
          </g>

          {/* Concentric 6-Axis Radar Rings */}
          {[55, 110, 165, 220].map((r) => (
            <polygon
              key={r}
              points={buildRingPoints(radarCx, radarCy, r)}
              stroke="rgba(139, 92, 246, 0.2)"
              strokeWidth="1"
              fill="none"
            />
          ))}

          {/* 6 Radial Axis Spokes & Crisp Labels */}
          {RADAR_AXES.map((axis) => {
            const outerPt = polarToCartesian(radarCx, radarCy, 224, axis.angle);
            const labelPt = polarToCartesian(radarCx, radarCy, 252, axis.angle);
            return (
              <g key={axis.label}>
                <line
                  x1={radarCx}
                  y1={radarCy}
                  x2={outerPt.x}
                  y2={outerPt.y}
                  stroke="rgba(139, 92, 246, 0.25)"
                  strokeWidth="1"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="rgba(216, 180, 254, 0.62)"
                  fontSize="12"
                  fontWeight="600"
                  letterSpacing="0.08em"
                >
                  {axis.label.toUpperCase()}
                </text>
              </g>
            );
          })}

          {/* Primary 6-Axis Readiness Polygon */}
          <polygon
            points={buildPolygonPoints(radarCx, radarCy, 1)}
            fill="url(#radar-fill-grad)"
            stroke="#A855F7"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="animate-radar-pulse"
          />

          {/* Glowing Purple Polygon Vertices */}
          {RADAR_AXES.map((axis) => {
            const pt = polarToCartesian(radarCx, radarCy, axis.radius, axis.angle);
            return (
              <g key={axis.label} filter="url(#purple-glow)">
                <circle cx={pt.x} cy={pt.y} r="5.5" fill="#E9D5FF" />
                <circle cx={pt.x} cy={pt.y} r="9.5" stroke="#A855F7" strokeOpacity="0.65" strokeWidth="1.2" fill="none" />
              </g>
            );
          })}

          {/* Edge-to-Edge Vector Telemetry Pathways & Animated Data Pulses (x=0 -> Core -> x=1600) */}
          <path
            d="M 0 245 L 340 245 L 540 375 L 992 500 L 1280 340 L 1600 340"
            stroke="rgba(139, 92, 246, 0.16)"
            strokeWidth="1.4"
            fill="none"
          />
          <path
            d="M 0 245 L 340 245 L 540 375 L 992 500 L 1280 340 L 1600 340"
            stroke="#A855F7"
            strokeOpacity="0.58"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
            className="animate-dash-flow"
          />

          <path
            d="M 0 745 C 240 745, 390 660, 650 615 S 870 540, 992 500 S 1350 705, 1600 705"
            stroke="rgba(139, 92, 246, 0.2)"
            strokeWidth="1.6"
            fill="none"
          />
          <path
            d="M 0 745 C 240 745, 390 660, 650 615 S 870 540, 992 500 S 1350 705, 1600 705"
            stroke="#C084FC"
            strokeOpacity="0.7"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            className="animate-dash-flow"
          />

          {/* Telemetry Pipeline Nodes */}
          {[
            { x: 430, y: 678, label: 'Credentials' },
            { x: 675, y: 610, label: 'Skill Graph' },
            { x: 1320, y: 660, label: 'Offer Ready' },
          ].map((node) => (
            <g key={node.label}>
              <circle
                cx={node.x}
                cy={node.y}
                r="6.5"
                fill="#0B0F19"
                stroke="#C084FC"
                strokeWidth="2"
                filter="url(#purple-glow)"
              />
              <circle cx={node.x} cy={node.y} r="2.5" fill="#E9D5FF" />
              <rect
                x={node.x - 44}
                y={node.y + 14}
                width="88"
                height="21"
                rx="4"
                fill="#0B0F19"
                fillOpacity="0.88"
                stroke="rgba(168, 85, 247, 0.38)"
                strokeWidth="1"
              />
              <text
                x={node.x}
                y={node.y + 25}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#E9D5FF"
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.04em"
              >
                {node.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Subtle Dark-Navy Radial Vignette Behind Left Hero Text for 100% Contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 56% 74% at 24% 48%, rgba(7, 9, 19, 0.78) 0%, rgba(7, 9, 19, 0.52) 48%, transparent 78%)',
          }}
        />
      </div>

      {/* Top Header */}
      <header className="relative z-40 border-b border-purple-500/15 bg-[#070913]/85 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto w-full px-6 sm:px-10 lg:px-16 h-20 flex items-center justify-between gap-6">
          {/* Left: EmployIQ Logo + PLATFORM Badge */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] flex items-center justify-center shadow-md shadow-purple-900/45 border border-purple-400/35">
              <svg
                viewBox="0 0 32 32"
                fill="none"
                className="w-6 h-6"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="employiq-emblem-grad" x1="6" y1="24" x2="26" y2="6" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E9D5FF" />
                    <stop offset="100%" stopColor="#FFFFFF" />
                  </linearGradient>
                </defs>
                {/* Ascending trajectory E-monogram bars */}
                <path
                  d="M8.5 22.5H13.5M8.5 16H17.5M8.5 9.5H21.5"
                  stroke="url(#employiq-emblem-grad)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M8.5 9.5V22.5"
                  stroke="url(#employiq-emblem-grad)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                {/* Ascending vector chevron & neural spark apex */}
                <path
                  d="M15.5 22.5L23.5 14.5M23.5 14.5H19M23.5 14.5V19"
                  stroke="#C084FC"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="24" cy="8.5" r="1.8" fill="#F3E8FF" />
              </svg>
            </div>
            <div>
              <div className="text-lg font-black text-[#F8FAFC] tracking-tight flex items-center gap-2 whitespace-nowrap">
                <span>EmployIQ</span>
                <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-purple-950/90 text-[#C084FC] border border-purple-500/30">
                  PLATFORM
                </span>
              </div>
              <div className="text-xs text-slate-400 font-medium hidden sm:block whitespace-nowrap">
                Skill &amp; Employment Intelligence System
              </div>
            </div>
          </div>

          {/* Right: Sign In, Create Account, Admin */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 border ${
                effectiveModalMode === 'login'
                  ? 'bg-[#0B0F19] text-white border-purple-500/45 shadow-sm'
                  : 'bg-[#0B0F19]/80 text-slate-300 border-purple-500/20 hover:border-purple-400/40 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition bg-[#7C3AED] hover:bg-[#8B5CF6] text-white border border-purple-400/35 shadow-sm shadow-purple-900/40 whitespace-nowrap shrink-0"
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('admin')}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-[#C084FC] border border-purple-500/15 hover:border-purple-500/40 bg-[#0B0F19]/75 transition whitespace-nowrap shrink-0"
            >
              Admin
            </button>
          </div>
        </div>
      </header>

      {/* Thank You Notification Banner after Sign Out */}
      {showThankYouScreen && (
        <div className="relative z-30 bg-purple-950/85 border-b border-purple-500/30 text-purple-100 px-4 py-3 text-center text-xs flex items-center justify-center gap-2">
          <CheckCircle className="w-4 h-4 text-[#C084FC] shrink-0" />
          <span className="font-semibold">
            Thank you for using EmployIQ. Your session has ended securely.
          </span>
          <button
            type="button"
            onClick={() => setShowThankYouScreen(false)}
            className="ml-3 underline text-[#C084FC] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Asymmetric Hero (Right Half Open for Unobstructed Radar Schematic) + Bottom Hairline Capability Bar */}
      <main className="relative z-10 flex-1 flex flex-col justify-between py-10 sm:py-14 px-6 sm:px-10 lg:px-16 max-w-7xl mx-auto w-full">
        <div className="w-full flex-1 flex flex-col justify-center gap-12 lg:gap-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Editorial Hero */}
            <div className="lg:col-span-7 max-w-2xl space-y-6">
              {/* Top Eyebrow Tag */}
              <div
                className="animate-fade-slide-up inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#0B0F19]/85 border border-purple-500/30 text-[11px] font-semibold tracking-[0.12em] text-[#C084FC]"
                style={{ animationDelay: '0ms' }}
              >
                EMPLOYIQ · WORKFORCE READINESS INTELLIGENCE
              </div>

              {/* Catchy Two-Line Editorial Headline & Subtitle */}
              <div className="space-y-4">
                <h1
                  className="animate-fade-slide-up text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] [text-wrap:balance]"
                  style={{ animationDelay: '80ms' }}
                >
                  <span className="block text-[#F8FAFC]">Stop Guessing Your Readiness.</span>
                  <span className="block text-[#A855F7]">Engineer Your Hire.</span>
                </h1>
                <p
                  className="animate-fade-slide-up text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed"
                  style={{ animationDelay: '160ms' }}
                >
                  Turn your skills, projects, and credentials into verified role matches, adaptive
                  preparation roadmaps, and calibrated interview simulations.
                </p>
              </div>

              {/* Action Row */}
              <div
                className="animate-fade-slide-up flex flex-wrap items-center gap-3.5 pt-2"
                style={{ animationDelay: '240ms' }}
              >
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-bold text-sm border border-purple-400/35 shadow-[0_10px_30px_-8px_rgba(124,58,237,0.6)] hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                >
                  <span>Start Readiness Audit</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>

                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0B0F19]/90 hover:bg-[#12172A] text-[#F8FAFC] border border-purple-500/25 hover:border-purple-400/50 font-semibold text-sm transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                >
                  <span>Sign In</span>
                </button>
              </div>
            </div>

            {/* Right Half Intentionally Open for Full-Bleed Radar Schematic */}
            <div className="hidden lg:block lg:col-span-5" aria-hidden="true" />
          </div>

          {/* Sleek Hairline Capability Bar */}
          <section
            aria-label="Platform capabilities"
            className="w-full rounded-xl bg-[#0B0F19]/80 backdrop-blur-md border border-purple-500/20 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-purple-500/15">
              {CAPABILITY_ITEMS.map((item, idx) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="animate-fade-slide-up text-left p-5 sm:p-6 hover:bg-purple-500/[0.04] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A855F7]"
                  style={{ animationDelay: `${300 + idx * 90}ms` }}
                >
                  <div className="text-xs font-bold tracking-wide text-[#C084FC] mb-1.5 tabular-nums">
                    {item.code}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-purple-500/15 bg-[#070913]/90 py-5 text-center text-xs text-slate-500">
        EmployIQ • Empirical Workforce Readiness &amp; Career Intelligence Platform
      </footer>

      {/* Centered Authentication Modal Dialog (Sign In / Create Account / Admin) */}
      {effectiveModalMode !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#050711]/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeAuthModal();
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-label={
            effectiveModalMode === 'admin'
              ? 'Admin Sign In'
              : effectiveModalMode === 'register'
              ? 'Create Candidate Account'
              : 'Candidate Sign In'
          }
        >
          <div className="w-full max-w-md bg-[#0C1021] border border-purple-500/30 rounded-2xl p-6 sm:p-8 shadow-[0_24px_64px_-12px_rgba(124,58,237,0.38)] relative space-y-5 animate-fade-slide-up">
            {/* Close Button */}
            <button
              type="button"
              onClick={closeAuthModal}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-purple-500/10 transition"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {effectiveModalMode === 'admin' ? (
              <div className="space-y-5">
                <div className="pr-8">
                  <h2 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#A855F7]" />
                    <span>Admin Sign-In</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Restricted portal for EmployIQ system administrators.
                  </p>
                </div>

                {adminLoginError && (
                  <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 text-xs rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>{adminLoginError}</span>
                  </div>
                )}

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">Admin Email</label>
                    <input
                      ref={adminEmailInputRef}
                      type="email"
                      required
                      placeholder="admin@employiq.ai"
                      value={adminLoginEmail}
                      onChange={(e) => setAdminLoginEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">Password</label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={adminLoginPassword}
                      onChange={(e) => setAdminLoginPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAdminLoginEmail('admin@employiq.ai');
                        setAdminLoginPassword('Admin@123');
                        setAdminLoginError('');
                      }}
                      className="text-[11px] text-[#C084FC] hover:underline"
                    >
                      Fill default admin credentials
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-bold text-xs rounded-lg transition shadow-md flex items-center justify-center gap-2"
                  >
                    <span>Sign In to Admin Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div>
                {/* Candidate Form Tabs */}
                <div className="flex border-b border-purple-500/15 mb-6 pr-6">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className={`flex-1 pb-3 text-xs font-bold transition border-b-2 whitespace-nowrap ${
                      effectiveModalMode === 'login'
                        ? 'border-[#A855F7] text-[#F8FAFC]'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Candidate Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className={`flex-1 pb-3 text-xs font-bold transition border-b-2 whitespace-nowrap ${
                      effectiveModalMode === 'register'
                        ? 'border-[#A855F7] text-[#F8FAFC]'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* SIGN IN FORM */}
                {effectiveModalMode === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#F8FAFC]">Sign In to Workspace</h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Access your Career Readiness Score and Placement Roadmap.
                      </p>
                    </div>

                    {loginError && (
                      <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 text-xs rounded-lg flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                        <span>{loginError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">Email Address</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          ref={loginEmailInputRef}
                          type="email"
                          required
                          placeholder="candidate@example.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">Password</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-bold text-xs rounded-lg transition shadow-md flex items-center justify-center gap-2"
                    >
                      <span>Sign In &amp; Open Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail('demo.candidate@employiq.org');
                          setLoginPassword('Password123');
                          setLoginError('');
                        }}
                        className="text-[11px] text-[#C084FC] hover:underline"
                      >
                        Click to pre-fill candidate demo credentials
                      </button>
                    </div>
                  </form>
                )}

                {/* CREATE ACCOUNT FORM */}
                {effectiveModalMode === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                        Create Candidate Account
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Register to enter your own candidate profile.
                      </p>
                    </div>

                    {registerError && (
                      <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 text-xs rounded-lg flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                        <span>{registerError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          ref={registerNameInputRef}
                          type="text"
                          required
                          placeholder="Your full name"
                          value={registerName}
                          onChange={(e) => setRegisterName(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">Email Address</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          type="email"
                          required
                          placeholder="your.email@example.com"
                          value={registerEmail}
                          onChange={(e) => setRegisterEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-300">Password</label>
                        <input
                          type="password"
                          required
                          placeholder="Min 8 chars"
                          value={registerPassword}
                          onChange={(e) => setRegisterPassword(e.target.value)}
                          className="w-full px-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-300">Confirm</label>
                        <input
                          type="password"
                          required
                          placeholder="Re-enter password"
                          value={registerConfirm}
                          onChange={(e) => setRegisterConfirm(e.target.value)}
                          className="w-full px-3 py-2 bg-[#070913] border border-purple-500/20 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-bold text-xs rounded-lg transition shadow-md flex items-center justify-center gap-2"
                    >
                      <span>Create Account &amp; Open Profile</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
