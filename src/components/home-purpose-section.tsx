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
    const isIPhone =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('is-iphone');

    let cleanupMobile: (() => void) | undefined;
    let ctx: gsap.Context | undefined;

    if (isIPhone) {
      // Exact pre-Android-optimization iPhone behavior (commit 1eb2330)
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ paused: true });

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
      }, sectionRef);
    } else if (isTouchOrSmall) {
      // Ultra-lightweight scroll-driven reveal on mobile/Android/iOS
      const isAndroid =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('is-android');
      const wordCount = words.length;
      const wordSpan = 0.22;
      const totalStagger = 0.72;
      const lastOpacities = new Float32Array(wordCount).fill(-1);
      let lastRuleScale = -1;
      let cachedScrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
      let cachedScrollerHeight = scroller ? scroller.clientHeight : window.innerHeight || 800;
      let mobileRaf = 0;

      const updateMetrics = () => {
        cachedScrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
        cachedScrollerHeight = scroller ? scroller.clientHeight : window.innerHeight || 800;
      };

      const syncMobileProgress = () => {
        mobileRaf = 0;
        const rect = section.getBoundingClientRect();
        const totalTravel = Math.max(1, rect.height - cachedScrollerHeight);
        const scrolledIntoPin = cachedScrollerTop - rect.top;
        const progress = Math.max(0, Math.min(1, scrolledIntoPin / totalTravel));

        if (ruleRef.current) {
          const ruleP = Math.max(0, Math.min(1, progress / 0.2));
          const easedRule = Number((1 - Math.pow(1 - ruleP, 2)).toFixed(2));
          if (easedRule !== lastRuleScale) {
            lastRuleScale = easedRule;
            ruleRef.current.style.transform = `scaleX(${easedRule})`;
          }
        }

        for (let i = 0; i < wordCount; i++) {
          const start = wordCount > 1 ? (i / (wordCount - 1)) * totalStagger : 0;
          const raw = (progress - start) / wordSpan;
          const p = Math.max(0, Math.min(1, raw));
          const eased = 1 - Math.pow(1 - p, 2);
          const opacity = Number((0.14 + 0.86 * eased).toFixed(2));
          if (Math.abs(opacity - lastOpacities[i]) < 0.015 && p > 0 && p < 1) continue;
          if (opacity === lastOpacities[i]) continue;

          lastOpacities[i] = opacity;
          const wordEl = words[i];
          wordEl.style.opacity = String(opacity);
          if (!isAndroid) {
            const y = 12 * (1 - eased);
            wordEl.style.transform = y > 0.05 ? `translate3d(0, ${y.toFixed(1)}px, 0)` : 'none';
          }
        }
      };

      const onMobileScroll = () => {
        if (!mobileRaf) {
          mobileRaf = requestAnimationFrame(syncMobileProgress);
        }
      };

      const onMobileResize = () => {
        updateMetrics();
        onMobileScroll();
      };

      syncMobileProgress();
      scroller?.addEventListener('scroll', onMobileScroll, { passive: true });
      window.addEventListener('scroll', onMobileScroll, { passive: true });
      window.addEventListener('resize', onMobileResize, { passive: true });

      cleanupMobile = () => {
        if (mobileRaf) cancelAnimationFrame(mobileRaf);
        scroller?.removeEventListener('scroll', onMobileScroll);
        window.removeEventListener('scroll', onMobileScroll);
        window.removeEventListener('resize', onMobileResize);
      };
    } else {
      ctx = gsap.context(() => {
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
    }

    const rafId = !isTouchOrSmall
      ? requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        })
      : 0;

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      cleanupMobile?.();
      ctx?.revert();
    };
  }, []);

  return (
    <section
      id="purpose-section"
      ref={sectionRef}
      aria-labelledby="purpose-heading"
      className="relative z-10 w-full min-h-[165svh] lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center"
    >
      <div className="sticky top-0 min-h-[100svh] lg:static lg:min-h-0 flex flex-col justify-center">
      {/* Subtle Ambient Rose Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_42%_50%,rgba(245,61,137,0.10)_0%,rgba(255,182,213,0.05)_48%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Editorial Quote with Pointing Axolotl */}
      <div
        ref={quoteGroupRef}
        className="relative w-full max-w-6xl mx-auto px-5 sm:px-10 py-4 sm:py-10 md:py-20 flex flex-col md:flex-row items-center md:items-end gap-4 sm:gap-8 md:gap-12 overflow-x-clip"
      >
        {/* Layered organic rose glow behind Jera & quote (desktop only to keep Android GPU 60fps) */}
        <div
          className="hidden md:block pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[360px] rounded-full bg-primary/[0.09] blur-[95px]"
          aria-hidden="true"
        />
        <div
          className="hidden md:block pointer-events-none absolute left-[18%] top-[55%] -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-[#ff7ab8]/[0.11] blur-[80px]"
          aria-hidden="true"
        />

        {/* Jera pointing toward the Why I Built PinkSnap quote */}
        <div className="relative z-10 w-28 sm:w-40 md:w-56 shrink-0 select-none">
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

        <p className="font-sans text-[1.68rem] sm:text-[2.85rem] md:text-[3.5rem] lg:text-[4.15rem] font-medium tracking-[-0.02em] leading-[1.18] sm:leading-[1.16] text-[#1c1018] drop-shadow-[0_2px_10px_rgba(28,16,24,0.06)] select-none">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className={`purpose-word inline-block mr-[0.25em] ${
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
