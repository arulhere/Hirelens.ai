import { HireLensLogo, HireLensMark } from "@/components/branding/HireLensLogo";

export function LogoMark({ className }: { className?: string }) {
  return <HireLensMark size="md" className={className} />;
}

export function Logo({
  className,
  size = "md",
}: {
  className?: string;
  markClassName?: string;
  size?: "sm" | "md" | "lg";
}) {
  const variant = size === "lg" ? "auth" : size === "sm" ? "sidebar" : "navbar";
  return <HireLensLogo variant={variant} className={className} />;
}
