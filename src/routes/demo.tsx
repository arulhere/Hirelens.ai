import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { Play, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Demo — HireLens AI" },
      { name: "description", content: "Watch a two-minute walkthrough of HireLens AI." },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28">
        <div className="container-page max-w-4xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">
            Product demo
          </span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            See HireLens in two minutes.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl">
            A quick walkthrough of upload, analysis, ranking and shortlist.
          </p>

          <div className="mt-10 relative aspect-video rounded-2xl overflow-hidden ink-gradient text-white grid place-items-center">
            <div className="absolute inset-0 dot-grid opacity-25" />
            <button
              className="relative grid place-items-center h-16 w-16 rounded-full bg-white/95 text-foreground hover:scale-105 transition-transform"
              aria-label="Play demo"
            >
              <Play className="h-6 w-6 ml-0.5" />
            </button>
            <div className="absolute bottom-4 left-4 text-sm text-white/70">
              HireLens AI · 2 min walkthrough
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/signup"
              className="rounded-full bg-foreground text-background px-5 py-3 text-sm font-medium inline-flex items-center gap-2"
            >
              Start Screening Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/product"
              className="rounded-full border border-input px-5 py-3 text-sm font-medium hover:bg-accent"
            >
              Explore product
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
