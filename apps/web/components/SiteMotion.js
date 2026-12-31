'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SiteMotion({ children }) {
  const root = useRef(null);
  const pathname = usePathname();

  useGSAP(
    (context, contextSafe) => {
      if (prefersReducedMotion() || !root.current) return undefined;

      const reveal = contextSafe(() => {
        const cards = gsap.utils.toArray(
          '.product-card:not([data-lived]), .review-card:not([data-lived]), .cause-tile:not([data-lived]), .craft-card:not([data-lived]), .maker-tile:not([data-lived])',
          root.current,
        );
        if (!cards.length) return;
        cards.forEach((card) => card.setAttribute('data-lived', '1'));
        gsap.from(cards, {
          y: 32,
          autoAlpha: 0,
          duration: 0.62,
          stagger: 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity,visibility',
        });
      });

      reveal();

      const hero = root.current.querySelector('.hero-market');
      if (hero) {
        gsap.from(hero.querySelectorAll('.hero-copy > *'), {
          y: 18,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility',
        });
        gsap.from(hero, {
          y: 16,
          autoAlpha: 0,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });
        hero.querySelectorAll('img').forEach((image, index) => {
          gsap.to(image, {
            y: index === 1 ? 8 : index === 2 ? -6 : -10,
            duration: 2.4 + index * 0.4,
            yoyo: true,
            repeat: -1,
            ease: 'sine.inOut',
          });
        });
      }

      const trust = root.current.querySelectorAll('.trust-pills article');
      if (trust.length) {
        gsap.from(trust, {
          y: 16,
          autoAlpha: 0,
          duration: 0.5,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.15,
        });
      }

      let frame = 0;
      const observer = new MutationObserver(() => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          reveal();
        });
      });
      observer.observe(root.current, { childList: true, subtree: true });

      return () => {
        observer.disconnect();
        if (frame) cancelAnimationFrame(frame);
      };
    },
    { scope: root, dependencies: [pathname], revertOnUpdate: true },
  );

  return (
    <div ref={root} className="site-motion">
      {children}
    </div>
  );
}
