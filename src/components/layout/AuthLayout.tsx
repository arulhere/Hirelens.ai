import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { FlowerBackground } from "@/components/branding/FlowerBackground";
import { HireLensLogo } from "@/components/branding/HireLensLogo";

export function AuthLayout({
  title,
  subtitle,
  children,
  side,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  side?: ReactNode;
}) {
  return (
    <div className="relative min-h-screen grid overflow-hidden bg-background lg:grid-cols-2">
      <FlowerBackground variant="auth" />
      <div className="relative flex flex-col p-6 md:p-10">
        <Link to="/">
          <HireLensLogo variant="auth" />
        </Link>
        <div className="flex-1 flex items-center">
          <div className="w-full max-w-sm mx-auto">
            <h1 className="text-3xl md:text-4xl font-semibold">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© 2026 HireLens AI</div>
      </div>
      <div className="hidden lg:flex bg-white border-l border-border p-10 items-center relative overflow-hidden">
        <FlowerBackground variant="section" className="opacity-70" />
        <div className="relative max-w-md">{side ?? <DefaultSide />}</div>
      </div>
    </div>
  );
}

function DefaultSide() {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-primary font-medium">
        Why teams pick HireLens
      </div>
      <blockquote className="mt-4 text-2xl md:text-3xl font-semibold leading-tight text-balance">
        Every great hire starts with a clearer signal.
      </blockquote>
      <div className="mt-10 rounded-2xl border border-border bg-white p-5 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)]">
        <div className="text-xs text-muted-foreground uppercase tracking-wider">
          Private workspace
        </div>
        <div className="mt-2 text-sm leading-6 text-muted-foreground">
          Sign in to load your real jobs, uploaded resumes, candidate reviews, team members, and AI
          analysis. New workspaces start empty until you add data.
        </div>
      </div>
    </div>
  );
}
