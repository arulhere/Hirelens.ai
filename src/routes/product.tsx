import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { ArrowRight, Zap, Brain, Users, FileText, BarChart3, Layers } from "lucide-react";

export const Route = createFileRoute("/product")({
  head: () => ({
    meta: [
      { title: "Product — HireLens AI" },
      {
        name: "description",
        content: "Every capability inside HireLens AI, from parsing to shortlist.",
      },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const capabilities = [
    {
      icon: FileText,
      title: "Resume parsing",
      desc: "Structured, accurate extraction from PDF and DOCX.",
    },
    {
      icon: Zap,
      title: "Match scoring",
      desc: "Role-aware scoring across skills, experience, education.",
    },
    {
      icon: Layers,
      title: "Ranking & filters",
      desc: "Sort, filter and slice your candidate pool in seconds.",
    },
    { icon: Brain, title: "Skill gaps", desc: "See what's missing before you interview." },
    {
      icon: BarChart3,
      title: "Hiring analytics",
      desc: "Funnel, sources, and shortlist conversion — clearly.",
    },
    {
      icon: Users,
      title: "Collaboration",
      desc: "Shortlists, notes and comments your whole team shares.",
    },
  ];
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28 grid-hero-bg">
        <div className="container-page max-w-3xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">Product</span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            One platform for every stage of screening.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Everything you need to go from resume to ranked shortlist without leaving HireLens.
          </p>
          <Link
            to="/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-foreground text-background px-5 py-3 text-sm font-medium"
          >
            Start Screening Free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      <section className="py-16 border-t border-border bg-white">
        <div className="container-page grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {capabilities.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border p-6 bg-white">
              <span className="grid place-items-center h-10 w-10 rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
