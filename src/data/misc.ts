import type { PricingPlan, Resource, Testimonial } from "@/lib/types";

export const pricing: PricingPlan[] = [
  {
    id: "p1",
    name: "Starter",
    price: "₹0",
    cadence: "/month",
    description: "For individuals exploring HireLens AI.",
    features: [
      "1 active job",
      "10 resume analyses / month",
      "Basic match scoring",
      "Email support",
    ],
    cta: "Start Free",
  },
  {
    id: "p2",
    name: "Pro",
    price: "₹1,499",
    cadence: "/month",
    description: "For growing recruiting teams.",
    features: [
      "10 active jobs",
      "500 resume analyses / month",
      "AI hiring insights",
      "Team collaboration",
      "Priority support",
    ],
    cta: "Start 14-day trial",
    highlighted: true,
  },
  {
    id: "p3",
    name: "Business",
    price: "Custom",
    cadence: "",
    description: "For scale-ups and enterprise HR teams.",
    features: [
      "Unlimited jobs",
      "Unlimited analyses",
      "SSO & audit logs",
      "Custom AI models",
      "Dedicated success manager",
    ],
    cta: "Contact Sales",
  },
];

export const resources: Resource[] = [
  {
    id: "r1",
    title: "The 2026 State of AI Recruiting",
    category: "Report",
    readTime: "12 min",
    excerpt: "How top talent teams are using AI to compress their screening funnel.",
    date: "Jun 2026",
  },
  {
    id: "r2",
    title: "Writing job descriptions AI can actually score well",
    category: "Guide",
    readTime: "6 min",
    excerpt: "Structure, signal words and the anatomy of a scorable JD.",
    date: "May 2026",
  },
  {
    id: "r3",
    title: "Beyond keywords: reading a candidate holistically",
    category: "Playbook",
    readTime: "8 min",
    excerpt: "Why match score is a starting point, not a decision.",
    date: "May 2026",
  },
  {
    id: "r4",
    title: "Onboarding your first HireLens workspace",
    category: "Product",
    readTime: "4 min",
    excerpt: "A guided tour of your first 30 minutes inside HireLens AI.",
    date: "Apr 2026",
  },
  {
    id: "r5",
    title: "AI-assisted candidate interviews that don't feel robotic",
    category: "Guide",
    readTime: "7 min",
    excerpt: "Prompts and structures for warmer, sharper interviews.",
    date: "Apr 2026",
  },
  {
    id: "r6",
    title: "Designing an evidence-based resume review workflow",
    category: "Product",
    readTime: "5 min",
    excerpt: "A practical walkthrough of confirmations, match analysis, and review states.",
    date: "Mar 2026",
  },
];

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    quote:
      "Use real uploaded resumes, confirmed details, and stored job descriptions as the source of truth.",
    name: "Evidence first",
    role: "Product principle",
    company: "HireLens AI",
    initials: "EF",
  },
  {
    id: "t2",
    quote: "Require recruiter review before candidate details become final hiring records.",
    name: "Human review",
    role: "Product principle",
    company: "HireLens AI",
    initials: "HR",
  },
  {
    id: "t3",
    quote:
      "Keep AI analysis clear, retryable, and grounded in the data already present in the workspace.",
    name: "Grounded AI",
    role: "Product principle",
    company: "HireLens AI",
    initials: "AI",
  },
];
