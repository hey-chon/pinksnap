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

export function HomePurposeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const quoteGroupRef = useRef<HTMLDivElement>(null);
  const axolotlGroupRef = useRef<HTMLDivElement>(null);
  const shutterFlashRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const confettiFiredRef = useRef(false);
  const confettiRafRef = useRef(0);
  const [lookOffset, setLookOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isStageActive, setIsStageActive] = useState(false);

  const fireConfettiBurst = useCallback((reverse = false) => {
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
    const originY = H * 0.48;
    const count = 85;

    const particles = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      if (reverse) {
        const dist = (90 + Math.random() * 210) * dpr;
        return {
          x: originX + Math.cos(angle) * dist,
          y: originY + Math.sin(angle) * dist,
          vx: -Math.cos(angle) * (8 + Math.random() * 10) * dpr,
          vy: -Math.sin(angle) * (8 + Math.random() * 10) * dpr,
          w: (6 + Math.random() * 7) * dpr,
          h: (4 + Math.random() * 5) * dpr,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          alpha: 0.9,
          drag: 0.95,
          gravity: 0,
        };
      }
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
        if (reverse) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.rot += p.vRot;
          p.alpha -= 0.032;
        } else {
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vRot;
          p.alpha -= 0.012;
        }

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

  const triggerShutterFlash = useCallback(() => {
    if (!shutterFlashRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      shutterFlashRef.current,
      { opacity: 0.75 },
      { opacity: 0, duration: 0.45, ease: 'power2.out' },
    );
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
          end: '+=280%',
          pin: true,
          pinType: 'transform',
          anticipatePin: 1,
          scrub: 1.1,
          onUpdate: (self) => {
            const active = self.progress >= 0.54;
            setIsStageActive(active);
            if (self.progress >= 0.62 && !confettiFiredRef.current) {
              confettiFiredRef.current = true;
              fireConfettiBurst(false);
              triggerShutterFlash();
            } else if (self.progress < 0.56 && confettiFiredRef.current) {
              confettiFiredRef.current = false;
              fireConfettiBurst(true);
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

      // Act 2: Fade/lift quote out and bring clean Studio Viewfinder + Jera in
      if (quoteGroupRef.current) {
        tl.to(quoteGroupRef.current, {
          opacity: 0,
          y: -28,
          duration: 0.3,
          ease: 'power2.inOut',
        });
      }

      if (axolotlGroupRef.current) {
        tl.fromTo(
          axolotlGroupRef.current,
          { opacity: 0, y: 28, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.4,
            ease: 'power2.out',
          },
          '-=0.12',
        );
      }

      // Hold cleanly before unpinning
      tl.to({}, { duration: 0.45 });
    }, sectionRef);

    return () => {
      ctx.revert();
      if (confettiRafRef.current) {
        cancelAnimationFrame(confettiRafRef.current);
        confettiRafRef.current = 0;
      }
    };
  }, [fireConfettiBurst, triggerShutterFlash]);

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
      className="relative z-10 w-full min-h-[100svh] flex flex-col justify-center overflow-x-clip"
    >
      <style>{`
        @keyframes jeraFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes jeraShadow {
          0%, 100% { transform: scaleX(1); opacity: 0.24; }
          50% { transform: scaleX(0.84); opacity: 0.14; }
        }
        .jera-float {
          animation: jeraFloat 3.4s ease-in-out infinite;
        }
        .jera-shadow {
          animation: jeraShadow 3.4s ease-in-out infinite;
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

      {/* Act 2: Clean UI-Focused Studio Viewfinder + Jera The Axolotl + Confetti */}
      <div
        ref={axolotlGroupRef}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 opacity-0 will-change-[opacity,transform]"
      >
        {/* Brief camera-shutter flash */}
        <div
          ref={shutterFlashRef}
          className="pointer-events-none absolute inset-0 bg-white opacity-0 z-30"
          aria-hidden="true"
        />

        <canvas
          ref={confettiCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        />

        {/* Elegant Studio Camera HUD & Lens Frame */}
        <div className="relative z-10 w-full max-w-[360px] sm:max-w-[520px] md:max-w-[600px] py-8 sm:py-10 px-6 sm:px-10 flex flex-col items-center">
          {/* Corner Viewfinder Brackets */}
          <span className="absolute top-0 left-0 w-6 h-6 border-t-[1.5px] border-l-[1.5px] border-[#1c1018]/30 rounded-tl-md" aria-hidden="true" />
          <span className="absolute top-0 right-0 w-6 h-6 border-t-[1.5px] border-r-[1.5px] border-[#1c1018]/30 rounded-tr-md" aria-hidden="true" />
          <span className="absolute bottom-0 left-0 w-6 h-6 border-b-[1.5px] border-l-[1.5px] border-[#1c1018]/30 rounded-bl-md" aria-hidden="true" />
          <span className="absolute bottom-0 right-0 w-6 h-6 border-b-[1.5px] border-r-[1.5px] border-[#1c1018]/30 rounded-br-md" aria-hidden="true" />

          {/* Top Camera Telemetry Bar */}
          <div className="w-full flex items-center justify-between font-mono text-[10px] tracking-[0.22em] uppercase text-[#1c1018]/50 mb-4 sm:mb-6">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              LIVE · 4K
            </span>
            <span>50MM · f/1.8</span>
          </div>

          {/* Precision Circular Lens Focus Ring + Studio Glow */}
          <div className="relative flex items-center justify-center my-1">
            <div
              className="pointer-events-none absolute w-[250px] sm:w-[330px] md:w-[370px] h-[250px] sm:h-[330px] md:h-[370px] rounded-full border border-[#1c1018]/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute w-[285px] sm:w-[375px] md:w-[420px] h-[285px] sm:h-[375px] md:h-[420px] rounded-full border border-dashed border-primary/25"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute w-[280px] sm:w-[380px] h-[280px] sm:h-[380px] rounded-full blur-[85px] -z-10"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(245,61,137,0.22) 55%, transparent 100%)',
              }}
              aria-hidden="true"
            />

            <div
              className={`relative z-10 w-[205px] sm:w-[265px] md:w-[300px] ${
                isStageActive ? 'jera-float' : ''
              }`}
            >
              <AxolotlSvg
                mood="happy"
                armPose="default"
                lookOffset={lookOffset}
                className="w-full h-auto block select-none"
              />
            </div>
          </div>

          <div
            className={`w-28 sm:w-36 h-3 rounded-full bg-[#3a1222]/22 blur-[5px] mt-1 ${
              isStageActive ? 'jera-shadow' : ''
            }`}
            aria-hidden="true"
          />

          {/* Bottom Title + Precision Focus Scale */}
          <p className="mt-5 whitespace-nowrap font-hero text-2xl sm:text-3xl md:text-4xl tracking-[0.08em] uppercase text-[#1c1018]">
            Jera The <span className="text-primary">Axolotl</span>
          </p>

          <div
            className="mt-4 flex items-center gap-2 text-[#1c1018]/25 font-mono text-[9px] tracking-[0.3em] uppercase"
            aria-hidden="true"
          >
            <span>|</span>
            <span>·</span>
            <span>·</span>
            <span className="text-primary font-bold">AF-LOCK</span>
            <span>·</span>
            <span>·</span>
            <span>|</span>
          </div>
        </div>
      </div>
    </section>
  );
}
