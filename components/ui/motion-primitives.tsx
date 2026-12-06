"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import { Blur, Blurs } from "@animate-ui/react/primitives/effects/blur";
import { Effect, Effects } from "@animate-ui/react/primitives/effects/effect";
import { ScrollFade } from "@animate-ui/react/primitives/effects/scroll-fade";
import { Shine } from "@animate-ui/react/primitives/effects/shine";
import {
  TypingText,
  TypingTextCursor,
} from "@animate-ui/react/primitives/texts/typing";
import { cn } from "@/lib/utils";

export { Blur, Blurs, Effect, Effects, ScrollFade, Shine, TypingText, TypingTextCursor };

/* -------------------------------------------------------------------------- */
/* LocalizedTypingText (RTL/LTR & Persian connected shaping safe)             */
/* -------------------------------------------------------------------------- */

interface LocalizedTypingTextProps {
  text: string | string[];
  language?: "fa" | "en";
  duration?: number;
  delay?: number;
  holdDelay?: number;
  loop?: boolean;
  className?: string;
  cursorClassName?: string;
  inView?: boolean;
  inViewOnce?: boolean;
}

export function LocalizedTypingText({
  text,
  language = "fa",
  duration = 55,
  delay = 120,
  holdDelay = 1600,
  loop = false,
  className,
  cursorClassName,
  inView = true,
  inViewOnce = false,
}: LocalizedTypingTextProps) {
  return (
    <span
      dir={language === "fa" ? "rtl" : "ltr"}
      className={cn("inline-flex items-baseline gap-0.5", className)}
    >
      <TypingText
        text={text}
        duration={duration}
        delay={delay}
        holdDelay={holdDelay}
        loop={loop}
        inView={inView}
        inViewOnce={inViewOnce}
      >
        <TypingTextCursor
          className={cn(
            "inline-block h-[1em] w-[2px] translate-y-[0.12em] rounded-full bg-[var(--accent)]",
            cursorClassName,
          )}
        />
      </TypingText>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* GlyphBackground (Subtle floating math & physics glyphs for feature bands)  */
/* -------------------------------------------------------------------------- */

const MATH_GLYPHS = ["∑", "∫", "∇", "λ", "∀", "∃", "⊕", "π", "∂", "ℏ", "Δ", "∞"];

export function GlyphBackground({
  className,
  density = 14,
  opacity = 0.08,
}: {
  className?: string;
  density?: number;
  opacity?: number;
}) {
  const glyphs = useMemo(() => {
    const out: Array<{
      char: string;
      left: string;
      top: string;
      size: number;
      duration: number;
      delay: number;
    }> = [];
    for (let i = 0; i < density; i++) {
      out.push({
        char: MATH_GLYPHS[i % MATH_GLYPHS.length],
        left: `${((i * 37 + 11) % 92) + 4}%`,
        top: `${((i * 53 + 7) % 86) + 6}%`,
        size: 16 + ((i * 7) % 18),
        duration: 8 + (i % 5) * 2.2,
        delay: (i % 4) * 0.7,
      });
    }
    return out;
  }, [density]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className,
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, var(--border-strong) 1px, transparent 0)",
          backgroundSize: "26px 26px",
          opacity: opacity * 1.4,
        }}
      />
      {glyphs.map((g, idx) => (
        <motion.span
          key={`${g.char}-${idx}`}
          className="absolute font-mono font-semibold text-[var(--accent)]"
          style={{
            left: g.left,
            top: g.top,
            fontSize: `${g.size}px`,
            opacity,
          }}
          animate={{
            y: [0, -10, 0, 8, 0],
            opacity: [opacity * 0.7, opacity * 1.4, opacity * 0.7],
          }}
          transition={{
            duration: g.duration,
            delay: g.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {g.char}
        </motion.span>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* BubbleBackground (Soft drifting luminous orbs for CTA & secondary bands)   */
/* -------------------------------------------------------------------------- */

export function BubbleBackground({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      <motion.div
        className="absolute -start-20 -top-24 h-72 w-72 rounded-full bg-[var(--accent)]/18 blur-3xl"
        animate={{ x: [0, 32, -16, 0], y: [0, 24, 8, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -end-20 top-1/3 h-80 w-80 rounded-full bg-fuchsia-500/12 blur-3xl dark:bg-fuchsia-500/16"
        animate={{ x: [0, -28, 18, 0], y: [0, -22, 16, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[-6rem] start-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl dark:bg-cyan-400/12"
        animate={{ x: [0, 22, -20, 0], y: [0, -18, 12, 0] }}
        transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}
