"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark";

interface SwitchButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "sm" | "default" | "lg";
  showLabel?: boolean;
  theme?: Theme;
  onThemeChange?: (theme: Theme) => void;
  reveal?: boolean;
  language?: "fa" | "en";
}

const SIZES = {
  sm: { button: "h-8 gap-1.5 px-2.5 text-[13px]", square: "w-8", icon: 14 },
  default: { button: "h-9 gap-2 px-3 text-sm", square: "w-9", icon: 16 },
  lg: { button: "h-10 gap-2 px-3.5 text-[15px]", square: "w-10", icon: 18 },
};

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_REVEAL = "cubic-bezier(0.4, 0, 0.2, 1)";
const REVEAL_ATTR = "data-theme-reveal";
const REVEAL_STYLE_ID = "kokonut-theme-reveal";
const REVEAL_CSS = `html[${REVEAL_ATTR}]::view-transition-old(root),html[${REVEAL_ATTR}]::view-transition-new(root){animation:none;mix-blend-mode:normal}`;

const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const RAYS = RAY_ANGLES.map((deg) => {
  const rad = (deg * Math.PI) / 180;
  const at = (r: number) => ({
    x: Number((12 + r * Math.cos(rad)).toFixed(2)),
    y: Number((12 + r * Math.sin(rad)).toFixed(2)),
  });
  return { deg, from: at(7.5), to: at(10) };
});

const ANIMATED_PROPS = ["opacity", "scale", "translate", "filter"] as const;

type Snapshot = Map<Element, Keyframe>;

function snapshot(elements: Element[]): Snapshot {
  const map: Snapshot = new Map();
  for (const el of elements) {
    const style = getComputedStyle(el);
    const frame: Keyframe = { offset: 0 };
    for (const prop of ANIMATED_PROPS) {
      frame[prop] = style.getPropertyValue(prop);
    }
    map.set(el, frame);
    for (const animation of el.getAnimations()) {
      animation.cancel();
    }
  }
  return map;
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ensureRevealStyle() {
  if (document.getElementById(REVEAL_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = REVEAL_STYLE_ID;
  style.textContent = REVEAL_CSS;
  document.head.appendChild(style);
}

function timing(el: Element, toDark: boolean): KeyframeAnimationOptions {
  const { part, index = "0" } = (el as HTMLElement | SVGElement).dataset;
  const i = Number(index);
  switch (part) {
    case "ray":
      return {
        delay: toDark ? i * 18 : 140 + i * 22,
        duration: 260,
        easing: EASE_OUT,
      };
    case "bite":
      return { delay: toDark ? 60 : 0, duration: 380, easing: EASE_IN_OUT };
    case "disc":
      return { delay: toDark ? 40 : 0, duration: 380, easing: EASE_OUT };
    default:
      return { duration: 240, easing: EASE_OUT };
  }
}

function morph(from: Snapshot, toDark: boolean) {
  if (prefersReducedMotion()) return;
  for (const [el, frame] of from) {
    el.animate([frame, {}], { ...timing(el, toDark), fill: "backwards" });
  }
}

let revealRunning = false;

function revealFrom(button: HTMLElement, apply: () => void) {
  const doc = document as Document & { activeViewTransition?: unknown };
  if (
    typeof doc.startViewTransition !== "function" ||
    prefersReducedMotion() ||
    revealRunning ||
    doc.activeViewTransition
  ) {
    apply();
    return;
  }

  ensureRevealStyle();
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const r = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const root = document.documentElement;
  root.setAttribute(REVEAL_ATTR, "");
  revealRunning = true;

  let transition: ViewTransition;
  try {
    transition = doc.startViewTransition(() => flushSync(apply));
  } catch {
    revealRunning = false;
    root.removeAttribute(REVEAL_ATTR);
    apply();
    return;
  }

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${r}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 560,
          easing: EASE_REVEAL,
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {});

  transition.finished.finally(() => {
    revealRunning = false;
    root.removeAttribute(REVEAL_ATTR);
  });
}

export default function SwitchButton({
  className,
  size = "default",
  showLabel = false,
  theme: controlledTheme,
  onThemeChange,
  reveal = true,
  language = "en",
  onClick,
  ...props
}: SwitchButtonProps) {
  const [uncontrolled, setUncontrolled] = useState<Theme>("dark");
  const isControlled = controlledTheme !== undefined;
  const theme = isControlled ? controlledTheme : uncontrolled;
  const isDark = theme === "dark";

  const svgRef = useRef<SVGSVGElement>(null);
  const maskId = useId();
  const spec = SIZES[size];
  const fa = language === "fa";
  const visibleLabel = isDark
    ? fa
      ? "تیره"
      : "Dark"
    : fa
      ? "روشن"
      : "Light";
  const accessibleLabel = isDark
    ? fa
      ? "تغییر به حالت روشن"
      : "Switch to light mode"
    : fa
      ? "تغییر به حالت تاریک"
      : "Switch to dark mode";

  useEffect(() => {
    if (isControlled) return;
    setUncontrolled(
      document.documentElement.classList.contains("dark") ? "dark" : "light",
    );
  }, [isControlled]);

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;

    const next: Theme = isDark ? "light" : "dark";
    const toDark = next === "dark";

    const animated = svgRef.current
      ? [...svgRef.current.querySelectorAll("[data-part]")]
      : [];
    const from = snapshot(animated);

    const apply = () => {
      const root = document.documentElement;
      root.classList.toggle("dark", toDark);
      root.setAttribute("data-theme", next);
      root.setAttribute("data-palette", toDark ? "modern-dark" : "minimal-light");
      if (!isControlled) setUncontrolled(next);
      onThemeChange?.(next);
    };

    if (reveal) {
      revealFrom(event.currentTarget, apply);
    } else {
      apply();
    }

    requestAnimationFrame(() => morph(from, toDark));
  };

  return (
    <button
      aria-label={props["aria-label"] ?? accessibleLabel}
      aria-pressed={isDark}
      className={cn(
        "group relative inline-flex cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] transition-[background-color,border-color,color,transform] duration-200 hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)] active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-canvas)]",
        spec.button,
        !showLabel && ["px-0", spec.square],
        className,
      )}
      onClick={toggle}
      title={props.title ?? accessibleLabel}
      type="button"
      {...props}
    >
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="shrink-0 text-[var(--accent)]"
        fill="none"
        height={spec.icon}
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.75"
        viewBox="0 0 24 24"
        width={spec.icon}
      >
        <defs>
          <mask id={maskId}>
            <rect fill="white" height="24" width="24" x="0" y="0" />
            <circle
              cx="15.5"
              cy="9"
              data-part="bite"
              fill="black"
              r="7.2"
              stroke="none"
              style={{
                translate: isDark ? "0px 0px" : "8px -8px",
                opacity: isDark ? 1 : 0,
              }}
            />
          </mask>
        </defs>

        <circle
          cx="12"
          cy="12"
          data-part="disc"
          fill="currentColor"
          mask={`url(#${maskId})`}
          r="9"
          stroke="none"
          style={{
            scale: isDark ? 0.96 : 0.45,
            transformOrigin: "12px 12px",
          }}
        />

        {RAYS.map((ray, i) => (
          <line
            key={ray.deg}
            data-index={i}
            data-part="ray"
            style={{
              opacity: isDark ? 0 : 1,
              scale: isDark ? 0.25 : 1,
              filter: isDark ? "blur(1.5px)" : "blur(0px)",
              transformOrigin: "12px 12px",
            }}
            x1={ray.from.x}
            x2={ray.to.x}
            y1={ray.from.y}
            y2={ray.to.y}
          />
        ))}
      </svg>

      {showLabel && (
        <span className="leading-none tracking-[-0.01em]">{visibleLabel}</span>
      )}
    </button>
  );
}
