import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { Check, ArrowRight } from "lucide-react";
import { pricing } from "@/data/misc";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — HireLens AI" },
      { name: "description", content: "Simple plans that grow with your hiring team." },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28">
        <div className="container-page max-w-3xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">Pricing</span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            Priced for teams, not seats.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Start free. Upgrade when it earns your trust.
          </p>
        </div>
        <div className="container-page mt-12 grid md:grid-cols-3 gap-4">
          {pricing.map((p) => (
            <div
              key={p.id}
              className={cn(
                "rounded-2xl border p-8 bg-white",
                p.highlighted ? "border-primary ring-brand" : "border-border",
              )}
            >
              <div className="text-sm font-medium">{p.name}</div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-5xl font-semibold tracking-tight">{p.price}</span>
                <span className="text-muted-foreground">{p.cadence}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
              <ul className="mt-6 space-y-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/signup"
                className={cn(
                  "mt-8 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium transition-colors",
                  p.highlighted
                    ? "bg-foreground text-background"
                    : "border border-input hover:bg-accent",
                )}
              >
                {p.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
        <div className="container-page mt-16 rounded-2xl border border-border p-8 bg-white grid md:grid-cols-[1fr_auto] items-center gap-4">
          <div>
            <div className="text-lg font-semibold">Need something custom?</div>
            <div className="text-sm text-muted-foreground">
              SSO, audit logs, custom AI models and dedicated success — we'll tailor it.
            </div>
          </div>
          <Link
            to="/demo"
            className="rounded-full border border-input px-5 py-3 text-sm font-medium hover:bg-accent"
          >
            Talk to sales
          </Link>
        </div>
      </section>
    </MarketingLayout>
  );
}
