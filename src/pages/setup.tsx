import { Link } from 'wouter';
import { TopNav, BottomNav } from '@/components/layout';
import { ArrowRight, Check } from 'lucide-react';
import { useAppContext, LayoutType } from '@/lib/store';
import { getStripGeometry } from '@/lib/customization';

interface LayoutOption {
  id: LayoutType;
  name: string;
  shots: number;
  description: string;
}

const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'vertical-4',
    name: 'Classic Strip',
    shots: 4,
    description: 'Four 4:3 frames stacked in a tall strip.',
  },
  {
    id: 'quad-4',
    name: 'Quad Grid',
    shots: 4,
    description: 'Four 4:3 frames in a 2×2 grid.',
  },
  {
    id: 'horizontal-3',
    name: 'Wide Three',
    shots: 3,
    description: 'Three 4:3 frames side by side.',
  },
];

function RealStripPreview({ id, active }: { id: LayoutType; active: boolean }) {
  const geom = getStripGeometry(id);

  // Scale proportionally so every strip keeps its exact real aspect ratio
  const sizeClass =
    id === 'vertical-4'
      ? 'h-[172px] sm:h-[192px] w-auto'
      : id === 'quad-4'
      ? 'w-[162px] sm:w-[180px] h-auto'
      : 'w-[196px] sm:w-[224px] h-auto';

  const footerCenterY = geom.height - geom.footer / 2 + 6;

  return (
    <svg
      viewBox={`0 0 ${geom.width} ${geom.height}`}
      className={`${sizeClass} drop-shadow-[0_14px_26px_rgba(24,12,18,0.14)] transition-transform duration-300 ${
        active ? '-translate-y-1 scale-[1.03]' : 'group-hover:-translate-y-0.5'
      }`}
      aria-hidden="true"
    >
      {/* Actual white photobooth paper card */}
      <rect
        x="0"
        y="0"
        width={geom.width}
        height={geom.height}
        rx="28"
        fill="#ffffff"
        stroke={active ? '#f53d89' : 'rgba(28, 16, 24, 0.12)'}
        strokeWidth={active ? '10' : '6'}
      />

      {/* Exact 4:3 photo slots from getStripGeometry */}
      {geom.positions.map((pos, idx) => (
        <g key={idx}>
          <rect
            x={pos.x}
            y={pos.y}
            width={geom.shotWidth}
            height={geom.shotHeight}
            rx={geom.radius}
            fill={active ? '#ffeaf2' : '#f5eff2'}
            stroke={active ? 'rgba(245, 61, 137, 0.35)' : 'rgba(28, 16, 24, 0.08)'}
            strokeWidth="4"
          />
          <text
            x={pos.x + geom.shotWidth / 2}
            y={pos.y + geom.shotHeight / 2 + 18}
            textAnchor="middle"
            fill={active ? '#f53d89' : 'rgba(28, 16, 24, 0.3)'}
            fontSize="64"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {idx + 1}
          </text>
        </g>
      ))}

      {/* Real bottom PINKSNAP footer */}
      <text
        x={geom.width / 2}
        y={footerCenterY}
        textAnchor="middle"
        fill={active ? '#f53d89' : '#1c1018'}
        fontSize={id === 'vertical-4' ? '56' : '64'}
        fontWeight="900"
        letterSpacing="10"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        PINKSNAP
      </text>
    </svg>
  );
}

export default function Setup() {
  const { layout, setLayout, clearShots } = useAppContext();

  return (
    <div className="flex flex-col h-[100dvh]">
      <TopNav backTo="/" />

      <main className="flex-1 overflow-y-auto flex flex-col items-center lg:justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-2xl md:max-w-[68rem]">
          {/* Clean Solid Black Header */}
          <header className="text-center md:text-left mb-7 sm:mb-9 lg:mb-10">
            <p className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em] text-[#1c1018] mb-2">
              01 · Format
            </p>
            <h1 className="font-hero text-2xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] text-[#1c1018] leading-tight">
              Pick your strip layout
            </h1>
          </header>

          {/* 3 Clean Format Cards with Real Proportional Strips */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            {LAYOUT_OPTIONS.map((option) => {
              const isSelected = layout === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLayout(option.id)}
                  data-testid={`button-layout-${option.id}`}
                  aria-pressed={isSelected}
                  className={`group relative rounded-3xl p-5 sm:p-6 lg:p-8 text-left transition-all duration-200 flex flex-col justify-between border focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/35 cursor-pointer ${
                    isSelected
                      ? 'bg-white border-primary shadow-[0_20px_44px_-18px_rgba(245,61,137,0.34)] ring-1 ring-primary/25'
                      : 'bg-white/75 hover:bg-white border-black/8 hover:border-black/15 shadow-xs'
                  }`}
                >
                  {/* Top check indicator */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                        isSelected ? 'text-primary' : 'text-foreground/45'
                      }`}
                    >
                      {option.shots} shots
                    </span>

                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-primary text-white shadow-sm shadow-primary/30'
                          : 'border border-black/15 text-transparent group-hover:border-primary/40'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </div>

                  {/* Exact-proportioned real strip stage */}
                  <div className="h-[212px] sm:h-[238px] rounded-2xl bg-[#f8f3f5] flex items-center justify-center mb-5 p-3">
                    <RealStripPreview id={option.id} active={isSelected} />
                  </div>

                  {/* Title & description */}
                  <div>
                    <h2 className="font-mono text-base sm:text-lg font-bold tracking-tight text-foreground mb-1.5">
                      {option.name}
                    </h2>
                    <p className="font-mono text-xs text-foreground/60 leading-relaxed">
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Direct White CTA Button with surrounding animated RGB wave light */}
          <div className="mt-8 sm:mt-10 pb-10 lg:pb-0 flex justify-center md:justify-end">
            <style>{`
              @keyframes ps-rgb-wave {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
              }
              .ps-rgb-ring {
                background: linear-gradient(90deg, #f53d89, #ff85c0, #a855f7, #38bdf8, #ff6aa6, #f53d89);
                background-size: 260% 100%;
                animation: ps-rgb-wave 4s linear infinite;
              }
            `}</style>
            <div className="relative w-full sm:w-auto inline-flex group p-[4px] rounded-full ps-rgb-ring shadow-[0_8px_28px_-6px_rgba(245,61,137,0.38)]">
              <div
                className="pointer-events-none absolute -inset-2 rounded-full ps-rgb-ring blur-lg opacity-70 group-hover:opacity-100 transition-opacity duration-300"
                aria-hidden="true"
              />
              <Link
                href="/studio"
                onClick={() => clearShots()}
                data-testid="link-continue"
                className="relative w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-white text-[#1c1018] font-mono font-bold text-xs tracking-[0.2em] uppercase hover:bg-[#fffafd] active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
              >
                <span>Continue to Studio</span>
                <ArrowRight className="w-4 h-4 text-primary transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
