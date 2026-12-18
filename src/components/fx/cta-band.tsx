"use client";

import Link from "next/link";
import { useRef } from "react";
import { LogoMark } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";
import { ScrambleText } from "./scramble-text";

/** Closing call to action with a scrambling headline and a mouse-tilted 3D mark (portfolio site CtaBand). */
export function CtaBand({ title, button, href }: { title: string; button: string; href: string }) {
  const mark = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !mark.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    mark.current.style.transform = `perspective(800px) rotateY(${x * 30}deg) rotateX(${-y * 30}deg)`;
  };
  return (
    <section
      aria-labelledby="cta-band-title"
      onPointerMove={onMove}
      onPointerLeave={() => mark.current && (mark.current.style.transform = "")}
      className="relative mx-auto flex max-w-7xl items-center justify-between gap-10 px-4 py-20 sm:px-6 md:py-28"
    >
      <div className="max-w-2xl">
        <ScrambleText as="h2" id="cta-band-title" text={title} speed={22} className="text-xl leading-relaxed md:text-3xl" />
        <Link href={href} className={buttonClass("primary", "lg", "mt-8")}>
          <ScrambleText text={button} trigger="hover" />
        </Link>
      </div>
      <div className="relative hidden md:block" aria-hidden="true">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgb(var(--accent-rgb)/0.3),transparent_70%)]" />
        <div ref={mark} className="relative transition-transform duration-300 ease-out [transform-style:preserve-3d]">
          <LogoMark large className="size-56 drop-shadow-[0_0_40px_rgba(59,130,246,0.45)]" />
        </div>
      </div>
    </section>
  );
}
