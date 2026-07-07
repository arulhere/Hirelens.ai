import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollProgress } from "@/components/motion/ScrollFX";
import { FlowerBackground } from "@/components/branding/FlowerBackground";
import { HireLensLogo } from "@/components/branding/HireLensLogo";

const NAV = [
  { to: "/product", label: "Product" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/pricing", label: "Pricing" },
  { to: "/security", label: "Security" },
  { to: "/resources", label: "Resources" },
] as const;

export function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-white/85 backdrop-blur-xl border-b border-border shadow-[0_1px_0_rgba(0,0,0,0.02),0_10px_30px_-20px_rgba(0,0,0,0.15)]"
          : "bg-transparent",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/">
          <HireLensLogo variant="navbar" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md"
              activeProps={{ className: "text-foreground font-medium" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link
            to="/login"
            className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Login
          </Link>
          <Link
            to="/signup"
            className="group inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-all hover:bg-foreground/90 hover:gap-2.5"
          >
            Start Free
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>

        <button
          type="button"
          aria-label="Open menu"
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-[60] bg-background animate-fade-in">
          <div className="flex h-16 items-center justify-between container-page">
            <Link to="/" onClick={() => setOpen(false)}>
              <HireLensLogo variant="navbar" />
            </Link>
            <button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="container-page flex flex-col gap-1 pt-4">
            {NAV.map((item, i) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="text-2xl font-medium py-3 border-b border-border animate-fade-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="rounded-md border border-input py-3 text-center"
              >
                Login
              </Link>
              <Link
                to="/signup"
                onClick={() => setOpen(false)}
                className="rounded-md bg-foreground py-3 text-center text-background"
              >
                Start Free
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-white">
      <FlowerBackground variant="footer" />
      <div className="container-page relative py-14 grid gap-10 md:grid-cols-4">
        <div>
          <HireLensLogo variant="footer" />
          <p className="mt-3 text-sm text-muted-foreground max-w-xs">
            Turn unstructured resumes into clear hiring decisions.
          </p>
        </div>
        {[
          {
            title: "Product",
            links: [
              ["Product", "/product"],
              ["How It Works", "/how-it-works"],
              ["Pricing", "/pricing"],
              ["Security", "/security"],
            ],
          },
          {
            title: "Company",
            links: [
              ["Resources", "/resources"],
              ["Demo", "/demo"],
              ["Login", "/login"],
              ["Sign up", "/signup"],
            ],
          },
          {
            title: "Legal",
            links: [
              ["Privacy", "/security"],
              ["Terms", "/security"],
              ["Data processing", "/security"],
            ],
          },
        ].map((col) => (
          <div key={col.title}>
            <div className="text-sm font-medium text-foreground">{col.title}</div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {col.links.map(([label, to]) => (
                <li key={label}>
                  <a href={to} className="hover:text-foreground transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container-page py-5 text-xs text-muted-foreground flex flex-wrap justify-between gap-2">
          <span>© 2026 HireLens AI. All rights reserved.</span>
          <span>Made for recruiters who care about quality.</span>
        </div>
      </div>
    </footer>
  );
}

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <ScrollProgress />
      <MarketingNav />
      <main className="flex-1 pt-16">{children}</main>
      <MarketingFooter />
    </div>
  );
}
