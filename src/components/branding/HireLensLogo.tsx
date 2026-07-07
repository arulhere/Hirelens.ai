import { cn } from "@/lib/utils";

const LOGO_SRC = "/branding/hirelens-logo.png";
const FLOWER_SRC = "/branding/hirelens-flower.png";

const logoSizes = {
  navbar: "h-14 w-[280px] md:h-16 md:w-[340px]",
  sidebar: "h-12 w-[260px]",
  auth: "h-20 w-[380px] md:h-24 md:w-[470px]",
  hero: "h-44 w-[520px] md:h-60 md:w-[760px] lg:h-72 lg:w-[920px]",
  footer: "h-12 w-[260px] opacity-80",
  email: "h-16 w-[320px]",
} as const;

const markSizes = {
  sm: "h-6 w-6",
  md: "h-8 w-8",
  lg: "h-11 w-11",
  hero: "h-16 w-16 md:h-20 md:w-20",
} as const;

export function HireLensLogo({
  variant = "navbar",
  className,
}: {
  variant?: keyof typeof logoSizes;
  className?: string;
}) {
  return (
    <img
      src={LOGO_SRC}
      alt="HireLens AI"
      className={cn("block object-contain", logoSizes[variant], className)}
      decoding="async"
      draggable={false}
    />
  );
}

export function HireLensMark({
  size = "md",
  className,
  decorative = false,
}: {
  size?: keyof typeof markSizes;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <img
      src={FLOWER_SRC}
      alt={decorative ? "" : "HireLens AI"}
      aria-hidden={decorative || undefined}
      className={cn("block object-contain", markSizes[size], className)}
      decoding="async"
      draggable={false}
    />
  );
}
