import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { ShieldCheck, Lock, Server, FileKey, Users, Globe } from "lucide-react";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security — HireLens AI" },
      { name: "description", content: "How HireLens AI protects your candidate data." },
    ],
  }),
  component: SecurityPage,
});

function SecurityPage() {
  const items = [
    {
      icon: ShieldCheck,
      title: "SOC 2 Type II",
      desc: "Audited controls across security, availability and confidentiality.",
    },
    {
      icon: Lock,
      title: "Encrypted end-to-end",
      desc: "TLS in transit, AES-256 at rest — always.",
    },
    {
      icon: FileKey,
      title: "SSO & SAML",
      desc: "Enterprise-grade identity with Okta, Google, Microsoft.",
    },
    {
      icon: Server,
      title: "Data residency",
      desc: "Choose EU, US, or India regions on Business plan.",
    },
    { icon: Users, title: "Role-based access", desc: "Admin, Recruiter, Hiring Manager, Viewer." },
    {
      icon: Globe,
      title: "GDPR & DPDP",
      desc: "Compliant workflows, DPA and right-to-erasure built in.",
    },
  ];
  return (
    <MarketingLayout>
      <section className="py-20 md:py-28">
        <div className="container-page max-w-3xl">
          <span className="text-xs uppercase tracking-wider text-primary font-medium">
            Security
          </span>
          <h1 className="mt-3 text-4xl md:text-6xl font-medium tracking-[-0.03em] text-balance">
            Candidate data deserves better.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Security is a first-class product surface at HireLens. Here's how we protect your hiring
            data.
          </p>
        </div>
        <div className="container-page mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border bg-white p-6">
              <span className="grid place-items-center h-10 w-10 rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="mt-4 text-lg font-semibold">{title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
