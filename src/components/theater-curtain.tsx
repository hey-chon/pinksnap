import { useEffect, useRef, useState } from 'react';

const CURTAIN_EVENT = 'ps:theater-curtain';

interface CurtainEventDetail {
  onCovered?: () => void;
}

/**
 * Triggers the full-screen velvet theater curtain close -> route swap -> organic curved drape reveal.
 */
export function triggerTheaterCurtainReveal(onCovered: () => void) {
  window.dispatchEvent(
    new CustomEvent<CurtainEventDetail>(CURTAIN_EVENT, {
      detail: { onCovered },
    }),
  );
}

type CurtainPhase = 'idle' | 'active';

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cubicBezierX(p0: number, p1: number, p2: number, p3: number, t: number) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function cubicBezierY(y0: number, y1: number, y2: number, y3: number, t: number) {
  const u = 1 - t;
  return u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
}

/**
 * Builds smooth CSS polygon() clip-paths for left & right curtains from open progress `p` (0 = closed, 1 = open).
 * The top parts first and the inner edge forms an organic, sweeping S-curve drape rather than a boxy straight line.
 */
function buildDrapeClipPaths(p: number) {
  const pTop = Math.pow(p, 0.72);
  const pBot = Math.pow(p, 1.38);

  const topX = 50.6 - 68 * pTop;
  const botX = 50.6 - 56 * pBot;

  // Control points create the graceful inward-curving theater drape silhouette
  const belly = Math.sin(p * Math.PI);
  const c1x = lerp(topX, botX, 0.18) + 4.5 * belly;
  const c2x = lerp(topX, botX, 0.76) + 10.5 * belly;

  const steps = 18;
  const leftPts: string[] = ['-4% 0%'];
  const rightPts: string[] = ['104% 0%'];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = cubicBezierX(topX, c1x, c2x, botX, t);
    const y = cubicBezierY(0, 34, 72, 100, t);
    leftPts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    rightPts.push(`${(100 - x).toFixed(2)}% ${y.toFixed(2)}%`);
  }

  leftPts.push('-4% 100%');
  rightPts.push('104% 100%');

  return {
    leftClip: `polygon(${leftPts.join(', ')})`,
    rightClip: `polygon(${rightPts.join(', ')})`,
  };
}

export function TheaterCurtain() {
  const [phase, setPhase] = useState<CurtainPhase>('idle');
  const [isBlocking, setIsBlocking] = useState(true);

  const leftWrapRef = useRef<HTMLDivElement>(null);
  const rightWrapRef = useRef<HTMLDivElement>(null);
  const leftImgRef = useRef<HTMLDivElement>(null);
  const rightImgRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const stopAnim = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const applyProgress = (p: number) => {
      const { leftClip, rightClip } = buildDrapeClipPaths(p);

      if (leftWrapRef.current) {
        leftWrapRef.current.style.clipPath = leftClip;
        (leftWrapRef.current.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = leftClip;
      }
      if (rightWrapRef.current) {
        rightWrapRef.current.style.clipPath = rightClip;
        (rightWrapRef.current.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = rightClip;
      }

      // Gently gather & tilt the velvet folds as the curtain sweeps aside
      const shiftX = p * 26;
      const scaleX = 1 - p * 0.22;
      const tilt = p * 6;
      if (leftImgRef.current) {
        leftImgRef.current.style.transform = `translate3d(-${shiftX}%, 0, 0) scaleX(${scaleX}) rotate(-${tilt}deg)`;
      }
      if (rightImgRef.current) {
        rightImgRef.current.style.transform = `translate3d(${shiftX}%, 0, 0) scaleX(${scaleX}) rotate(${tilt}deg)`;
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = String(Math.max(0, 1 - p * 1.15));
      }
    };

    const animateRange = (
      from: number,
      to: number,
      durationMs: number,
      onDone: () => void,
    ) => {
      const start = performance.now();
      const step = (now: number) => {
        const raw = Math.min(1, (now - start) / durationMs);
        const eased = easeInOutCubic(raw);
        applyProgress(lerp(from, to, eased));
        if (raw < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          onDone();
        }
      };
      rafRef.current = window.requestAnimationFrame(step);
    };

    const handleTrigger = (e: Event) => {
      const detail = (e as CustomEvent<CurtainEventDetail>).detail;
      const onCovered = detail?.onCovered;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        onCovered?.();
        return;
      }

      stopAnim();
      setIsBlocking(true);
      setPhase('active');

      // Wait one frame for refs to mount, then run Close -> Hold -> Open
      rafRef.current = window.requestAnimationFrame(() => {
        applyProgress(1);
        // 1) Sweep closed (620ms)
        animateRange(1, 0, 620, () => {
          onCovered?.();
          // 2) Brief beat while /edit mounts behind the closed curtains (220ms)
          window.setTimeout(() => {
            setIsBlocking(false);
            // 3) Grand organic drape opening (1350ms)
            animateRange(0, 1, 1350, () => {
              setPhase('idle');
            });
          }, 220);
        });
      });
    };

    window.addEventListener(CURTAIN_EVENT, handleTrigger);
    return () => {
      window.removeEventListener(CURTAIN_EVENT, handleTrigger);
      stopAnim();
    };
  }, []);

  if (phase === 'idle') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] overflow-hidden select-none ${
        isBlocking ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Soft stage shadow behind the curtains */}
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-[#120208]/45 will-change-[opacity]"
      />

      {/* Left Curtain */}
      <div
        ref={leftWrapRef}
        className="absolute inset-0 will-change-[clip-path] drop-shadow-[14px_0_28px_rgba(0,0,0,0.55)]"
      >
        <div
          ref={leftImgRef}
          style={{ transformOrigin: 'bottom left' }}
          className="absolute -top-[4%] left-0 w-[56%] h-[108%] will-change-transform"
        >
          <img
            src="/theater-curtain.jpg"
            alt=""
            draggable={false}
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_50%,transparent_42%,rgba(12,1,5,0.62)_100%)]" />
        </div>
      </div>

      {/* Right Curtain */}
      <div
        ref={rightWrapRef}
        className="absolute inset-0 will-change-[clip-path] drop-shadow-[-14px_0_28px_rgba(0,0,0,0.55)]"
      >
        <div
          ref={rightImgRef}
          style={{ transformOrigin: 'bottom right' }}
          className="absolute -top-[4%] right-0 w-[56%] h-[108%] will-change-transform"
        >
          <img
            src="/theater-curtain.jpg"
            alt=""
            draggable={false}
            className="w-full h-full object-cover object-right scale-x-[-1]"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_28%_50%,transparent_42%,rgba(12,1,5,0.62)_100%)]" />
        </div>
      </div>
    </div>
  );
}
