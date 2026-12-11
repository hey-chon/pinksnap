import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AxolotlSvg } from '@/components/axolotl/axolotl-svg';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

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

    const isTouchOrSmall =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024);

    let cleanupMobile: (() => void) | undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline(
        isTouchOrSmall
          ? { paused: true }
          : {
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
            },
      );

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

      if (isTouchOrSmall) {
        let mobileRaf = 0;
        const syncMobileProgress = () => {
          mobileRaf = 0;
          const rect = section.getBoundingClientRect();
          const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
          const scrollerHeight = scroller ? scroller.clientHeight : window.innerHeight || 800;
          const totalTravel = Math.max(1, rect.height - scrollerHeight);
          const scrolledIntoPin = scrollerTop - rect.top;
          const progress = Math.max(0, Math.min(1, scrolledIntoPin / totalTravel));
          tl.progress(progress);
        };

        const onMobileScroll = () => {
          if (!mobileRaf) {
            mobileRaf = requestAnimationFrame(syncMobileProgress);
          }
        };

        syncMobileProgress();
        scroller?.addEventListener('scroll', onMobileScroll, { passive: true });
        scroller?.addEventListener('touchmove', onMobileScroll, { passive: true });
        window.addEventListener('scroll', onMobileScroll, { passive: true });
        window.addEventListener('resize', onMobileScroll, { passive: true });

        cleanupMobile = () => {
          if (mobileRaf) cancelAnimationFrame(mobileRaf);
          scroller?.removeEventListener('scroll', onMobileScroll);
          scroller?.removeEventListener('touchmove', onMobileScroll);
          window.removeEventListener('scroll', onMobileScroll);
          window.removeEventListener('resize', onMobileScroll);
        };
      }
    }, sectionRef);

    const rafId = !isTouchOrSmall
      ? requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        })
      : 0;

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      cleanupMobile?.();
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="purpose-section"
      ref={sectionRef}
      aria-labelledby="purpose-heading"
      className="relative z-10 w-full min-h-[260svh] lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center"
    >
      <div className="sticky top-0 min-h-[100svh] lg:static lg:min-h-0 flex flex-col justify-center overflow-x-clip">
      {/* Subtle Ambient Rose Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_42%_50%,rgba(245,61,137,0.10)_0%,rgba(255,182,213,0.05)_48%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Editorial Quote with Pointing Axolotl */}
      <div
        ref={quoteGroupRef}
        className="relative w-full max-w-6xl mx-auto px-6 sm:px-10 py-20 flex flex-col md:flex-row items-center md:items-end gap-8 md:gap-12 will-change-[opacity,transform]"
      >
        {/* Layered organic rose glow behind Jera & quote (no rectangular edge) */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[520px] h-[260px] sm:h-[360px] rounded-full bg-primary/[0.09] blur-[95px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute left-[18%] top-[55%] -translate-y-1/2 w-[220px] sm:w-[300px] h-[220px] sm:h-[300px] rounded-full bg-[#ff7ab8]/[0.11] blur-[80px]"
          aria-hidden="true"
        />

        {/* Jera pointing toward the Why I Built PinkSnap quote */}
        <div className="relative z-10 w-40 sm:w-48 md:w-56 shrink-0 select-none">
          <AxolotlSvg
            mood="happy"
            armPose="pointing-right"
            className="w-full h-auto block drop-shadow-[0_14px_32px_rgba(245,61,137,0.24)]"
          />
        </div>

        <div className="relative z-10 flex-1 flex flex-col items-start text-left">
        <p
          id="purpose-heading"
          className="font-sans text-[11px] sm:text-xs font-bold tracking-[0.24em] uppercase text-[#a62259]/80 drop-shadow-[0_0_12px_rgba(245,61,137,0.22)] mb-4 sm:mb-5"
        >
          Why I Built PinkSnap
        </p>

        <div
          ref={ruleRef}
          className="w-14 h-[2.5px] rounded-full bg-gradient-to-r from-primary via-[#ff6fa9] to-primary/20 shadow-[0_0_18px_rgba(245,61,137,0.5)] origin-left mb-7 sm:mb-9"
          aria-hidden="true"
        />

        <p className="font-sans text-[2rem] sm:text-[2.85rem] md:text-[3.5rem] lg:text-[4.15rem] font-medium tracking-[-0.02em] leading-[1.16] text-[#1c1018] drop-shadow-[0_2px_10px_rgba(28,16,24,0.06)] select-none">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className={`purpose-word inline-block mr-[0.26em] will-change-[opacity,transform] ${
                word.accent
                  ? 'font-semibold text-primary drop-shadow-[0_0_24px_rgba(245,61,137,0.42)]'
                  : ''
              }`}
            >
              {word.text}
            </span>
          ))}
        </p>
        </div>
      </div>
      </div>
    </section>
  );
}
