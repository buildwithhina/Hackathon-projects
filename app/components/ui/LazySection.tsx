"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Defers mounting below-the-fold sections until the user scrolls near them.
 * Keeps initial DOM, image downloads, and animations lightweight.
 */
export function LazySection({
  children,
  minHeight = 280,
  rootMargin = "200px 0px",
  className = "",
}: {
  children: ReactNode;
  minHeight?: number;
  rootMargin?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, visible]);

  return (
    <div
      ref={ref}
      style={!visible ? { minHeight } : undefined}
      className={className}
    >
      {visible ? (
        <div className="transition-opacity duration-500 ease-out opacity-100">
          {children}
        </div>
      ) : (
        <div
          aria-hidden="true"
          style={{ minHeight }}
          className="w-full animate-pulse rounded-xl border border-line/60 bg-surface/60"
        />
      )}
    </div>
  );
}
