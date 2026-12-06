'use client';

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useSitePrefs } from './SiteContext';

/**
 * Continuous scroll-driven laser beam that descends down the viewport
 * and projects a soft glowing flare onto every section using the active theme palette.
 */
export function ScrollLaserBeam() {
  const { isDark, paletteConfig } = useSitePrefs();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.35,
  });

  const beamHeight = useTransform(smoothProgress, [0, 1], ['8%', '100%']);
  const headTop = useTransform(smoothProgress, [0, 1], ['8%', '92%']);
  const headOpacity = useTransform(smoothProgress, [0, 0.04, 0.96, 1], [0.45, 0.95, 0.95, 0.55]);

  if (reduce) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      style={{ mixBlendMode: isDark ? 'screen' : 'multiply' }}
    >
      {/* Continuous vertical laser core down the center */}
      <motion.div
        style={{
          height: beamHeight,
          background: `linear-gradient(to bottom, transparent, ${paletteConfig.primary}55, ${paletteConfig.accent}bb)`,
        }}
        className="absolute left-1/2 top-0 w-[2px] -translate-x-1/2"
      />

      {/* Soft wide vertical beam glow */}
      <motion.div
        style={{
          height: beamHeight,
          background: `linear-gradient(to bottom, transparent, ${paletteConfig.primary}14, ${paletteConfig.accent}1f)`,
        }}
        className="absolute left-1/2 top-0 w-16 -translate-x-1/2 blur-xl"
      />

      {/* Traveling laser impact flare that shines onto the current section */}
      <motion.div
        style={{ top: headTop, opacity: headOpacity }}
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div
          className="h-44 w-[520px] max-w-[92vw] rounded-full blur-3xl"
          style={{
            background: isDark
              ? `radial-gradient(ellipse at center, ${paletteConfig.primary}30 0%, ${paletteConfig.accent}16 45%, transparent 75%)`
              : `radial-gradient(ellipse at center, ${paletteConfig.primary}1c 0%, ${paletteConfig.accent}0e 45%, transparent 75%)`,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[2px] w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[1px]"
          style={{
            background: isDark
              ? `linear-gradient(90deg, transparent, ${paletteConfig.primary}90, rgba(255, 255, 255, 0.72), ${paletteConfig.accent}90, transparent)`
              : `linear-gradient(90deg, transparent, ${paletteConfig.primary}55, transparent)`,
          }}
        />
      </motion.div>
    </div>
  );
}
