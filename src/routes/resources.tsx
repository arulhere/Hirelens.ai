import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { resources } from "@/data/misc";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Resources — HireLens AI" },
      { name: "description", content: "Guides, reports and playbooks for AI-native recruiting." },
    ],
  }),
  component: ResourcesPage,
});

function ResourcesPage() {
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28">
        <div className="container-page max-w-3xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">
            Resources
          </span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            Learn how great teams hire with AI.
          </h1>
        </div>
        <div className="container-page mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map((r, i) => (
            <a
              key={r.id}
              href="#"
              className="group rounded-2xl border border-border bg-white p-6 block hover:-translate-y-0.5 hover:shadow-md transition-all animate-fade-up"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="text-xs text-primary font-medium">{r.category}</div>
              <div className="mt-2 text-lg font-semibold leading-snug">{r.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{r.excerpt}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {r.date} · {r.readTime} read
                </span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </a>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
