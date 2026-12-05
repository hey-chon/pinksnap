import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AxolotlSvg } from '@/components/axolotl/axolotl-svg';

gsap.registerPlugin(ScrollTrigger);

const STATEMENT_WORDS: Array<{ text: string; accent?: boolean }> = [
  { text: 'Because' },
  { text: 'memories' },
  { text: 'made' },
  { text: 'with' },
  { text: 'the' },
  { text: 'people', accent: true },
  { text: 'you', accent: true },
  { text: 'love', accent: true },
  { text: 'should' },
  { text: 'never', accent: true },
  { text: 'be' },
  { text: 'locked' },
  { text: 'behind' },
  { text: 'expensive' },
  { text: 'machines,' },
  { text: 'subscriptions,' },
  { text: 'or' },
  { text: 'lost' },
  { text: 'in' },
  { text: 'a' },
  { text: 'camera' },
  { text: 'roll.' },
];

const CONFETTI_COLORS = ['#f53d89', '#ff85b3', '#ffd166', '#78f2ff', '#ffffff', '#ff5c8a'];

const CAMERA_FLASHES = [
  { top: '26%', left: '8%', delay: '0s', duration: '1.6s', size: 68 },
  { top: '28%', right: '9%', delay: '0.55s', duration: '1.45s', size: 74 },
  { top: '52%', left: '6%', delay: '0.95s', duration: '1.75s', size: 62 },
  { top: '48%', right: '7%', delay: '0.25s', duration: '1.55s', size: 70 },
  { top: '70%', left: '15%', delay: '1.25s', duration: '1.7s', size: 58 },
  { top: '68%', right: '15%', delay: '0.8s', duration: '1.5s', size: 64 },
];

export function HomePurposeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const quoteGroupRef = useRef<HTMLDivElement>(null);
  const axolotlGroupRef = useRef<HTMLDivElement>(null);
  const stageBgRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const confettiFiredRef = useRef(false);
  const confettiRafRef = useRef(0);
  const [lookOffset, setLookOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isStageActive, setIsStageActive] = useState(false);

  const fireConfettiBurst = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(rect.width * dpr));
    const H = Math.max(1, Math.round(rect.height * dpr));
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (confettiRafRef.current) {
      cancelAnimationFrame(confettiRafRef.current);
      confettiRafRef.current = 0;
    }

    const originX = W * 0.5;
    const originY = H * 0.52;
    const count = 90;

    const particles = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = (6 + Math.random() * 16) * dpr;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.5 * dpr,
        w: (6 + Math.random() * 7) * dpr,
        h: (4 + Math.random() * 5) * dpr,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        alpha: 1,
        drag: 0.965 + Math.random() * 0.015,
        gravity: (0.28 + Math.random() * 0.14) * dpr,
      };
    });

    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;

      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.alpha -= 0.012;

        if (p.alpha <= 0.02) continue;
        alive++;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (alive > 0) {
        confettiRafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, W, H);
        confettiRafRef.current = 0;
      }
    };

    confettiRafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scroller = section.closest('main') || undefined;
    const words = section.querySelectorAll<HTMLElement>('.purpose-word');

    if (prefersReducedMotion) {
      gsap.set(words, { opacity: 1, y: 0 });
      if (ruleRef.current) gsap.set(ruleRef.current, { scaleX: 1 });
      if (axolotlGroupRef.current) gsap.set(axolotlGroupRef.current, { opacity: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          scroller,
          start: 'top top',
          end: '+=320%',
          pin: true,
          pinType: 'transform',
          anticipatePin: 1,
          scrub: 1.2,
          onUpdate: (self) => {
            const active = self.progress >= 0.54;
            setIsStageActive(active);
            if (self.progress >= 0.62 && !confettiFiredRef.current) {
              confettiFiredRef.current = true;
              fireConfettiBurst();
            } else if (self.progress < 0.45 && confettiFiredRef.current) {
              confettiFiredRef.current = false;
            }
          },
        },
      });

      // Act 1: Draw hairline rule & reveal quote word-by-word
      if (ruleRef.current) {
        tl.fromTo(
          ruleRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.2, ease: 'power2.out' },
          0,
        );
      }

      tl.fromTo(
        words,
        { opacity: 0.14, y: 14 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.05,
          duration: 0.35,
          ease: 'power2.out',
        },
        0.04,
      );

      // Brief hold at full opacity before transition
      tl.to({}, { duration: 0.22 });

      // Act 2: Fade/lift quote out and bring Stage Rigs + Spotlights + Jera The Axolotl in
      if (quoteGroupRef.current) {
        tl.to(quoteGroupRef.current, {
          opacity: 0,
          y: -28,
          duration: 0.3,
          ease: 'power2.inOut',
        });
      }

      if (stageBgRef.current) {
        tl.fromTo(
          stageBgRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.4, ease: 'power2.out' },
          '-=0.22',
        );
      }

      if (rigRef.current) {
        tl.fromTo(
          rigRef.current,
          { opacity: 0, y: -32 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
          '-=0.15',
        );
      }

      if (axolotlGroupRef.current) {
        tl.fromTo(
          axolotlGroupRef.current,
          { opacity: 0, y: 32 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            ease: 'power2.out',
          },
          '-=0.25',
        );
      }

      // Hold Jera cleanly before unpinning
      tl.to({}, { duration: 0.6 });
    }, sectionRef);

    return () => {
      ctx.revert();
      if (confettiRafRef.current) {
        cancelAnimationFrame(confettiRafRef.current);
        confettiRafRef.current = 0;
      }
    };
  }, [fireConfettiBurst]);

  // Subtle eye-tracking for Jera on desktop
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !axolotlGroupRef.current) return;
      const rect = axolotlGroupRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.45;
      const dx = (e.clientX - cx) / (window.innerWidth || 1);
      const dy = (e.clientY - cy) / (window.innerHeight || 1);
      setLookOffset({
        x: Number(Math.max(-16, Math.min(16, dx * 24)).toFixed(1)),
        y: Number(Math.max(-10, Math.min(10, dy * 16)).toFixed(1)),
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  return (
    <section
      id="purpose-section"
      ref={sectionRef}
      aria-labelledby="purpose-heading"
      className="relative z-10 w-full min-h-[100svh] flex flex-col justify-center overflow-hidden"
    >
      <style>{`
        @keyframes jeraCharacterBounce {
          0%, 100% { transform: translateY(0) scaleY(1) scaleX(1); }
          18% { transform: translateY(2px) scaleY(0.95) scaleX(1.04); }
          48% { transform: translateY(-16px) scaleY(1.03) scaleX(0.98); }
          75% { transform: translateY(0) scaleY(0.97) scaleX(1.02); }
        }
        @keyframes jeraFloorShadow {
          0%, 100% { transform: scaleX(1); opacity: 0.28; }
          18% { transform: scaleX(1.06); opacity: 0.34; }
          48% { transform: scaleX(0.76); opacity: 0.14; }
          75% { transform: scaleX(1.03); opacity: 0.3; }
        }
        .jera-character-bounce {
          animation: jeraCharacterBounce 1.7s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          transform-origin: bottom center;
        }
        .jera-floor-shadow {
          animation: jeraFloorShadow 1.7s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
        }
        @keyframes cameraFlashPop {
          0%, 72%, 100% { opacity: 0; transform: scale(0.25) rotate(0deg); }
          77% { opacity: 1; transform: scale(1.25) rotate(12deg); }
          83% { opacity: 0.25; transform: scale(0.85) rotate(12deg); }
          88% { opacity: 0.9; transform: scale(1.1) rotate(-8deg); }
        }
        .camera-flash-pop {
          animation: cameraFlashPop var(--flash-dur, 1.6s) ease-out infinite;
          animation-delay: var(--flash-delay, 0s);
        }
      `}</style>

      {/* Act 1: Editorial Quote */}
      <div
        ref={quoteGroupRef}
        className="w-full max-w-5xl mx-auto px-6 sm:px-10 py-20 flex flex-col items-start will-change-[opacity,transform]"
      >
        <p
          id="purpose-heading"
          className="font-mono text-[11px] sm:text-xs font-bold tracking-[0.28em] uppercase text-[#1c1018]/60 mb-4 sm:mb-5"
        >
          Why I Built PinkSnap
        </p>

        <div
          ref={ruleRef}
          className="w-14 h-[2px] bg-primary/80 origin-left mb-7 sm:mb-9"
          aria-hidden="true"
        />

        <p className="font-sans text-[2.1rem] sm:text-[3rem] md:text-[3.6rem] lg:text-[4.25rem] font-semibold tracking-[-0.025em] leading-[1.15] text-[#1c1018] select-none">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className={`purpose-word inline-block mr-[0.25em] will-change-[opacity,transform] ${
                word.accent ? 'text-primary' : ''
              }`}
            >
              {word.text}
            </span>
          ))}
        </p>
      </div>

      {/* Act 2: Full-bleed Stage Backdrop (dark crimson radial + centered, properly-proportioned pedestal) */}
      <div
        ref={stageBgRef}
        className="pointer-events-none absolute -top-10 -bottom-10 inset-x-0 opacity-0 z-0 will-change-opacity flex items-end justify-center"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, #7d1016 0%, #340307 58%, #100102 100%)',
        }}
        aria-hidden="true"
      >
        <div className="relative w-[340px] sm:w-[440px] md:w-[500px] lg:w-[540px] mb-10">
          <img
            src="/stage-backdrop.jpg"
            alt=""
            className="w-full h-auto block select-none"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 72% 78% at 50% 62%, black 48%, transparent 96%)',
              maskImage:
                'radial-gradient(ellipse 72% 78% at 50% 62%, black 48%, transparent 96%)',
            }}
            draggable={false}
          />
        </div>
      </div>

      {/* Act 2: Full-width Stage Lighting Rigs (Left, Center, Right) attached flush under navbar & aimed at Jera */}
      <div
        ref={rigRef}
        className="pointer-events-none absolute top-0 inset-x-0 flex items-start justify-between px-2 sm:px-6 lg:px-12 opacity-0 z-20 will-change-[opacity,transform]"
        aria-hidden="true"
      >
        {/* Left Side Rig — mirrored so lights angle inward toward Jera */}
        <div className="relative w-[130px] sm:w-[200px] md:w-[240px] lg:w-[270px]">
          <img
            src="/stage-rig-side.png"
            alt=""
            className="w-full h-auto block select-none scale-x-[-1] drop-shadow-[0_10px_18px_rgba(0,0,0,0.22)]"
            draggable={false}
          />
          <div
            className="absolute top-[60%] left-[45%] w-[260px] sm:w-[380px] h-[380px] sm:h-[480px] -z-10 -rotate-[24deg] origin-top"
            style={{
              background:
                'conic-gradient(from 154deg at 50% 0%, rgba(255,255,255,0.45) 0deg, rgba(245,61,137,0.25) 24deg, rgba(255,255,255,0.36) 50deg, transparent 58deg)',
              filter: 'blur(18px)',
            }}
          />
        </div>

        {/* Center Rig — aimed straight down at Jera */}
        <div className="relative hidden sm:block w-[220px] md:w-[270px] lg:w-[310px] -mt-4 sm:-mt-5">
          <img
            src="/stage-rig.png"
            alt=""
            className="w-full h-auto block select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.22)]"
            draggable={false}
          />
          <div
            className="absolute top-[75%] left-1/2 -translate-x-1/2 w-[360px] md:w-[460px] h-[380px] md:h-[480px] -z-10"
            style={{
              background:
                'conic-gradient(from 152deg at 50% 0%, rgba(255,255,255,0.5) 0deg, rgba(245,61,137,0.28) 26deg, rgba(255,255,255,0.42) 56deg, transparent 64deg)',
              filter: 'blur(18px)',
            }}
          />
        </div>

        {/* Right Side Rig — lights angle inward toward Jera */}
        <div className="relative w-[130px] sm:w-[200px] md:w-[240px] lg:w-[270px]">
          <img
            src="/stage-rig-side.png"
            alt=""
            className="w-full h-auto block select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.22)]"
            draggable={false}
          />
          <div
            className="absolute top-[60%] right-[45%] w-[260px] sm:w-[380px] h-[380px] sm:h-[480px] -z-10 rotate-[24deg] origin-top"
            style={{
              background:
                'conic-gradient(from 154deg at 50% 0%, rgba(255,255,255,0.45) 0deg, rgba(245,61,137,0.25) 24deg, rgba(255,255,255,0.36) 50deg, transparent 58deg)',
              filter: 'blur(18px)',
            }}
          />
        </div>
      </div>

      {/* Act 2: Jera The Axolotl + Grounded Shadow + Camera Flashes + Confetti */}
      <div
        ref={axolotlGroupRef}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-20 sm:pt-24 px-6 opacity-0 will-change-[opacity,transform]"
      >
        <canvas
          ref={confettiCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        />

        {/* Paparazzi / Camera Flash Flicks (active only during Act 2) */}
        {isStageActive &&
          CAMERA_FLASHES.map((fl, i) => (
            <div
              key={i}
              className="camera-flash-pop pointer-events-none absolute z-30"
              style={
                {
                  top: fl.top,
                  left: fl.left,
                  right: fl.right,
                  width: fl.size,
                  height: fl.size,
                  '--flash-delay': fl.delay,
                  '--flash-dur': fl.duration,
                } as React.CSSProperties
              }
              aria-hidden="true"
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <div className="absolute inset-1 rounded-full bg-white blur-md" />
                <div className="absolute w-full h-[3px] bg-white rounded-full shadow-[0_0_18px_#fff,0_0_28px_rgba(245,61,137,0.6)]" />
                <div className="absolute h-full w-[3px] bg-white rounded-full shadow-[0_0_18px_#fff,0_0_28px_rgba(245,61,137,0.6)]" />
                <div className="w-3 h-3 rounded-full bg-white shadow-[0_0_20px_#fff]" />
              </div>
            </div>
          ))}

        <div className="relative z-10 w-full h-full flex flex-col items-center justify-end pb-[170px] sm:pb-[220px] md:pb-[250px] lg:pb-[270px]">
          <div className="relative flex flex-col items-center">
            <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[360px] h-[260px] sm:h-[360px] bg-primary/20 rounded-full blur-[85px] -z-10" />
            <div
              className={`w-[175px] sm:w-[215px] md:w-[240px] lg:w-[260px] ${
                isStageActive ? 'jera-character-bounce' : ''
              }`}
            >
              <AxolotlSvg
                mood="happy"
                armPose="default"
                lookOffset={lookOffset}
                className="w-full h-auto block select-none"
              />
            </div>
            {/* Grounded contact shadow on top of the red satin pedestal */}
            <div
              className={`w-28 sm:w-36 h-3 rounded-full bg-[#240205]/75 blur-[4px] -mt-2 ${
                isStageActive ? 'jera-floor-shadow' : ''
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap font-hero text-2xl sm:text-3xl md:text-4xl tracking-[0.08em] uppercase text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
            Jera The <span className="text-primary">Axolotl</span>
          </p>
        </div>
      </div>
    </section>
  );
}
