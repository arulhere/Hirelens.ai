import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const positions = {
  hero: "right-[-11rem] top-0 h-[42rem] w-[42rem] opacity-[0.13] md:right-[-7rem] lg:h-[52rem] lg:w-[52rem]",
  auth: "right-[-8rem] top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 opacity-[0.085] blur-[1px]",
  dashboard: "right-6 top-20 h-80 w-80 opacity-[0.055] blur-[0.5px]",
  section: "bottom-[-9rem] left-[-8rem] h-[30rem] w-[30rem] opacity-[0.08] blur-[1px]",
  footer: "right-0 bottom-[-6rem] h-72 w-72 opacity-[0.065] blur-[1px]",
} as const;

export function FlowerBackground({
  variant = "section",
  className,
  parallax = true,
}: {
  variant?: keyof typeof positions;
  className?: string;
  parallax?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!parallax) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      el.style.transform = `translate3d(0, ${window.scrollY * 0.028}px, 0) rotate(${window.scrollY * 0.004}deg)`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [parallax]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-0 hidden select-none will-change-transform md:block",
        positions[variant],
        className,
      )}
    >
      <img
        src="/branding/hirelens-flower.png"
        alt=""
        className="h-full w-full object-contain animate-flower-breathe"
        decoding="async"
        draggable={false}
      />
      <img
        src="/branding/hirelens-flower.png"
        alt=""
        className="absolute -bottom-16 -left-16 h-1/2 w-1/2 rotate-[-18deg] object-contain opacity-45 blur-[2px] animate-flower-drift"
        decoding="async"
        draggable={false}
      />
    </div>
  );
}
