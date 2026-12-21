"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { formatPrice } from "@/config/appConfig";
import { useStore } from "@/context/StoreContext";

export function HeroCarousel() {
  const { banners, visibleProducts } = useStore();
  const activeBanners = banners.filter((b) => b.isActive);
  const [index, setIndex] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeBanners.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  if (activeBanners.length === 0) return null;
  const current = activeBanners[index % activeBanners.length];
  const featured3d = visibleProducts.slice(0, 3);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 8, ry: x * 10 });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] shadow-xs"
    >
      <div
        className="flex min-h-[195px] items-center justify-between gap-6 p-6 text-white transition-all duration-500 sm:min-h-[235px] sm:p-8"
        style={{ background: current.bgGradient }}
      >
        <div className="max-w-xl z-10">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-xs">
            <Sparkles className="h-3 w-3" /> {current.badge}
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {current.title}
          </h1>
          <p className="mt-1.5 text-xs text-white/90 sm:text-sm">
            {current.subtitle}
          </p>

          <div className="mt-5 flex items-center gap-4">
            <Link
              href={current.ctaLink}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#111827] shadow-sm transition hover:bg-[#F4F6F8] sm:text-sm"
            >
              {current.ctaText}
              <ArrowRight className="h-4 w-4" />
            </Link>

            {activeBanners.length > 1 && (
              <div className="flex items-center gap-1.5">
                {activeBanners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === index ? "w-6 bg-white" : "w-2 bg-white/40"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3D Floating Product Showcase */}
        <div
          className="hidden md:flex items-center gap-3 pr-4 tilt-3d"
          style={{
            transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {featured3d.map((p, idx) => (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              className={`group relative w-28 rounded-2xl bg-white/95 p-2 text-[#111827] shadow-xl backdrop-blur-xs transition duration-300 hover:-translate-y-1.5 ${
                idx === 1 ? "-translate-y-2 scale-105" : "opacity-95"
              }`}
              style={{
                transform: `translateZ(${idx === 1 ? 36 : 16}px)`,
              }}
            >
              <img
                src={p.images[0]}
                alt={p.title}
                fetchPriority={idx === 0 ? "high" : "auto"}
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = "/images/products/kashmiri-red-apples.jpg";
                }}
                className="h-20 w-full rounded-xl object-cover"
              />
              <p className="mt-1 truncate text-[10px] font-bold">{p.title}</p>
              <p className="text-[11px] font-extrabold text-[#0C831F]">
                {formatPrice(p.variants[0]?.price ?? 0)}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {activeBanners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() =>
              setIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
            }
            className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/25 p-1.5 text-white backdrop-blur-xs hover:bg-black/40 sm:block"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setIndex((prev) => (prev + 1) % activeBanners.length)}
            className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/25 p-1.5 text-white backdrop-blur-xs hover:bg-black/40 sm:block"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </section>
  );
}
