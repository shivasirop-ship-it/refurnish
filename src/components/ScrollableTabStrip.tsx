import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

interface ScrollableTabStripProps {
  children: ReactNode;
  /** Tailwind gradient `from-*` color matching the strip's surface background */
  fadeFromClass?: string;
  className?: string;
  innerClassName?: string;
  ariaLabel?: string;
}

export function ScrollableTabStrip({
  children,
  fadeFromClass = 'from-[#100B10]',
  className = '',
  innerClassName = 'flex flex-nowrap gap-1.5 md:flex-wrap',
  ariaLabel,
}: ScrollableTabStripProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateEdgeState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScrollLeft((prev) => (prev === nextLeft ? prev : nextLeft));
    setCanScrollRight((prev) => (prev === nextRight ? prev : nextRight));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    updateEdgeState();

    const handleScroll = () => updateEdgeState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateEdgeState());
      observer.observe(el);
    }
    window.addEventListener('resize', updateEdgeState, { passive: true });

    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', updateEdgeState);
      observer?.disconnect();
    };
  }, [updateEdgeState]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Left edge fade when horizontally scrolled on narrow screens */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r ${fadeFromClass} to-transparent transition-opacity duration-200 ${
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Right edge fade when horizontal sub-tabs overflow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l ${fadeFromClass} to-transparent transition-opacity duration-200 ${
          canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        ref={scrollerRef}
        role={ariaLabel ? 'tablist' : undefined}
        aria-label={ariaLabel}
        className={`no-scrollbar overflow-x-auto scroll-smooth md:overflow-visible ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
