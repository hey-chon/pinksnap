import { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation } from 'wouter';
import { TopNav } from '@/components/layout';
import { X } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { useCamera } from '@/hooks/use-camera';
import { getStripGeometry } from '@/lib/customization';
import { CanonCamera } from '@/components/canon-camera';
import { triggerTheaterCurtainReveal } from '@/components/theater-curtain';

const LAYOUT_META = {
  'vertical-4': { label: 'Classic Strip', count: 4, cols: 'grid-cols-1' },
  'quad-4': { label: 'Quad Grid', count: 4, cols: 'grid-cols-2' },
  'horizontal-3': { label: 'Wide Three', count: 3, cols: 'grid-cols-3' },
} as const;

function createDemoShot(index: number) {
  const colors = [
    ['#ffd5e6', '#cceaff'],
    ['#d7f5f0', '#ead6ff'],
    ['#ffe0c7', '#ffd2ed'],
    ['#d6e4ff', '#f9d7e8'],
  ];
  const [start, end] = colors[index % colors.length];
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
      <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs>
      <rect width="1200" height="900" fill="url(#g)"/>
      <circle cx="600" cy="350" r="145" fill="#fff" fill-opacity=".55"/>
      <rect x="520" y="342" width="160" height="120" rx="24" fill="#fff" fill-opacity=".8"/>
      <circle cx="600" cy="402" r="35" fill="${start}"/>
      <circle cx="650" cy="365" r="10" fill="${end}"/>
      <text x="600" y="610" text-anchor="middle" font-family="Inter, sans-serif" font-size="42" font-weight="800" fill="#4d3c5b">DEMO SHOT ${index + 1}</text>
      <text x="600" y="665" text-anchor="middle" font-family="Inter, sans-serif" font-size="24" fill="#4d3c5b" opacity=".7">Camera preview fallback</text>
    </svg>
  `)}`;
}

export default function Studio() {
  const [, setLocation] = useLocation();
  const { layout, shots, addShot, removeShot } = useAppContext();
  const { videoRef, startCamera, stopCamera, captureFrame, error } = useCamera();

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(true);

  const timerRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const sequenceRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<HTMLSpanElement>(null);
  const curtainTriggeredRef = useRef(false);

  const layoutMeta = LAYOUT_META[layout] ?? LAYOUT_META['vertical-4'];
  const maxShots = layoutMeta.count;
  const geom = getStripGeometry(layout);

  // Preload velvet curtain asset so the reveal has zero decode delay
  useEffect(() => {
    const img = new Image();
    img.src = '/theater-curtain.jpg';
  }, []);

  // Detect if we're in retake mode (only valid when returning from /edit with remaining shots)
  const [isRetaking] = useState(
    () => sessionStorage.getItem('ps_retaking') === '1' && shots.length > 0,
  );

  useEffect(() => {
    if (shots.length === 0) {
      sessionStorage.removeItem('ps_retaking');
    }
    if (shots.length >= maxShots && !isCapturing && !curtainTriggeredRef.current) {
      sessionStorage.removeItem('ps_retaking');
      setLocation('/edit', { replace: true });
    }
  }, [shots.length, maxShots, isCapturing, setLocation]);

  // Start camera only once on mount — NOT on every shots.length change
  useEffect(() => {
    startCamera();
  }, [startCamera]);

  const cancelSequence = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (sequenceRef.current) {
      clearTimeout(sequenceRef.current);
      sequenceRef.current = null;
    }
    setIsCapturing(false);
    setCountdown(null);
  }, []);

  useEffect(() => {
    return () => {
      sessionStorage.removeItem('ps_retaking');
      cancelSequence();
      stopCamera();
    };
  }, [cancelSequence, stopCamera]);

  const startSequence = useCallback(() => {
    if (isCapturing || shots.length >= maxShots) return;

    setIsCapturing(true);
    let currentShot = shots.length;

    const takeNextShot = () => {
      if (currentShot >= maxShots) {
        curtainTriggeredRef.current = true;
        setIsCapturing(false);
        sequenceRef.current = setTimeout(() => {
          sessionStorage.removeItem('ps_retaking');
          triggerTheaterCurtainReveal(() => setLocation('/edit'));
        }, 450);
        return;
      }

      let count = 3;
      setCountdown(count);

      timerRef.current = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdown(count);
        } else if (count === 0) {
          setCountdown(0);
        } else {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setCountdown(null);

          if (flashEnabled) {
            const flash = document.getElementById('camera-flash');
            if (flash) {
              flash.classList.remove('opacity-0');
              flash.classList.add('opacity-100');
              setTimeout(() => {
                flash.classList.remove('opacity-100');
                flash.classList.add('opacity-0');
              }, 150);
            }
          }

          // Keep the sequence moving if a camera frame is not ready at the
          // exact countdown moment, especially on iPhone Safari.
          const capturedDataUrl = demoMode
            ? createDemoShot(currentShot)
            : captureFrame() || createDemoShot(currentShot);
          if (capturedDataUrl) {
            addShot(capturedDataUrl);
            currentShot++;
          }

          sequenceRef.current = setTimeout(takeNextShot, 1500);
        }
      }, 1000);
    };

    takeNextShot();
  }, [isCapturing, shots.length, maxShots, captureFrame, addShot, setLocation, flashEnabled, demoMode]);

  const restartCamera = async () => {
    cancelSequence();
    stopCamera();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await startCamera();
  };

  const showDemoPrompt = Boolean(error) && !demoMode;

  // Proportional sizing so the live preview always matches the real chosen layout
  const stripCardWidthClass =
    layout === 'vertical-4'
      ? 'w-[136px] sm:w-[156px] lg:w-[205px]'
      : layout === 'quad-4'
      ? 'w-[236px] sm:w-[272px] lg:w-[335px]'
      : 'w-[286px] sm:w-[340px] lg:w-[390px]';

  return (
    <div
      ref={studioRef}
      className="relative flex flex-col min-h-[100svh] lg:h-[100dvh] overflow-x-hidden overflow-y-auto lg:overflow-hidden overscroll-none touch-manipulation bg-[radial-gradient(circle_at_18%_12%,#fff8fb_0%,#ffeff6_46%,#ffe2ee_100%)]"
    >
      {/* Subtle ambient light halos clipped to viewport so iOS never pans horizontally */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.9)_0%,transparent_70%)]"
        />
        <div
          className="absolute -bottom-28 right-[-6%] w-[460px] h-[460px] rounded-full bg-[radial-gradient(circle,rgba(245,61,137,0.12)_0%,transparent_68%)]"
        />
      </div>

      <div
        id="camera-flash"
        className="fixed inset-0 bg-white z-[100] opacity-0 pointer-events-none transition-opacity duration-150 ease-out"
      />

      <TopNav
        backTo={isRetaking ? undefined : '/setup'}
        onBack={isRetaking ? () => window.location.reload() : undefined}
      />

      <main className="relative z-10 flex-1 lg:overflow-hidden flex flex-col items-center lg:justify-center px-3 sm:px-6 lg:px-10 py-4 sm:py-6">
        <div className="w-full max-w-6xl lg:max-w-7xl mx-auto">
          {/* Main Workspace: Centered flex group on desktop so left & right margins are equal across all layouts */}
          <div className="flex flex-col lg:flex-row items-center lg:justify-center gap-0 lg:gap-12 xl:gap-16">
            {/* Left Column: Studio Header tucked right above the larger Canon Camera */}
            <div className="relative z-20 lg:z-auto w-full lg:w-[680px] xl:w-[780px] lg:shrink-0 lg:-translate-x-5 flex flex-col items-center lg:items-start">
              <header className="flex flex-col items-center lg:items-start text-center lg:text-left px-1 mb-2 sm:mb-4 w-full max-w-[440px] sm:max-w-[640px] lg:max-w-none mx-auto">
                <p className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.26em] text-[#1c1018]/70 mb-0.5">
                  02 · Studio
                </p>
                <h1 className="font-hero text-2xl sm:text-3xl lg:text-4xl font-black tracking-[-0.03em] text-[#1c1018] leading-tight">
                  {isRetaking ? 'Retake your shot' : 'Capture your strip'}
                </h1>
              </header>

              <div className="w-full max-w-full sm:max-w-xl lg:max-w-none">
                <CanonCamera
                  videoRef={videoRef}
                  isCapturing={isCapturing}
                  countdown={countdown}
                  countdownRef={countdownRef}
                  flashEnabled={flashEnabled}
                  setFlashEnabled={setFlashEnabled}
                  restartCamera={restartCamera}
                  startSequence={startSequence}
                  cancelSequence={cancelSequence}
                  showDemoPrompt={showDemoPrompt}
                  demoMode={demoMode}
                  setDemoMode={setDemoMode}
                  error={error}
                  shotsCount={shots.length}
                  maxShots={maxShots}
                />
              </div>
            </div>

            {/* Right Column: Real Photobooth Strip Preview (tucks under camera like a print on mobile) */}
            <aside
              aria-label="Live strip preview"
              className="relative z-10 lg:z-auto w-full lg:w-auto lg:shrink-0 flex flex-col items-center gap-2.5 lg:gap-3 -mt-7 sm:-mt-9 lg:mt-0"
            >
              <div className="order-2 lg:order-1 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1c1018]/65">
                <span>{layoutMeta.label}</span>
                <span className="text-[#1c1018]/25">·</span>
                <span className="tabular-nums text-[#1c1018]">
                  {shots.length} / {maxShots}
                </span>
              </div>

              <div
                className={`order-1 lg:order-2 ${stripCardWidthClass} rounded-[6px] p-2.5 sm:p-3 border border-black/10 bg-white shadow-[0_18px_40px_-16px_rgba(28,16,24,0.32)] flex flex-col transition-transform duration-300 lg:rotate-1`}
                style={{ aspectRatio: `${geom.width} / ${geom.height}` }}
              >
                <div className={`grid ${layoutMeta.cols} gap-1.5 sm:gap-2 w-full`}>
                  {Array.from({ length: maxShots }).map((_, i) => {
                    const shot = shots[i];
                    return (
                      <div
                        key={i}
                        data-testid={`studio-shot-${i + 1}`}
                        className={`relative aspect-[4/3] rounded-[4px] overflow-hidden border transition-colors ${
                          shot
                            ? 'border-black/15 bg-white shadow-inner'
                            : 'border-black/[0.08] bg-[#f5eff2]'
                        }`}
                      >
                        {shot && (
                          <>
                            <img
                              src={shot}
                              alt={`Shot ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeShot(i)}
                              className="absolute top-1 right-1 bg-black/65 hover:bg-red-500 text-white rounded-full p-0.5 transition-colors z-10 cursor-pointer"
                              title="Retake this shot"
                              aria-label={`Retake shot ${i + 1}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Real bottom strip footer matching getStripGeometry */}
                <div className="flex-1 flex items-center justify-center pt-2">
                  <span className="font-mono text-[8px] sm:text-[9px] font-black tracking-[0.26em] text-[#1c1018]/75 uppercase">
                    PINKSNAP
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
