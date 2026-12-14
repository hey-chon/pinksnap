import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';

const LETTERS = [
  { char: 'P', accent: false },
  { char: 'I', accent: false },
  { char: 'N', accent: false },
  { char: 'K', accent: false },
  { char: 'S', accent: true },
  { char: 'N', accent: true },
  { char: 'A', accent: true },
  { char: 'P', accent: true },
];

export default function StudioLoading() {
  const [, setLocation] = useLocation();
  const ballRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const rippleRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    sessionStorage.removeItem('receipt_completed');
    sessionStorage.removeItem('ps_intent_start');

    const timer = setTimeout(() => {
      sessionStorage.setItem('ps_has_loaded', 'true');
      setLocation('/setup', { replace: true });
    }, 3100);

    return () => clearTimeout(timer);
  }, [setLocation]);

  useEffect(() => {
    const ball = ballRef.current;
    if (!ball) return;

    let rafId = 0;
    let fromIdx = 0;
    let toIdx = Math.floor(Math.random() * (LETTERS.length - 1)) + 1;
    let hopStart = performance.now();
    const hopDuration = 520;
    const impactStates = new Array<number>(LETTERS.length).fill(0);
    const cachedCenters = new Float32Array(LETTERS.length);
    const cachedTops = new Float32Array(LETTERS.length);

    const measureLetters = () => {
      for (let i = 0; i < LETTERS.length; i++) {
        const el = letterRefs.current[i];
        if (!el) continue;
        cachedCenters[i] = el.offsetLeft + el.offsetWidth / 2;
        cachedTops[i] = el.offsetTop;
      }
    };

    measureLetters();
    window.addEventListener('resize', measureLetters, { passive: true });

    const pickNextIndex = (current: number) => {
      let next = Math.floor(Math.random() * LETTERS.length);
      if (next === current) {
        next = (current + 1 + Math.floor(Math.random() * (LETTERS.length - 1))) % LETTERS.length;
      }
      return next;
    };

    const tick = (now: number) => {
      const elapsed = now - hopStart;
      let t = elapsed / hopDuration;

      if (t >= 1) {
        impactStates[toIdx] = now;
        fromIdx = toIdx;
        toIdx = pickNextIndex(fromIdx);
        hopStart = now;
        t = 0;
      }

      const startX = cachedCenters[fromIdx];
      const endX = cachedCenters[toIdx];
      const baseTop = cachedTops[toIdx];

      // Smooth horizontal travel + parabolic jump arc
      const x = startX + (endX - startX) * t;
      const dist = Math.abs(endX - startX);
      const arcHeight = Math.min(110, Math.max(54, 48 + dist * 0.25));
      const yOffset = -4 * t * (1 - t) * arcHeight;

      // Subtle squash near takeoff/landing
      let sx = 1;
      let sy = 1;
      if (t < 0.12) {
        const k = 1 - t / 0.12;
        sx = 1 + 0.2 * k;
        sy = 1 - 0.22 * k;
      } else if (t > 0.88) {
        const k = (t - 0.88) / 0.12;
        sx = 1 + 0.16 * k;
        sy = 1 - 0.18 * k;
      } else {
        sx = 0.94;
        sy = 1.08;
      }

      ball.style.transform = `translate3d(${x.toFixed(1)}px, ${(baseTop + yOffset).toFixed(1)}px, 0) translate(-50%, -88%) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      // Animate letter squash & lightweight impact ring on landing
      for (let i = 0; i < LETTERS.length; i++) {
        const el = letterRefs.current[i];
        const ripple = rippleRefs.current[i];
        if (!el) continue;
        const hitAt = impactStates[i];
        if (!hitAt) {
          el.style.transform = '';
          if (ripple) ripple.style.opacity = '0';
          continue;
        }
        const age = now - hitAt;
        if (age > 240) {
          impactStates[i] = 0;
          el.style.transform = '';
          if (ripple) ripple.style.opacity = '0';
        } else {
          const p = age / 240;
          const wave = Math.sin(p * Math.PI) * (1 - p * 0.65);
          const lsy = 1 - 0.16 * wave;
          const lsx = 1 + 0.08 * wave;
          const ldy = 4 * wave;
          el.style.transform = `translate3d(0, ${ldy.toFixed(2)}px, 0) scale(${lsx.toFixed(3)}, ${lsy.toFixed(3)})`;

          if (ripple) {
            const rScale = 0.45 + p * 1.35;
            const rOpacity = (1 - p) * 0.85;
            ripple.style.opacity = rOpacity.toFixed(2);
            ripple.style.transform = `translate3d(-50%, -50%, 0) scale(${rScale.toFixed(2)})`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureLetters);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#fff2f7] via-[#ffd9e9] to-[#ffafd0]"
      role="status"
      aria-label="Loading PinkSnap"
    >
      <style>{`
        @keyframes ps-outline-spark {
          0% {
            stroke-dashoffset: 240;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        .ps-letter-spark-stroke {
          stroke-dasharray: 42 198;
          animation: ps-outline-spark 2.2s linear infinite;
        }
      `}</style>
      <main className="relative flex flex-col items-center justify-center select-none px-6">
        <div className="relative inline-flex items-baseline justify-center">
          {/* Bouncing solid pink ball jumping randomly onto PINKSNAP letters */}
          <div
            ref={ballRef}
            className="pointer-events-none absolute left-0 top-0 w-3 h-3 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-full bg-[#f53d89] shadow-[0_6px_16px_rgba(245,61,137,0.35)] will-change-transform z-20"
            aria-hidden="true"
          />

          {/* Big PINKSNAP wordmark split into individual smashable letters with glowing outline spark */}
          <h1 className="font-hero text-4xl sm:text-7xl md:text-9xl font-black tracking-[-0.03em] leading-none uppercase flex items-baseline">
            {LETTERS.map((item, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                className={`relative inline-block origin-bottom will-change-transform ${
                  item.accent ? 'text-[#f53d89]' : 'text-[#1a0f14]'
                }`}
              >
                <span
                  ref={(el) => {
                    rippleRefs.current[idx] = el;
                  }}
                  className="pointer-events-none absolute left-1/2 top-0 w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-[#f53d89]/80 opacity-0 will-change-transform z-10"
                  aria-hidden="true"
                />
                {item.char}
                <svg
                  viewBox="0 0 100 110"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <text
                    x="50"
                    y="56"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="none"
                    stroke={item.accent ? '#ffffff' : '#ff5ca3'}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="ps-letter-spark-stroke"
                    style={{
                      fontFamily: 'inherit',
                      fontSize: '104px',
                      fontWeight: 900,
                      animationDelay: `${idx * -0.22}s`,
                    }}
                  >
                    {item.char}
                  </text>
                </svg>
              </span>
            ))}
          </h1>
        </div>

        <p className="mt-5 font-mono text-[11px] sm:text-xs font-bold tracking-[0.28em] uppercase text-[#1a0f14]/65">
          PLEASE WAIT...
        </p>
      </main>
    </div>
  );
}