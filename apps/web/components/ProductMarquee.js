'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ProductCard, ProductSkeleton } from './ProductCard';

gsap.registerPlugin(useGSAP);

export function ProductMarquee({ products }) {
  const root = useRef(null);
  const tweenRef = useRef(null);

  useGSAP(
    () => {
      const track = root.current?.querySelector('.product-marquee-track');
      if (!track || !products?.length) return undefined;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

      tweenRef.current = gsap.to(track, {
        xPercent: -50,
        duration: Math.max(22, products.length * 4),
        ease: 'none',
        repeat: -1,
      });

      return () => {
        tweenRef.current = null;
      };
    },
    {
      scope: root,
      dependencies: [products?.map((product) => product.id).join(',') || ''],
      revertOnUpdate: true,
    },
  );

  function pause() {
    tweenRef.current?.pause();
  }

  function play() {
    tweenRef.current?.play();
  }

  if (!products) {
    return (
      <div className="product-marquee" ref={root}>
        <div className="product-marquee-track is-static">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  const loop = products.length ? [...products, ...products] : [];

  return (
    <div
      className="product-marquee"
      ref={root}
      onMouseEnter={pause}
      onMouseLeave={play}
      onFocusCapture={pause}
      onBlurCapture={play}
    >
      <div className="product-marquee-track">
        {loop.map((product, index) => (
          <ProductCard
            key={`${product.id}-${index}`}
            product={product}
            testId={index < products.length ? 'product-card' : null}
          />
        ))}
      </div>
    </div>
  );
}
