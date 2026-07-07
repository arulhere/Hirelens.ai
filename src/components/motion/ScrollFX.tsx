import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/** Thin scroll progress bar at the top of the viewport */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      el.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return <div ref={ref} className="scroll-progress w-full" style={{ transform: "scaleX(0)" }} />;
}

/** Reveal children on scroll with blur/translate. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 30,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anim = gsap.fromTo(
      el,
      { autoAlpha: 0, y },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.75,
        ease: "power3.out",
        delay,
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      },
    );
    return () => {
      anim.scrollTrigger?.kill();
      anim.kill();
    };
  }, [delay, y]);
  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}

/**
 * 3D scrolling text — pins for a bit and rotates/translates in z as user scrolls.
 * Purely visual, feasible in HTML/CSS + GSAP ScrollTrigger.
 */
export function Parallax3DText({ lines, className }: { lines: string[]; className?: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const stack = stackRef.current;
    if (!scene || !stack) return;
    const items = Array.from(stack.querySelectorAll<HTMLElement>("[data-line]"));

    const ctx = gsap.context(() => {
      gsap.set(items, {
        opacity: 0,
        y: 60,
        rotateX: -35,
        transformPerspective: 1200,
        transformOrigin: "center center",
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scene,
          start: "top top",
          end: `+=${items.length * 500}`,
          pin: true,
          scrub: 0.8,
        },
      });

      items.forEach((el, i) => {
        tl.to(el, { opacity: 1, y: 0, rotateX: 0, duration: 1, ease: "power3.out" }, i).to(
          el,
          { opacity: 0.15, y: -40, rotateX: 25, duration: 1, ease: "power2.in" },
          i + 0.9,
        );
      });
    }, scene);

    return () => ctx.revert();
  }, [lines]);

  return (
    <section
      ref={sceneRef}
      className={cn(
        "relative h-screen w-full overflow-hidden bg-foreground text-background perspective-scene",
        className,
      )}
    >
      <div className="absolute inset-0 opacity-[0.06] dot-grid" aria-hidden />
      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={stackRef} className="relative w-full max-w-6xl px-6 text-center">
          {lines.map((line, i) => (
            <div
              key={i}
              data-line
              className="absolute inset-x-0 mx-auto font-display text-5xl md:text-7xl lg:text-[8rem] leading-[0.95] tracking-tight text-balance"
              style={{ willChange: "transform, opacity" }}
            >
              {line.split(" ").map((w, wi) =>
                wi === Math.floor(line.split(" ").length / 2) ? (
                  <span key={wi} className="font-display-italic text-primary/90">
                    {" "}
                    {w}{" "}
                  </span>
                ) : (
                  <span key={wi}> {w} </span>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.4em] text-background/40">
        scroll
      </div>
    </section>
  );
}

/** Simple mouse-follow parallax for a wrapper. */
export function MouseParallax({
  children,
  strength = 12,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * strength;
      const y = ((e.clientY - r.top) / r.height - 0.5) * strength;
      el.style.transform = `perspective(1200px) rotateY(${x * 0.4}deg) rotateX(${-y * 0.4}deg) translate3d(${x}px, ${y}px, 0)`;
    };
    const onLeave = () => {
      el.style.transform = "perspective(1200px) rotateY(0) rotateX(0) translate3d(0,0,0)";
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [strength]);
  return (
    <div
      ref={ref}
      className={cn("parallax-layer", className)}
      style={{ transition: "transform 0.3s ease-out" }}
    >
      {children}
    </div>
  );
}

/** Horizontal marquee-style word strip driven by scroll. */
export function ScrollMarquee({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anim = gsap.to(el, {
      xPercent: -50,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1 },
    });
    return () => {
      anim.scrollTrigger?.kill();
      anim.kill();
    };
  }, []);
  return (
    <div
      className={cn(
        "overflow-hidden whitespace-nowrap py-6 border-y border-border bg-white",
        className,
      )}
    >
      <div
        ref={ref}
        className="inline-flex gap-12 font-display text-5xl md:text-7xl text-foreground/80 will-change-transform"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="inline-flex items-center gap-12">
            {text}
            <span className="text-primary">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
