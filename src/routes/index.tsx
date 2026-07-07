import { createFileRoute, Link } from "@tanstack/react-router";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  useMotionTemplate,
  useReducedMotion,
} from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Users,
  Target,
  ArrowRight,
  Quote,
  ScanSearch,
  CheckCircle2,
} from "lucide-react";
import type { MotionValue } from "framer-motion";

const logoAsset = { url: "/branding/hirelens-logo.png" };
const flowerAsset = { url: "/branding/hirelens-flower.png" };

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="bg-noise relative min-h-screen overflow-hidden bg-background text-foreground">
      <FlowerField />
      <Nav />
      <Hero />
      <TickerBar />
      <HowItWorks />
      <BigStatement />
      <PinnedManifesto />
      <VoicesSection />
      <CtaBlock />
      <Footer />
    </div>
  );
}

/* --------------------------- FLOWER FIELD --------------------------- */

function FlowerField() {
  const flowers = useMemo(
    () => [
      { top: "6%", left: "8%", size: 140, opacity: 0.1, dur: 14, delay: 0 },
      { top: "18%", left: "82%", size: 90, opacity: 0.08, dur: 11, delay: 1.5 },
      { top: "34%", left: "42%", size: 60, opacity: 0.06, dur: 9, delay: 0.8 },
      { top: "48%", left: "6%", size: 110, opacity: 0.09, dur: 13, delay: 2.4 },
      { top: "60%", left: "70%", size: 160, opacity: 0.08, dur: 15, delay: 0.4 },
      { top: "72%", left: "22%", size: 80, opacity: 0.07, dur: 10, delay: 1.2 },
      { top: "84%", left: "58%", size: 120, opacity: 0.09, dur: 12, delay: 2 },
      { top: "92%", left: "12%", size: 70, opacity: 0.06, dur: 9, delay: 0.6 },
      { top: "26%", left: "60%", size: 50, opacity: 0.05, dur: 8, delay: 1.9 },
      { top: "54%", left: "88%", size: 65, opacity: 0.06, dur: 10, delay: 0.2 },
    ],
    [],
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{ height: "100%" }}
    >
      {flowers.map((f, i) => (
        <motion.img
          key={i}
          src={flowerAsset.url}
          alt=""
          style={{
            position: "absolute",
            top: f.top,
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            filter: "blur(0.5px)",
          }}
          animate={{
            y: [0, -18, 0, 12, 0],
            x: [0, 8, -6, 4, 0],
            rotate: [0, 12, -8, 6, 0],
          }}
          transition={{
            duration: f.dur,
            delay: f.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

/* --------------------------- NAV --------------------------- */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? "backdrop-blur-xl" : ""
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1400px] items-center justify-between px-5 py-2.5 transition-all duration-500 ${
          scrolled ? "mt-2 rounded-full border border-border bg-background/70" : ""
        }`}
      >
        <Link to="/" className="flex items-center">
          <BrandLogo className="h-16" />
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          <a href="#work" className="text-xs text-muted-foreground hover:text-foreground">
            How it works
          </a>
          <a href="#thesis" className="text-xs text-muted-foreground hover:text-foreground">
            Thesis
          </a>
          <a href="#manifesto" className="text-xs text-muted-foreground hover:text-foreground">
            Manifesto
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden rounded-full px-3 py-1.5 text-xs text-muted-foreground transition hover:text-foreground md:inline-flex"
          >
            Log in
          </Link>
          <Link to="/signup" className="btn-primary !py-1.5 !text-xs">
            Sign up <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function BrandLogo({ className = "h-8" }: { className?: string }) {
  return (
    <img
      src={logoAsset.url}
      alt="HireLens.ai"
      className={`${className} w-auto object-contain`}
      draggable={false}
    />
  );
}

/* --------------------------- SplitLine reveal --------------------------- */

function SplitLine({
  children,
  delay = 0,
  inView = false,
  duration = 1,
}: {
  children: ReactNode;
  delay?: number;
  inView?: boolean;
  duration?: number;
}) {
  const wrapperProps = inView
    ? {
        initial: "hidden" as const,
        whileInView: "visible" as const,
        viewport: { once: true, amount: 0 as const },
      }
    : {
        initial: "hidden" as const,
        animate: "visible" as const,
      };

  return (
    <motion.span
      {...wrapperProps}
      className="block overflow-hidden"
      style={{ paddingBottom: "0.25em", marginBottom: "-0.25em" }}
    >
      <motion.span
        variants={{
          hidden: { y: "110%" },
          visible: { y: "0%" },
        }}
        transition={{ delay: 0.05 + delay, duration, ease: [0.19, 1, 0.22, 1] }}
        className="inline-block will-change-transform"
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

function RevealHeading({
  tag,
  lines,
  align = "left",
  dark = false,
  size = "lg",
}: {
  tag: string;
  lines: ReactNode[];
  align?: "left" | "center";
  dark?: boolean;
  size?: "md" | "lg" | "xl";
}) {
  const sizes = {
    md: "text-3xl md:text-5xl",
    lg: "text-4xl md:text-7xl",
    xl: "text-5xl md:text-8xl",
  };
  return (
    <div className={align === "center" ? "text-center" : ""}>
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="font-mono-tag text-cobalt"
      >
        {tag}
      </motion.div>
      <h2 className={`text-display mt-4 ${sizes[size]} ${dark ? "text-paper" : "text-foreground"}`}>
        {lines.map((l, i) => (
          <SplitLine key={i} inView delay={i * 0.08}>
            {l}
          </SplitLine>
        ))}
      </h2>
    </div>
  );
}

/* --------------------------- HERO --------------------------- */

function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "-14%"]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [4, -4]), { stiffness: 100, damping: 15 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-4, 4]), { stiffness: 100, damping: 15 });

  const onMove = (e: React.MouseEvent) => {
    if (reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
    my.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  return (
    <section
      ref={ref}
      onMouseMove={onMove}
      className="perspective-1000 relative flex min-h-[105vh] items-center overflow-hidden pt-32"
    >
      <div className="bg-grid absolute inset-0 mask-fade-y" />

      <motion.div style={{ y }} className="relative z-10 mx-auto max-w-[1400px] px-6">
        <motion.h1
          style={{ rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
          className="text-display text-[clamp(3rem,11vw,11rem)]"
        >
          <SplitLine>Hiring,</SplitLine>
          <SplitLine delay={0.1}>
            in <span className="font-serif-italic text-cobalt">high</span>
          </SplitLine>
          <SplitLine delay={0.2}>resolution.</SplitLine>
        </motion.h1>

        <div className="mt-10 grid gap-8 md:grid-cols-[1.2fr_auto] md:items-end">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7 }}
            className="max-w-xl text-lg text-muted-foreground"
          >
            A monochrome hiring workspace built for signal. Parse résumés, score candidates, and
            move your team from a stack of PDFs to a shortlist of humans — in one clear frame.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.7 }}
            className="flex flex-wrap items-center gap-3"
          >
            <Link to="/signup" className="btn-primary">
              Start hiring <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/demo" className="btn-ghost">
              See it work
            </Link>
          </motion.div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="font-mono-tag flex flex-col items-center gap-2 text-muted-foreground">
          scroll
          <motion.div
            animate={{ scaleY: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="h-10 w-px origin-top bg-foreground/50"
          />
        </div>
      </motion.div>
    </section>
  );
}

/* --------------------------- TICKER --------------------------- */

function TickerBar() {
  const items = [
    "Résumé parsing",
    "Candidate scoring",
    "AI workspace",
    "Job matching",
    "Team collaboration",
    "Candidate comparison",
    "Pipeline analytics",
    "Talent insights",
  ];
  return (
    <section className="relative z-10 border-y border-border bg-ink py-6 text-paper">
      <div className="mask-fade-x overflow-hidden">
        <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
          {[...items, ...items, ...items].map((t, i) => (
            <div key={i} className="font-display flex items-center gap-4 text-xl">
              <span>{t}</span>
              <span className="font-serif-italic text-cobalt">✦</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------- HOW IT WORKS — scroll-animated vertical line --------------------------- */

function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 70%", "end 30%"],
  });
  const lineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  const steps = [
    {
      k: "01",
      title: "Parse",
      icon: ScanSearch,
      body: "Drop a PDF, DOCX or a whole folder. Every résumé becomes a structured profile — skills, roles, tenure, gaps, evidence — in seconds.",
    },
    {
      k: "02",
      title: "Score",
      icon: Target,
      body: "Job-aware AI ranks candidates on fit, potential, and clarity of evidence. Transparent scores you can defend in any hiring committee.",
    },
    {
      k: "03",
      title: "Decide",
      icon: Users,
      body: "Comment, compare, and hand off with confidence. Every decision leaves a trail — so your next hire is faster than your last.",
    },
    {
      k: "04",
      title: "Ship",
      icon: CheckCircle2,
      body: "From requisition to signed offer without a single spreadsheet. Your team moves in one frame, at one pace, on one page.",
    },
  ];

  return (
    <section id="work" ref={ref} className="relative z-10 py-32">
      <div className="mx-auto max-w-[1200px] px-6">
        <RevealHeading tag="HOW IT WORKS" lines={["Four moves.", "One shortlist."]} />

        <div className="relative mt-24">
          {/* Guide line — track */}
          <div className="absolute left-6 top-0 h-full w-px bg-border md:left-1/2 md:-translate-x-1/2" />
          {/* Guide line — progress */}
          <motion.div
            style={{ height: lineHeight }}
            className="absolute left-6 top-0 w-px origin-top bg-cobalt md:left-1/2 md:-translate-x-1/2"
          />

          <ol className="space-y-24 md:space-y-32">
            {steps.map((s, i) => (
              <TimelineStep key={s.k} {...s} index={i} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function TimelineStep({
  k,
  title,
  body,
  icon: Icon,
  index,
}: {
  k: string;
  title: string;
  body: string;
  icon: typeof ScanSearch;
  index: number;
}) {
  const isRight = index % 2 === 1;
  return (
    <li className="relative grid grid-cols-[3rem_1fr] items-start gap-6 md:grid-cols-2 md:gap-16">
      {/* Node dot on the line */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
        className="absolute left-6 top-4 z-10 -translate-x-1/2 md:left-1/2"
      >
        <div className="relative grid h-4 w-4 place-items-center rounded-full bg-background">
          <div className="h-4 w-4 rounded-full border-2 border-cobalt" />
          <div className="absolute h-1.5 w-1.5 rounded-full bg-cobalt" />
        </div>
      </motion.div>

      {/* Content — alternates sides on md+ */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
        className={
          isRight
            ? "col-start-2 md:col-start-2 md:pl-16 md:text-left"
            : "col-start-2 md:col-start-1 md:pr-16 md:text-right"
        }
      >
        <div className="font-mono-tag text-cobalt">STEP · {k}</div>
        <div
          className={`text-display mt-3 flex items-center gap-3 text-4xl md:text-5xl ${
            isRight ? "" : "md:justify-end"
          }`}
        >
          <span className="inline-grid h-10 w-10 place-items-center rounded-full bg-ink text-paper md:hidden">
            <Icon className="h-5 w-5" />
          </span>
          {title}
        </div>
        <p
          className={`mt-4 max-w-md text-base leading-relaxed text-muted-foreground ${
            isRight ? "" : "md:ml-auto"
          }`}
        >
          {body}
        </p>
      </motion.div>
    </li>
  );
}

/* --------------------------- BIG STATEMENT — Thesis (image-inspired 4-col dark) --------------------------- */

function BigStatement() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], ["10%", "90%"]);
  const glow = useMotionTemplate`radial-gradient(700px circle at 15% ${glowY}, oklch(0.52 0.28 265 / 0.55), transparent 60%)`;

  const lines: ReactNode[] = [
    <>Hiring isn't a</>,
    <>
      <span className="font-serif-italic text-cobalt">funnel.</span> It's a
    </>,
    <>reading problem —</>,
    <>
      solved with <span className="font-serif-italic text-cobalt">focus.</span>
    </>,
  ];

  const bullets = [
    {
      k: "01",
      title: "Parse",
      body: "Every résumé becomes a structured profile in seconds — skills, roles, tenure, gaps, evidence. No manual data entry, no lost context.",
    },
    {
      k: "02",
      title: "Score",
      body: "Job-aware ranking against the role you actually posted. Transparent, defensible, and grounded in what a candidate has done.",
    },
    {
      k: "03",
      title: "Decide",
      body: "Comment, compare, hand off. Every decision leaves a trail — so the next hire is faster than the last, and every stakeholder sees the same truth.",
    },
    {
      k: "04",
      title: "Ship",
      body: "From requisition to signed offer without a single spreadsheet. Your team moves in one frame, at one pace, on one page.",
    },
  ];

  return (
    <section
      id="thesis"
      ref={ref}
      className="relative z-10 overflow-hidden bg-ink py-32 text-paper md:py-40"
    >
      <motion.div style={{ background: glow }} className="pointer-events-none absolute inset-0" />
      <div className="bg-grid absolute inset-0 opacity-10" />

      <div className="relative mx-auto max-w-[1400px] px-6">
        <div className="grid gap-10 md:grid-cols-[auto_1fr] md:items-start">
          <div className="font-mono-tag flex items-center gap-3 text-paper/60">
            <span className="h-px w-10 bg-paper/40" />
            THE THESIS / 02
          </div>
          <h2 className="text-display text-[clamp(2.5rem,7.5vw,7.5rem)] leading-[1.02]">
            {lines.map((line, i) => (
              <SplitLine key={i} inView delay={i * 0.1} duration={1}>
                {line}
              </SplitLine>
            ))}
          </h2>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9 }}
          className="mt-16 max-w-2xl text-lg leading-relaxed text-paper/75 md:text-xl"
        >
          Most tools throw every applicant into a pipeline and ask you to wade. We think that's the
          wrong physics. The best hires are found by{" "}
          <span className="font-serif-italic text-cobalt">narrowing</span>, not by widening the top.
          Hirelens takes a thousand résumés and hands you the seven that matter — with the reasoning
          attached.
        </motion.p>

        {/* Top hairline over the 4-col grid */}
        <div className="mt-20 h-px w-full bg-paper/20" />

        <div className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-4">
          {bullets.map((s, i) => (
            <motion.div
              key={s.k}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: i * 0.08, duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
            >
              <div className="font-mono text-xs uppercase tracking-widest text-cobalt">{s.k}</div>
              <div className="text-display mt-4 text-3xl md:text-4xl">{s.title}</div>
              <div className="mt-4 text-sm leading-relaxed text-paper/70">{s.body}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------- MANIFESTO — scroll-driven word reveal --------------------------- */

function PinnedManifesto() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "center 55%"],
  });

  const text =
    "We believe hiring is a reading problem. Too much noise. Too little signal. So we built a lens for the next great team — one that trusts your judgement and multiplies it, instead of drowning it in dashboards.";
  const words = text.split(" ");
  const emphasized = new Set(["noise.", "signal.", "lens", "judgement"]);

  return (
    <section id="manifesto" ref={ref} className="relative z-10 bg-background py-32 md:py-40">
      <div className="bg-grid absolute inset-0 opacity-[0.06]" />
      <div className="relative mx-auto w-full max-w-[1200px] px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="font-mono-tag flex items-center gap-3 text-muted-foreground"
        >
          <span className="h-px w-10 bg-foreground/30" />
          MANIFESTO / 03
        </motion.div>

        <p className="text-display mt-10 text-[clamp(1.75rem,4.5vw,4rem)] leading-[1.15] tracking-tight">
          {words.map((w, i) => (
            <ManifestoWord
              key={i}
              word={w}
              index={i}
              total={words.length}
              progress={scrollYProgress}
              emphasized={emphasized.has(w)}
            />
          ))}
        </p>
      </div>
    </section>
  );
}

function ManifestoWord({
  word,
  index,
  total,
  progress,
  emphasized,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  emphasized: boolean;
}) {
  const start = index / total;
  const end = (index + 1) / total;
  const opacity = useTransform(progress, [start, end], [0.12, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={`inline-block ${emphasized ? "font-serif-italic text-cobalt" : ""} mr-[0.28em]`}
    >
      {word}
    </motion.span>
  );
}

/* --------------------------- VOICES --------------------------- */

function VoicesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["12%", "-12%"]);

  const voices = [
    {
      quote:
        "We replaced three tools and a spreadsheet with one lens. Our first shortlist used to take a week — now it's on my desk before lunch.",
      name: "Amaka Okafor",
      role: "Head of Talent, Northwind",
    },
    {
      quote:
        "The scoring finally matches how our staff engineers actually read a résumé. It's the first hiring tool the engineers stopped complaining about.",
      name: "Marcus Chen",
      role: "VP Engineering, Halcyon",
    },
    {
      quote:
        "It's not another ATS. It's a way of thinking about candidates that our whole hiring committee shares.",
      name: "Priya Ramírez",
      role: "Founder, Ember Labs",
    },
  ];

  return (
    <section ref={ref} className="relative z-10 overflow-hidden bg-ink py-40 text-paper">
      <motion.div style={{ y }} className="bg-grid absolute inset-0 opacity-10" />
      <div className="relative mx-auto max-w-[1400px] px-6">
        <RevealHeading
          tag="IN THE WILD"
          lines={[
            "What hiring",
            <>
              teams <span className="font-serif-italic text-cobalt">say.</span>
            </>,
          ]}
          dark
        />

        <div className="mt-20 grid gap-8 md:grid-cols-3">
          {voices.map((v, i) => (
            <motion.figure
              key={i}
              initial={{ opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ delay: i * 0.12, duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
              className="relative flex flex-col justify-between rounded-3xl border border-paper/15 bg-paper/[0.03] p-8 backdrop-blur-sm md:p-10"
            >
              <Quote className="h-6 w-6 text-cobalt" />
              <blockquote className="text-display mt-6 text-2xl leading-snug text-paper md:text-3xl">
                <SplitLine inView delay={i * 0.05 + 0.1}>
                  “{v.quote.split(" ").slice(0, 6).join(" ")}
                </SplitLine>
                <span className="text-paper/85">
                  {" " + v.quote.split(" ").slice(6).join(" ") + "”"}
                </span>
              </blockquote>
              <figcaption className="mt-10 flex items-center justify-between border-t border-paper/15 pt-6">
                <div>
                  <div className="text-sm font-medium text-paper">{v.name}</div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-paper/60">
                    {v.role}
                  </div>
                </div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-cobalt">
                  0{i + 1}
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------- CTA --------------------------- */

function CtaBlock() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["20%", "-20%"]);
  const glowY = useTransform(scrollYProgress, [0, 1], ["30%", "70%"]);
  const glow = useMotionTemplate`radial-gradient(600px circle at 50% ${glowY}, oklch(0.52 0.28 265 / 0.35), transparent 60%)`;
  return (
    <section id="cta" ref={ref} className="relative z-10 overflow-hidden py-40">
      <motion.div style={{ background: glow }} className="pointer-events-none absolute inset-0" />
      <motion.div style={{ y }} className="bg-grid absolute inset-0 opacity-40" />
      <div className="relative mx-auto max-w-[1200px] px-6 text-center">
        <h2 className="text-display mx-auto max-w-4xl text-[clamp(3rem,9vw,8rem)]">
          <SplitLine inView>Bring your next hire</SplitLine>
          <SplitLine inView delay={0.08}>
            into <span className="font-serif-italic text-cobalt">focus.</span>
          </SplitLine>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
          Fifteen minutes to import your pipeline. Zero switching cost. One less spreadsheet in your
          life.
        </p>
        <div className="mx-auto mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link to="/signup" className="btn-primary">
            Sign in to start <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/dashboard" className="btn-ghost">
            See how it works
          </Link>
        </div>
      </div>
    </section>
  );
}

/* --------------------------- FOOTER --------------------------- */

function Footer() {
  return (
    <footer className="relative z-10 border-t border-border bg-background text-foreground">
      <div className="mx-auto max-w-[1400px] px-6 py-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo className="h-8" />
            <p className="mt-3 max-w-xs text-sm text-foreground/70">
              Built for hiring teams who prefer signal over spreadsheets.
            </p>
          </div>
          {[
            { title: "Product", links: ["Features", "Changelog", "Roadmap"] },
            { title: "Company", links: ["About", "Manifesto", "Careers", "Press"] },
            { title: "Resources", links: ["Docs", "Playbooks", "Status", "Contact"] },
          ].map((c) => (
            <div key={c.title}>
              <div className="font-mono-tag text-foreground/60">{c.title}</div>
              <ul className="mt-3 space-y-1.5 text-sm">
                {c.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="text-foreground hover:text-cobalt">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 md:flex-row">
          <div className="font-mono text-xs uppercase tracking-widest text-foreground/70">
            © {new Date().getFullYear()} HireLens.ai · All rights reserved
          </div>
        </div>
      </div>
    </footer>
  );
}
