'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function SiteScrollChoreographer() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.getElementById('site-main');
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) return;

    const animations = new Map<Element, Animation>();
    const near = new WeakMap<Element, boolean>();
    let previous = window.scrollY;
    let direction = 1;
    let traveled = false;
    const onScroll = () => {
      const next = window.scrollY;
      if (next !== previous) {
        direction = next > previous ? 1 : -1;
        traveled = true;
      }
      previous = next;
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const reentered = near.has(target) && !near.get(target);
          near.set(target, isIntersecting);
          if (
            !isIntersecting ||
            (target.getBoundingClientRect().top < 0 && !reentered) ||
            !traveled ||
            preference.matches ||
            target.contains(document.activeElement)
          )
            continue;
          const headings = target.querySelectorAll(
            ':scope > h2, :scope > h3, :scope > p, :scope > header, :scope > div > h2, :scope > div > p',
          );
          const elements = headings.length ? Array.from(headings).slice(0, 4) : [target];
          elements.forEach((item, index) => {
            if (item.closest('[data-motion-reveal="true"]')) return;
            animations.get(item)?.cancel();
            const animation = item.animate(
              [
                { transform: `translateY(${direction > 0 ? 18 : -14}px)`, opacity: direction > 0 ? 0.35 : 0.6 },
                { transform: 'translateY(0)', opacity: 1 },
              ],
              {
                duration: direction > 0 ? 500 : 380,
                easing: 'cubic-bezier(.2,.8,.2,1)',
                delay: index * 50,
                fill: 'backwards',
              },
            );
            animations.set(item, animation);
            animation.onfinish = () => {
              if (animations.get(item) === animation) animations.delete(item);
            };
          });
        }
      },
      { rootMargin: '0px 0px -32px 0px' },
    );

    root
      .querySelectorAll('section:not(:has(h1)):not([data-motion-reveal="true"]), article > h2, article > p')
      .forEach((item) => observer.observe(item));
    const cancel = () => {
      animations.forEach((animation) => animation.cancel());
      animations.clear();
    };
    preference.addEventListener('change', cancel);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      cancel();
      preference.removeEventListener('change', cancel);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);
  return null;
}
