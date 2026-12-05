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
  { top: '24%', left: '12%', delay: '0s', duration: '2.1s' },
  { top: '30%', right: '10%', delay: '0.7s', duration: '1.9s' },
  { top: '58%', left: '8%', delay: '1.25s', duration: '2.3s' },
  { top: '52%', right: '13%', delay: '0.35s', duration: '2.0s' },
  { top: '72%', left: '18%', delay: '1.65s', duration: '2.2s' },
  { top: '70%', right: '18%', delay: '1.05s', duration: '1.85s' },
];

export function HomePurposeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const quoteGroupRef = useRef<HTMLDivElement>(null);
  const axolotlGroupRef = useRef<HTMLDivElement>(null);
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
    const originY = H * 0.5;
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
          end: '+=240%',
          pin: true,
          pinType: 'transform',
          anticipatePin: 1,
          scrub: 1.2,
          onUpdate: (self) => {
            const active = self.progress >= 0.56;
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
      tl.to({}, { duration: 0.25 });

      // Act 2: Fade/lift quote out and bring Stage Rig + Spotlights + Jera The Axolotl in
      if (quoteGroupRef.current) {
        tl.to(quoteGroupRef.current, {
          opacity: 0,
          y: -28,
          duration: 0.35,
          ease: 'power2.inOut',
        });
      }

      if (rigRef.current) {
        tl.fromTo(
          rigRef.current,
          { opacity: 0, y: -40 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
          '-=0.18',
        );
      }

      if (axolotlGroupRef.current) {
        tl.fromTo(
          axolotlGroupRef.current,
          { opacity: 0, y: 36, scale: 0.88 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            ease: 'back.out(1.4)',
          },
          '-=0.25',
        );
      }

      // Hold Jera cleanly before unpinning
      tl.to({}, { duration: 0.3 });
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
      className="relative z-10 w-full max-w-5xl mx-auto min-h-[100svh] flex flex-col justify-center px-6 sm:px-10 py-20 overflow-hidden"
    >
      <style>{`
        @keyframes jeraJoyBounce {
          0%, 100% { transform: translateY(0) rotate(0deg) scale(1, 1); }
          25% { transform: translateY(-13px) rotate(-2deg) scale(1.02, 0.98); }
          50% { transform: translateY(-2px) rotate(0deg) scale(0.98, 1.02); }
          75% { transform: translateY(-11px) rotate(2deg) scale(1.02, 0.98); }
        }
        .jera-joy-bounce {
          animation: jeraJoyBounce 2.2s ease-in-out infinite;
        }
        @keyframes cameraFlashPop {
          0%, 78%, 100% { opacity: 0; transform: scale(0.35); }
          83% { opacity: 0.95; transform: scale(1.15); }
          89% { opacity: 0.35; transform: scale(0.95); }
          94% { opacity: 0.75; transform: scale(1.08); }
        }
        .camera-flash-pop {
          animation: cameraFlashPop var(--flash-dur, 2s) ease-out infinite;
          animation-delay: var(--flash-delay, 0s);
        }
      `}</style>

      {/* Act 1: Editorial Quote */}
      <div ref={quoteGroupRef} className="flex flex-col items-start will-change-[opacity,transform]">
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

      {/* Act 2: Stage Lighting Rig attached to top (right below navbar when pinned) */}
      <div
        ref={rigRef}
        className="pointer-events-none absolute top-0 inset-x-0 flex justify-center opacity-0 z-10 will-change-[opacity,transform]"
        aria-hidden="true"
      >
        <div className="relative w-[280px] sm:w-[360px] md:w-[420px]">
          <img
            src="/stage-rig.png"
            alt=""
            className="w-full h-auto block select-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.22)]"
            draggable={false}
          />
          {/* Volumetric Spotlight Beams */}
          <div
            className="absolute top-[78%] left-1/2 -translate-x-1/2 w-[460px] sm:w-[620px] h-[360px] sm:h-[440px] -z-10 pointer-events-none"
            style={{
              background:
                'conic-gradient(from 152deg at 50% 0%, rgba(255,255,255,0.48) 0deg, rgba(245,61,137,0.28) 26deg, rgba(255,255,255,0.4) 56deg, transparent 64deg)',
              filter: 'blur(18px)',
            }}
          />
        </div>
      </div>

      {/* Act 2: Jera The Axolotl + Camera Flashes + Confetti */}
      <div
        ref={axolotlGroupRef}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-16 sm:pt-20 px-6 opacity-0 will-change-[opacity,transform]"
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
              className="camera-flash-pop pointer-events-none absolute z-20"
              style={
                {
                  top: fl.top,
                  left: fl.left,
                  right: fl.right,
                  '--flash-delay': fl.delay,
                  '--flash-dur': fl.duration,
                } as React.CSSProperties
              }
              aria-hidden="true"
            >
              <div className="relative w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-white/90 blur-md" />
                <div className="absolute w-full h-[2px] bg-white rounded-full shadow-[0_0_14px_#fff]" />
                <div className="absolute h-full w-[2px] bg-white rounded-full shadow-[0_0_14px_#fff]" />
              </div>
            </div>
          ))}

        <div className="relative z-10 flex flex-col items-center">
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[420px] h-[320px] sm:h-[420px] bg-primary/25 rounded-full blur-[90px] -z-10" />
          <div
            className={`w-[250px] sm:w-[320px] md:w-[370px] lg:w-[410px] drop-shadow-[0_22px_42px_rgba(208,67,111,0.28)] ${
              isStageActive ? 'jera-joy-bounce' : ''
            }`}
          >
            <AxolotlSvg
              mood="happy"
              armPose="default"
              lookOffset={lookOffset}
              className="w-full h-auto block select-none"
            />
          </div>
          <p className="font-hero text-2xl sm:text-3xl md:text-4xl tracking-[0.06em] uppercase text-[#1c1018] mt-4">
            Jera The <span className="text-primary">Axolotl</span>
          </p>
        </div>
      </div>
    </section>
  );
}
