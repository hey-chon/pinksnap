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
      {/* Subtle Ambient Rose Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_42%_50%,rgba(245,61,137,0.10)_0%,rgba(255,182,213,0.05)_48%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Editorial Quote */}
      <div
        ref={quoteGroupRef}
        className="relative w-full max-w-5xl mx-auto px-6 sm:px-10 py-20 flex flex-col items-start will-change-[opacity,transform]"
      >
        <p
          id="purpose-heading"
          className="font-sans text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#1c1018]/55 mb-4 sm:mb-5"
        >
          Why I Built PinkSnap
        </p>

        <div
          ref={ruleRef}
          className="w-12 h-[2px] bg-primary/85 shadow-[0_0_12px_rgba(245,61,137,0.38)] origin-left mb-7 sm:mb-9"
          aria-hidden="true"
        />

        <p className="font-sans text-[2rem] sm:text-[2.85rem] md:text-[3.5rem] lg:text-[4.1rem] font-medium tracking-[-0.015em] leading-[1.22] text-[#1c1018]/90 select-none">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className={`purpose-word inline-block mr-[0.28em] will-change-[opacity,transform] ${
                word.accent
                  ? 'font-semibold text-primary drop-shadow-[0_0_18px_rgba(245,61,137,0.28)]'
                  : ''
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
