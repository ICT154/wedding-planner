import type { TransitionConfig } from "svelte/transition";

/**
 * Solve unit cubic-bezier(x1, y1, x2, y2) for Svelte JS transitions so
 * JS-driven enters/exits match CSS --ease-out and --ease-drawer curves.
 */
function createCubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  function sampleX(t: number): number {
    return ((ax * t + bx) * t + cx) * t;
  }

  function sampleDerivativeX(t: number): number {
    return (3 * ax * t + 2 * bx) * t + cx;
  }

  function sampleY(t: number): number {
    return ((ay * t + by) * t + cy) * t;
  }

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-4) break;
      const d = sampleDerivativeX(t);
      if (Math.abs(d) < 1e-5) break;
      t -= dx / d;
    }
    return sampleY(Math.max(0, Math.min(1, t)));
  };
}

/** Strong ease-out curve from emil-design-eng: cubic-bezier(0.23, 1, 0.32, 1) */
export const easeEmilOut = createCubicBezier(0.23, 1, 0.32, 1);

/** Smooth drawer curve (Vaul/Ionic): cubic-bezier(0.32, 0.72, 0, 1) */
export const easeDrawer = createCubicBezier(0.32, 0.72, 0, 1);

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Centered dialog or bottom-sheet panel transition:
 * - Mobile (< 640px): slides up smoothly from bottom with --ease-drawer
 * - Desktop (>= 640px): scales from 0.96 (never 0) + subtle Y + opacity
 * - Asymmetric timing: exit is snappier than enter
 * - Reduced motion: gentle opacity fade only
 */
export function panelTransition(
  _node: Element,
  { direction = "in", mobileDrawer = true }: { direction?: "in" | "out"; mobileDrawer?: boolean } = {},
): TransitionConfig {
  const isOut = direction === "out";
  if (prefersReducedMotion()) {
    return {
      duration: isOut ? 120 : 160,
      easing: easeEmilOut,
      css: (t) => `opacity: ${t};`,
    };
  }

  const isMobile =
    mobileDrawer && typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

  if (isMobile) {
    return {
      duration: isOut ? 190 : 280,
      easing: easeDrawer,
      css: (t) => `opacity: ${Math.min(1, t * 1.4)}; transform: translate3d(0, ${(1 - t) * 28}px, 0);`,
    };
  }

  return {
    duration: isOut ? 150 : 220,
    easing: easeEmilOut,
    css: (t) =>
      `opacity: ${t}; transform: translate3d(0, ${(1 - t) * 8}px, 0) scale(${0.96 + 0.04 * t});`,
  };
}

/**
 * Origin-aware popover / dropdown transition (never scales from 0).
 */
export function popoverTransition(
  _node: Element,
  { direction = "in", origin = "top left" }: { direction?: "in" | "out"; origin?: string } = {},
): TransitionConfig {
  const isOut = direction === "out";
  if (prefersReducedMotion()) {
    return {
      duration: 120,
      easing: easeEmilOut,
      css: (t) => `opacity: ${t};`,
    };
  }

  return {
    duration: isOut ? 140 : 190,
    easing: easeEmilOut,
    css: (t) =>
      `opacity: ${t}; transform-origin: ${origin}; transform: translate3d(0, ${(1 - t) * -4}px, 0) scale(${0.96 + 0.04 * t});`,
  };
}

/**
 * Subtle vertical reveal for notifications and route content.
 */
export function softReveal(
  _node: Element,
  { direction = "in", y = 8, duration }: { direction?: "in" | "out"; y?: number; duration?: number } = {},
): TransitionConfig {
  const isOut = direction === "out";
  const dur = duration ?? (isOut ? 150 : 200);
  if (prefersReducedMotion()) {
    return {
      duration: 120,
      easing: easeEmilOut,
      css: (t) => `opacity: ${t};`,
    };
  }

  return {
    duration: dur,
    easing: easeEmilOut,
    css: (t) => `opacity: ${t}; transform: translate3d(0, ${(1 - t) * y}px, 0);`,
  };
}

/**
 * Backdrop opacity fade (interruptible and fast).
 */
export function backdropFade(
  _node: Element,
  { direction = "in" }: { direction?: "in" | "out" } = {},
): TransitionConfig {
  return {
    duration: direction === "out" ? 150 : 180,
    easing: easeEmilOut,
    css: (t) => `opacity: ${t};`,
  };
}
