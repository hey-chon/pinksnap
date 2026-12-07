import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          scroller,
          start: 'top top',
          end: '+=160%',
          pin: true,
          pinType: 'transform',
          anticipatePin: 1,
          scrub: 1,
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

      tl.to({}, { duration: 0.2 });
    }, sectionRef);

    return () => ctx.revert();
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
    </section>
  );
}
