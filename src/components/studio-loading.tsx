import { useEffect } from 'react';
import { useLocation } from 'wouter';

export default function StudioLoading() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    sessionStorage.removeItem('receipt_completed');
    sessionStorage.removeItem('ps_intent_start');

    const timer = setTimeout(() => {
      sessionStorage.setItem('ps_has_loaded', 'true');
      setLocation('/setup', { replace: true });
    }, 3100);

    return () => clearTimeout(timer);
  }, [setLocation]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#fff2f7] via-[#ffd9e9] to-[#ffafd0]"
      role="status"
      aria-label="Loading PinkSnap"
    >
      <style>{`
        @keyframes ps-ball-smash {
          0%, 100% {
            transform: translate3d(-50%, -62px, 0) scale(1, 1);
            animation-timing-function: cubic-bezier(0.55, 0.05, 0.75, 0.25);
          }
          42% {
            transform: translate3d(-50%, -6px, 0) scale(1.18, 0.78);
            animation-timing-function: cubic-bezier(0.22, 0.85, 0.36, 1);
          }
          54% {
            transform: translate3d(-50%, -18px, 0) scale(0.92, 1.1);
            animation-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
          }
        }
        @keyframes ps-word-squash {
          0%, 36%, 68%, 100% {
            transform: scale(1, 1) translateY(0);
          }
          43% {
            transform: scale(1.06, 0.86) translateY(5px);
            animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
          }
          56% {
            transform: scale(0.98, 1.04) translateY(-2px);
          }
        }
      `}</style>

      <main className="relative flex flex-col items-center justify-center select-none px-6">
        <div className="relative inline-flex items-center justify-center">
          {/* Bouncing ball smashing onto PINKSNAP */}
          <div
            className="pointer-events-none absolute left-1/2 -top-2 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-white via-[#ff6ba8] to-[#e01e70] shadow-[0_6px_18px_rgba(245,61,137,0.45)] ring-2 ring-white/70"
            style={{
              animation: 'ps-ball-smash 1.15s infinite',
              willChange: 'transform',
            }}
            aria-hidden="true"
          />

          {/* Big PINKSNAP wordmark */}
          <h1
            className="font-hero text-6xl sm:text-8xl md:text-9xl font-black tracking-[-0.04em] leading-none uppercase origin-bottom drop-shadow-[0_10px_28px_rgba(245,61,137,0.22)]"
            style={{
              animation: 'ps-word-squash 1.15s infinite',
              willChange: 'transform',
            }}
          >
            <span className="text-[#1a0f14]">PINK</span>
            <span className="text-[#f53d89]">SNAP</span>
          </h1>
        </div>
      </main>
    </div>
  );
}