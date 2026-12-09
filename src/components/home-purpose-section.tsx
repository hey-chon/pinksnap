import { useEffect, useRef, useState } from 'react';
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
  const axolotlRef = useRef<HTMLDivElement>(null);
  const [lookOffset, setLookOffset] = useState({ x: 0, y: 0 });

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
      if (axolotlRef.current) gsap.set(axolotlRef.current, { opacity: 1, y: 0, scale: 1 });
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

      // Axolotl pop-up entrance
      if (axolotlRef.current) {
        tl.fromTo(
          axolotlRef.current,
          { opacity: 0.25, y: 24, scale: 0.92 },
          { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: 'power3.out' },
          0,
        );
      }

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

      if (!isTouchOrSmall) {
        tl.to({}, { duration: 0.2 });
      } else {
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !axolotlRef.current) return;
      const rect = axolotlRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.45;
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
      className="relative z-10 w-full min-h-[210svh] lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center"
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
        {/* Jera pointing toward the Why I Built PinkSnap quote */}
        <div
          ref={axolotlRef}
          className="w-40 sm:w-48 md:w-56 shrink-0 select-none"
        >
          <AxolotlSvg
            mood="happy"
            armPose="pointing-right"
            lookOffset={lookOffset}
            className="w-full h-auto block drop-shadow-[0_14px_28px_rgba(245,61,137,0.18)]"
          />
        </div>

        <div className="flex-1 flex flex-col items-start text-left">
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

        <p className="font-sans text-[2rem] sm:text-[2.85rem] md:text-[3.5rem] lg:text-[4.1rem] font-medium tracking-[-0.03em] leading-[1.14] text-[#1c1018]/90 select-none">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className={`purpose-word inline-block mr-[0.24em] will-change-[opacity,transform] ${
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
      </div>
      </div>
    </section>
  );
}
