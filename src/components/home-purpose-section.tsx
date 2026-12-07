import { useEffect, useRef, useState } from 'react';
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

export function HomePurposeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const quoteGroupRef = useRef<HTMLDivElement>(null);
  const roadStageRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLDivElement>(null);
  const wheelFrontRef = useRef<SVGGElement>(null);
  const wheelRearRef = useRef<SVGGElement>(null);
  const roundFadeRef = useRef<HTMLDivElement>(null);
  const [lookOffset, setLookOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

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
      if (roadStageRef.current) gsap.set(roadStageRef.current, { opacity: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          scroller,
          start: 'top top',
          end: '+=300%',
          pin: true,
          pinType: 'transform',
          anticipatePin: 1,
          scrub: 1.1,
        },
      });

      // Act 1: Draw hairline rule & reveal quote word-by-word
      if (ruleRef.current) {
        tl.fromTo(
          ruleRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.18, ease: 'power2.out' },
          0,
        );
      }

      tl.fromTo(
        words,
        { opacity: 0.14, y: 14 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.04,
          duration: 0.3,
          ease: 'power2.out',
        },
        0.04,
      );

      tl.to({}, { duration: 0.16 });

      // Act 2: Fade/lift quote out and bring PinkSnap Road Container in
      if (quoteGroupRef.current) {
        tl.to(quoteGroupRef.current, {
          opacity: 0,
          y: -26,
          duration: 0.25,
          ease: 'power2.inOut',
        });
      }

      if (roadStageRef.current) {
        tl.fromTo(
          roadStageRef.current,
          { opacity: 0, y: 24, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power2.out' },
          '-=0.12',
        );
      }

      // Drive the car smoothly along the PinkSnap road + spin wheels
      if (carRef.current) {
        tl.fromTo(
          carRef.current,
          { xPercent: -45 },
          { xPercent: 115, duration: 0.85, ease: 'none' },
        );
      }

      if (wheelFrontRef.current && wheelRearRef.current) {
        tl.to(
          [wheelFrontRef.current, wheelRearRef.current],
          {
            rotation: 720,
            transformOrigin: 'center center',
            duration: 0.85,
            ease: 'none',
          },
          '<',
        );
      }

      // Act 3: Round iris fade slowly expanding to transition cleanly into the next section
      if (roundFadeRef.current) {
        tl.fromTo(
          roundFadeRef.current,
          { clipPath: 'circle(0% at 50% 50%)', opacity: 0.95 },
          {
            clipPath: 'circle(150% at 50% 50%)',
            opacity: 1,
            duration: 0.55,
            ease: 'power2.inOut',
          },
          '-=0.1',
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Subtle eye-tracking for Jera inside the car
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !carRef.current) return;
      const rect = carRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.35;
      const dx = (e.clientX - cx) / (window.innerWidth || 1);
      const dy = (e.clientY - cy) / (window.innerHeight || 1);
      setLookOffset({
        x: Number(Math.max(-14, Math.min(14, dx * 22)).toFixed(1)),
        y: Number(Math.max(-8, Math.min(8, dy * 14)).toFixed(1)),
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
        @keyframes jeraCarWave {
          0%, 100% { transform: rotate(-4deg) translateY(0); }
          50% { transform: rotate(6deg) translateY(-3px); }
        }
        .jera-car-wave {
          animation: jeraCarWave 1.4s ease-in-out infinite;
          transform-origin: bottom center;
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

      {/* Act 2: PinkSnap Road Container + Car with Waving Jera */}
      <div
        ref={roadStageRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 sm:px-8 opacity-0 will-change-[opacity,transform]"
      >
        <div className="relative w-full max-w-4xl h-[300px] sm:h-[380px] md:h-[420px] rounded-3xl border border-[#1c1018]/10 bg-gradient-to-b from-[#fff5f8] via-[#ffe6ef] to-[#ffd4e3] shadow-[0_24px_70px_-20px_rgba(245,61,137,0.22)] overflow-hidden flex flex-col justify-end">
          {/* Subtle Soft Sky Glow */}
          <div
            className="absolute top-6 left-1/2 -translate-x-1/2 w-[320px] sm:w-[480px] h-[160px] rounded-full bg-white/75 blur-3xl pointer-events-none"
            aria-hidden="true"
          />

          {/* Minimal PinkSnap Roadway */}
          <div className="relative w-full h-[108px] sm:h-[132px] bg-[#241822] border-t-[3px] border-primary/50 flex items-center">
            {/* Dashed Center Lane Line */}
            <div
              className="w-full h-[4px] opacity-80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to right, #ffd9e8 0 36px, transparent 36px 72px)',
              }}
            />

            {/* Car + Jera driving along the road */}
            <div
              ref={carRef}
              className="absolute -top-[92px] sm:-top-[116px] left-0 w-[230px] sm:w-[290px] will-change-transform"
            >
              {/* Jera sitting in the open convertible */}
              <div className="jera-car-wave absolute left-[34%] -top-[28px] sm:-top-[36px] w-[72px] sm:w-[92px] z-0">
                <AxolotlSvg
                  mood="happy"
                  armPose="default"
                  lookOffset={lookOffset}
                  className="w-full h-auto block select-none"
                />
              </div>

              {/* Detailed PinkSnap Convertible Car SVG */}
              <svg
                viewBox="0 0 320 140"
                className="relative z-10 w-full h-auto drop-shadow-[0_10px_14px_rgba(18,6,14,0.38)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="carBodyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff6aa6" />
                    <stop offset="55%" stopColor="#f53d89" />
                    <stop offset="100%" stopColor="#c41e64" />
                  </linearGradient>
                  <linearGradient id="chromeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="50%" stopColor="#e5dce3" />
                    <stop offset="100%" stopColor="#b8aab4" />
                  </linearGradient>
                </defs>

                {/* Ground Shadow */}
                <ellipse cx="160" cy="126" rx="135" ry="9" fill="#12060e" opacity="0.45" />

                {/* Windshield */}
                <path
                  d="M178 58 L206 32 L214 32 L194 60 Z"
                  fill="#dff7ff"
                  stroke="#b8aab4"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* Seat Backrest */}
                <path d="M96 42 Q104 34 114 42 L118 66 L94 66 Z" fill="#3a1c2d" />

                {/* Main Sculpted Car Body */}
                <path
                  d="M28 84 Q24 66 48 62 L106 58 L194 58 L266 64 Q298 68 300 86 L300 100 Q300 108 288 108 L36 108 Q24 108 26 96 Z"
                  fill="url(#carBodyGrad)"
                  stroke="#9c144d"
                  strokeWidth="2"
                />

                {/* Glossy Side Highlight & Chrome Trim */}
                <path
                  d="M44 74 Q160 68 284 76"
                  fill="none"
                  stroke="#ffc2dc"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <rect x="34" y="88" width="254" height="4" rx="2" fill="url(#chromeGrad)" />

                {/* Headlight & Taillight */}
                <ellipse cx="294" cy="78" rx="6" ry="8" fill="#fff9d6" stroke="#e5dce3" strokeWidth="1.5" />
                <rect x="25" y="76" width="6" height="12" rx="3" fill="#ff2e55" />

                {/* Front & Rear Chrome Bumpers */}
                <rect x="284" y="96" width="20" height="8" rx="4" fill="url(#chromeGrad)" />
                <rect x="18" y="96" width="18" height="8" rx="4" fill="url(#chromeGrad)" />

                {/* Rear Wheel */}
                <g ref={wheelRearRef}>
                  <circle cx="82" cy="108" r="24" fill="#181216" stroke="#342830" strokeWidth="3" />
                  <circle cx="82" cy="108" r="14" fill="url(#chromeGrad)" />
                  <circle cx="82" cy="108" r="5" fill="#f53d89" />
                  <line x1="82" y1="95" x2="82" y2="121" stroke="#8a7a85" strokeWidth="2" />
                  <line x1="69" y1="108" x2="95" y2="108" stroke="#8a7a85" strokeWidth="2" />
                </g>

                {/* Front Wheel */}
                <g ref={wheelFrontRef}>
                  <circle cx="240" cy="108" r="24" fill="#181216" stroke="#342830" strokeWidth="3" />
                  <circle cx="240" cy="108" r="14" fill="url(#chromeGrad)" />
                  <circle cx="240" cy="108" r="5" fill="#f53d89" />
                  <line x1="240" y1="95" x2="240" y2="121" stroke="#8a7a85" strokeWidth="2" />
                  <line x1="227" y1="108" x2="253" y2="108" stroke="#8a7a85" strokeWidth="2" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Act 3: Smooth Round Iris Fade before transitioning to the next section */}
      <div
        ref={roundFadeRef}
        className="pointer-events-none absolute inset-0 z-30 bg-[#120409]"
        style={{ clipPath: 'circle(0% at 50% 50%)', opacity: 0 }}
        aria-hidden="true"
      />
    </section>
  );
}
