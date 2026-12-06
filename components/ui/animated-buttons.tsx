"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Shine } from "@animate-ui/react/primitives/effects/shine";
import {
  MotionGrid,
  MotionGridCells,
  type Frames,
} from "@animate-ui/react/primitives/motion-grid";
import {
  RotatingText,
  RotatingTextContainer,
} from "@animate-ui/react/primitives/texts/rotating";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* 1. SlideTextButton (Kinetic two-layer hover text swap, RTL & Persian safe) */
/* -------------------------------------------------------------------------- */

interface SlideTextButtonProps {
  text: string;
  hoverText?: string;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  className?: string;
  icon?: React.ReactNode;
  variant?: "primary" | "ghost" | "outline";
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
}

export function SlideTextButton({
  text,
  hoverText,
  href,
  onClick,
  className,
  icon,
  variant = "primary",
  disabled = false,
  type = "button",
  ariaLabel,
}: SlideTextButtonProps) {
  const secondary = hoverText ?? text;

  const variantClasses =
    variant === "primary"
      ? "bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-[0_8px_24px_var(--accent-glow)] hover:brightness-105"
      : variant === "outline"
        ? "border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-[var(--text-primary)] hover:border-[var(--accent)]"
        : "bg-[var(--bg-elevated)]/70 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]";

  const inner = (
    <>
      <span className="relative inline-flex h-[1.35em] flex-col overflow-hidden leading-[1.35]">
        <span className="inline-flex h-[1.35em] shrink-0 items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
          {text}
        </span>
        <span
          aria-hidden="true"
          className="inline-flex h-[1.35em] shrink-0 items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
        >
          {secondary}
        </span>
      </span>
      {icon && (
        <span className="inline-flex shrink-0 items-center transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
          {icon}
        </span>
      )}
    </>
  );

  const baseClass = cn(
    "group relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
    variantClasses,
    className,
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className={baseClass}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={baseClass}
    >
      {inner}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. LiquidButton (Rising wave sweep fill + spring press)                    */
/* -------------------------------------------------------------------------- */

interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  children: React.ReactNode;
  variant?: "accent" | "surface";
}

export function LiquidButton({
  href,
  children,
  className,
  variant = "accent",
  ...props
}: LiquidButtonProps) {
  const isAccent = variant === "accent";
  const baseClass = cn(
    "group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border px-5 py-2.5 text-sm font-semibold transition-all duration-300 active:scale-[0.97]",
    isAccent
      ? "border-[var(--accent)]/45 bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-cta-fg)]"
      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]",
    className,
  );

  const liquidWave = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 h-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:h-[140%]",
          isAccent
            ? "bg-[var(--accent-cta)]"
            : "bg-[var(--accent-soft)]",
        )}
        style={{
          borderTopLeftRadius: "42% 24%",
          borderTopRightRadius: "42% 24%",
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {liquidWave}
      </Link>
    );
  }

  return (
    <button type={props.type ?? "button"} className={baseClass} {...props}>
      {liquidWave}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. RingOffsetButton (Crisp halo ring offset expansion on hover)            */
/* -------------------------------------------------------------------------- */

interface RingOffsetButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  children: React.ReactNode;
}

export function RingOffsetButton({
  href,
  children,
  className,
  ...props
}: RingOffsetButtonProps) {
  const baseClass = cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)] ring-0 ring-[var(--accent)]/50 ring-offset-0 ring-offset-[var(--bg-canvas)] transition-all duration-200 hover:bg-[var(--accent-cta)] hover:text-[var(--accent-cta-fg)] hover:ring-2 hover:ring-offset-2 active:scale-[0.97]",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {children}
      </Link>
    );
  }

  return (
    <button type={props.type ?? "button"} className={baseClass} {...props}>
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ExpandingArrowPill (RTL-safe pill with expanding circular arrow track)  */
/* -------------------------------------------------------------------------- */

interface ExpandingArrowPillProps {
  label: string;
  href?: string;
  onClick?: () => void;
  className?: string;
  icon?: React.ReactNode;
}

export function ExpandingArrowPill({
  label,
  href,
  onClick,
  className,
  icon,
}: ExpandingArrowPillProps) {
  const cls = cn(
    "group relative inline-flex h-12 cursor-pointer items-center overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 ps-6 pe-14 text-sm font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md transition-all duration-300 hover:border-[var(--accent)] active:scale-[0.98]",
    className,
  );

  const body = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute end-1 top-1 bottom-1 w-10 rounded-full bg-[var(--accent-cta)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-[calc(100%-0.5rem)]"
      />
      <span className="relative z-10 transition-colors duration-200 group-hover:text-[var(--accent-cta-fg)]">
        {label}
      </span>
      <span className="pointer-events-none absolute end-1 top-1 z-10 flex h-10 w-10 items-center justify-center text-[var(--accent-cta-fg)] transition-transform duration-300 group-hover:scale-105">
        {icon ?? <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
      </span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. GlowButton, ShinyButton & ChromeButton (wrapped with @animate-ui Shine) */
/* -------------------------------------------------------------------------- */

interface SpecialtyButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
}

export function GlowButton({
  children,
  href,
  onClick,
  className,
  disabled,
  type = "button",
  ariaLabel,
}: SpecialtyButtonProps) {
  const inner = (
    <Shine
      deg={-15}
      duration={1200}
      loop
      loopDelay={500}
      opacity={0.35}
      className="inline-flex rounded-full"
    >
      <span
        className={cn(
          "relative inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-cta)] px-6 py-3 text-sm font-bold text-[var(--accent-cta-fg)] shadow-[0_0_28px_var(--accent-glow)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97]",
          className,
        )}
      >
        {children}
      </span>
    </Shine>
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className="inline-flex">
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className="inline-flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
    >
      {inner}
    </button>
  );
}

export function ShinyButton({
  children,
  href,
  onClick,
  className,
  disabled,
  type = "button",
  ariaLabel,
}: SpecialtyButtonProps) {
  const inner = (
    <Shine
      deg={-15}
      duration={1200}
      loop
      loopDelay={500}
      opacity={0.28}
      className="inline-flex rounded-2xl"
    >
      <span
        className={cn(
          "relative inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] shadow-sm transition-all duration-200 hover:border-[var(--accent)] active:scale-[0.97]",
          className,
        )}
      >
        {children}
      </span>
    </Shine>
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className="inline-flex">
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className="inline-flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
    >
      {inner}
    </button>
  );
}

export function ChromeButton({
  children,
  href,
  onClick,
  className,
  disabled,
  type = "button",
  ariaLabel,
}: SpecialtyButtonProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[linear-gradient(180deg,rgba(255,255,255,0.14),rgba(255,255,255,0.03))] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_14px_rgba(0,0,0,0.16)] backdrop-blur-md transition-all duration-200 hover:border-[var(--accent)] hover:-translate-y-0.5 active:scale-[0.97] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.1),rgba(255,255,255,0.02))]",
        className,
      )}
    >
      {children}
    </span>
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className="inline-flex">
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className="inline-flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
    >
      {content}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. LiveStatusButton (MotionGrid 5x5 + RotatingText live status indicator)  */
/* -------------------------------------------------------------------------- */

export type LiveSystemStatus =
  | "idle"
  | "importing"
  | "syncing"
  | "searching"
  | "busy"
  | "saving"
  | "initializing";

const STATUS_FRAMES: Record<LiveSystemStatus, Frames> = {
  idle: [
    [[2, 2], [1, 2], [3, 2], [2, 1], [2, 3]],
    [[2, 2], [0, 2], [4, 2], [2, 0], [2, 4]],
  ],
  importing: [
    [[2, 0], [2, 1], [2, 2], [1, 1], [3, 1]],
    [[2, 1], [2, 2], [2, 3], [1, 2], [3, 2]],
    [[2, 2], [2, 3], [2, 4], [1, 3], [3, 3]],
    [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
  ],
  syncing: [
    [[1, 0], [2, 0], [3, 0], [4, 1], [4, 2]],
    [[4, 1], [4, 2], [4, 3], [3, 4], [2, 4]],
    [[3, 4], [2, 4], [1, 4], [0, 3], [0, 2]],
    [[0, 3], [0, 2], [0, 1], [1, 0], [2, 0]],
  ],
  searching: [
    [[0, 1], [1, 0], [2, 0], [3, 1], [2, 2], [1, 2], [0, 1]],
    [[1, 1], [2, 0], [3, 1], [2, 2], [4, 4]],
    [[2, 1], [3, 1], [3, 2], [1, 3], [4, 4]],
  ],
  busy: [
    [[0, 2], [1, 2], [2, 2]],
    [[1, 2], [2, 2], [3, 2]],
    [[2, 2], [3, 2], [4, 2]],
    [[1, 1], [2, 2], [3, 3]],
  ],
  saving: [
    [[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [1, 3], [2, 3], [3, 3]],
    [[0, 2], [1, 3], [2, 4], [3, 2], [4, 1]],
  ],
  initializing: [
    [[2, 2]],
    [[1, 1], [3, 1], [1, 3], [3, 3]],
    [[0, 0], [4, 0], [2, 2], [0, 4], [4, 4]],
  ],
};

const STATUS_LABELS: Record<LiveSystemStatus, { fa: string[]; en: string[] }> = {
  idle: { fa: ["آماده پاسخ‌گویی"], en: ["Ready"] },
  importing: { fa: ["در حال ایمپورت...", "بررسی مدل‌ها..."], en: ["Importing...", "Reading models..."] },
  syncing: { fa: ["همگام‌سازی...", "به‌روزرسانی وضعیت..."], en: ["Syncing...", "Updating state..."] },
  searching: { fa: ["در حال جستجو...", "اسکن تاریخچه..."], en: ["Searching...", "Scanning history..."] },
  busy: { fa: ["در حال پردازش...", "ساخت پاسخ..."], en: ["Busy...", "Thinking..."] },
  saving: { fa: ["در حال ذخیره...", "ثبت در IndexedDB..."], en: ["Saving...", "Persisting..."] },
  initializing: { fa: ["راه‌اندازی...", "آماده‌سازی هسته..."], en: ["Initializing...", "Booting core..."] },
};

interface LiveStatusButtonProps {
  status: LiveSystemStatus;
  language?: "fa" | "en";
  onClick?: () => void;
  className?: string;
  labelOverride?: string;
}

export function LiveStatusButton({
  status,
  language = "fa",
  onClick,
  className,
  labelOverride,
}: LiveStatusButtonProps) {
  const frames = STATUS_FRAMES[status] ?? STATUS_FRAMES.idle;
  const labels = labelOverride
    ? [labelOverride]
    : STATUS_LABELS[status]?.[language] ?? ["Ready"];
  const isActive = status !== "idle";

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-2 rounded-xl border px-2.5 text-[11px] font-semibold transition-colors",
        isActive
          ? "border-[var(--accent)]/45 bg-[var(--accent-soft)] text-[var(--accent)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
        className,
      )}
    >
      <MotionGrid
        gridSize={[5, 5]}
        frames={frames}
        duration={isActive ? 220 : 620}
        animate
        className="grid h-3.5 w-3.5 shrink-0 grid-cols-5 gap-[1px]"
      >
        <MotionGridCells
          activeProps={{
            className: cn(
              "h-full w-full rounded-[1px]",
              isActive ? "bg-[var(--accent)]" : "bg-emerald-500 dark:bg-emerald-400",
            ),
          }}
          inactiveProps={{
            className: "h-full w-full rounded-[1px] bg-current/15",
          }}
        />
      </MotionGrid>
      <RotatingTextContainer
        key={`${status}-${language}-${labels.join("|")}`}
        text={labels}
        duration={1800}
        className="min-w-[68px] overflow-hidden text-start"
      >
        <RotatingText className="block truncate whitespace-nowrap leading-none" />
      </RotatingTextContainer>
    </motion.button>
  );
}
