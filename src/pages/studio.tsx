import { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation } from 'wouter';
import { TopNav } from '@/components/layout';
import { X } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { useCamera } from '@/hooks/use-camera';
import { getFrameOption, getStripGeometry } from '@/lib/customization';
import { CanonCamera } from '@/components/canon-camera';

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
  const { layout, frame, shots, addShot, removeShot } = useAppContext();
  const { videoRef, startCamera, stopCamera, captureFrame, error } = useCamera();

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(true);

  const timerRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const sequenceRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<HTMLSpanElement>(null);

  const layoutMeta = LAYOUT_META[layout] ?? LAYOUT_META['vertical-4'];
  const maxShots = layoutMeta.count;
  const geom = getStripGeometry(layout);

  // Detect if we're in retake mode (came from /edit retake flow)
  const [isRetaking] = useState(() => sessionStorage.getItem('ps_retaking') === '1');

  useEffect(() => {
    if (shots.length >= maxShots) {
      sessionStorage.removeItem('ps_retaking');
      setLocation('/edit', { replace: true });
    }
  }, [shots.length, maxShots, setLocation]);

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
        setIsCapturing(false);
        sequenceRef.current = setTimeout(() => setLocation('/edit'), 1000);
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
  const stripBgClass = getFrameOption(frame).className;

  const statusText =
    countdown === null
      ? shots.length === 0
        ? 'Ready when you are'
        : `${maxShots - shots.length} ${maxShots - shots.length === 1 ? 'shot' : 'shots'} left`
      : countdown === 0
      ? 'Smile!'
      : 'Get ready...';

  // Proportional sizing so the live preview always matches the real chosen layout
  const stripCardWidthClass =
    layout === 'vertical-4'
      ? 'w-[128px] sm:w-[144px] lg:w-[156px]'
      : layout === 'quad-4'
      ? 'w-[228px] sm:w-[260px] lg:w-[272px]'
      : 'w-[280px] sm:w-[340px] lg:w-[320px]';

  return (
    <div
      ref={studioRef}
      className="relative flex flex-col min-h-[100dvh] lg:h-[100dvh] overflow-y-auto lg:overflow-hidden bg-[radial-gradient(circle_at_18%_12%,#fff8fb_0%,#ffeff6_46%,#ffe2ee_100%)]"
    >
      {/* Subtle ambient light halos matching the Layout page (no RGB glow) */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.9)_0%,transparent_70%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 right-[-6%] w-[460px] h-[460px] rounded-full bg-[radial-gradient(circle,rgba(245,61,137,0.12)_0%,transparent_68%)]"
        aria-hidden="true"
      />

      <div
        id="camera-flash"
        className="fixed inset-0 bg-white z-[100] opacity-0 pointer-events-none transition-opacity duration-150 ease-out"
      />

      <TopNav
        backTo={isRetaking ? undefined : '/setup'}
        onBack={isRetaking ? () => window.location.reload() : undefined}
      />

      <main className="relative z-10 flex-1 overflow-y-auto lg:overflow-hidden flex flex-col items-center lg:justify-center px-3 sm:px-6 lg:px-10 py-4 sm:py-5 lg:py-6">
        <div className="w-full max-w-6xl flex flex-col gap-4 sm:gap-5 lg:gap-6">
          {/* Clean Studio Header matching Layout page typography */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 text-center sm:text-left px-1">
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.26em] text-[#1c1018]/70 mb-1">
                02 · Studio
              </p>
              <h1 className="font-hero text-2xl sm:text-3xl lg:text-4xl font-black tracking-[-0.03em] text-[#1c1018] leading-tight">
                {isRetaking ? 'Retake your shot' : 'Capture your strip'}
              </h1>
            </div>

            <div className="inline-flex items-center justify-center sm:justify-end gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1c1018]/75">
              <span
                className={`w-2 h-2 rounded-full ${
                  countdown !== null ? 'bg-primary animate-pulse' : 'bg-[#1c1018]/30'
                }`}
                aria-hidden="true"
              />
              <span>{statusText}</span>
            </div>
          </header>

          {/* Main Workspace: Canon Camera + Real Live Layout Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
            {/* Authentic Y2K Canon Digital Camera (preserved asset) */}
            <div className="lg:col-span-8 flex flex-col items-center justify-center w-full">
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

            {/* Real Proportional Strip Preview Tray */}
            <aside
              aria-label="Live strip preview"
              className="lg:col-span-4 w-full flex flex-col items-center"
            >
              <div className="w-full max-w-md lg:max-w-none rounded-3xl bg-white/80 backdrop-blur-md border border-black/[0.08] p-4 sm:p-5 lg:p-6 shadow-[0_18px_40px_-24px_rgba(28,16,24,0.22)] flex flex-col items-center">
                {/* Tray Header */}
                <div className="w-full flex items-center justify-between gap-2 pb-3 mb-4 border-b border-black/[0.06]">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#1c1018]/45">
                      Live Strip
                    </p>
                    <p className="font-mono text-xs font-bold text-[#1c1018]">
                      {layoutMeta.label}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold tabular-nums px-2.5 py-1 rounded-full bg-black/[0.04] text-[#1c1018]">
                    {shots.length}/{maxShots}
                  </span>
                </div>

                {/* Actual Photobooth Strip Geometry Preview */}
                <div
                  className={`${stripCardWidthClass} rounded-[10px] p-2 sm:p-2.5 border border-black/10 shadow-[0_14px_30px_-14px_rgba(28,16,24,0.25)] flex flex-col transition-all duration-300 ${
                    stripBgClass || 'bg-white'
                  }`}
                  style={{ aspectRatio: `${geom.width} / ${geom.height}` }}
                >
                  <div className={`grid ${layoutMeta.cols} gap-1.5 w-full`}>
                    {Array.from({ length: maxShots }).map((_, i) => {
                      const shot = shots[i];
                      const isNext = i === shots.length && !shot;
                      return (
                        <div
                          key={i}
                          data-testid={`studio-shot-${i + 1}`}
                          className={`relative aspect-[4/3] rounded-[4px] overflow-hidden border transition-colors ${
                            shot
                              ? 'border-black/10 bg-white'
                              : isNext
                              ? 'border-primary/60 bg-primary/[0.06]'
                              : 'border-black/[0.08] bg-black/[0.03]'
                          }`}
                        >
                          {shot ? (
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
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <span
                                className={`font-mono text-[10px] font-bold ${
                                  isNext ? 'text-primary' : 'text-[#1c1018]/25'
                                }`}
                              >
                                0{i + 1}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Real bottom strip footer matching getStripGeometry */}
                  <div className="flex-1 flex items-center justify-center pt-1.5">
                    <span className="font-mono text-[8px] sm:text-[9px] font-black tracking-[0.26em] text-[#1c1018]/75 uppercase">
                      PINKSNAP
                    </span>
                  </div>
                </div>

                {/* Helpful caption for retaking */}
                <p className="mt-4 font-mono text-[10px] text-[#1c1018]/45 text-center leading-relaxed">
                  {shots.length > 0
                    ? 'Tap × on any photo to retake it before editing.'
                    : 'Press the shutter on the camera to start capturing.'}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
