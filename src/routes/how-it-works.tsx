import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — HireLens AI" },
      { name: "description", content: "The three-step HireLens flow from resume to hire." },
    ],
  }),
  component: HowPage,
});

function HowPage() {
  const steps = [
    {
      n: "01",
      title: "Upload resumes",
      desc: "Drag in PDF/DOCX or connect Drive. Batch upload up to hundreds at a time.",
    },
    {
      n: "02",
      title: "Add a job description",
      desc: "Paste your JD or pick a saved role. Required and preferred skills are auto-detected.",
    },
    {
      n: "03",
      title: "Analyze candidates",
      desc: "Our models extract, score and rank each resume against the JD in seconds.",
    },
    {
      n: "04",
      title: "Shortlist & interview",
      desc: "Move top candidates to your shortlist and generate tailored interview questions.",
    },
  ];
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28">
        <div className="container-page max-w-3xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">
            How It Works
          </span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            From resume pile to hiring decision.
          </h1>
        </div>
        <div className="container-page mt-14 space-y-4">
          {steps.map((s, i) => (
            <div
              key={s.n}
              className="rounded-2xl border border-border bg-white p-8 md:p-10 flex flex-col md:flex-row md:items-center gap-6 animate-fade-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="text-primary text-sm font-semibold tabular-nums w-10">{s.n}</div>
              <div className="flex-1">
                <div className="text-2xl font-semibold">{s.title}</div>
                <p className="mt-2 text-muted-foreground max-w-2xl">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="container-page mt-14">
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 rounded-full bg-foreground text-background px-5 py-3 text-sm font-medium"
          >
            Try the flow yourself <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </MarketingLayout>
  );
}
