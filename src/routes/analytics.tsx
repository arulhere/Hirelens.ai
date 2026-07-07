import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  useFirestoreActivity,
  useFirestoreCandidates,
  useFirestoreJobs,
} from "@/lib/firestore-data";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [{ title: "Analytics - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const candidates = useFirestoreCandidates();
  const jobs = useFirestoreJobs();
  const activity = useFirestoreActivity();
  const skillCounts = new Map<string, number>();
  candidates.data.forEach((candidate) => {
    candidate.skills.forEach((skill) => skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1));
  });
  const topSkills = Array.from(skillCounts.entries())
    .map(([skill, value]) => ({ skill, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  const statusCounts = ["reviewing", "shortlisted", "rejected", "hired"].map((status) => ({
    status,
    value: candidates.data.filter((candidate) => candidate.status === status).length,
  }));
  const enoughData = candidates.data.length >= 2 || activity.data.length >= 5;

  return (
    <AppShell
      breadcrumb={["Workspace", "Analytics"]}
      title="Hiring Analytics"
      subtitle="Calculated from real stored records."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Jobs" value={jobs.data.length} />
        <Metric label="Candidates" value={candidates.data.length} />
        <Metric label="Activity events" value={activity.data.length} />
      </div>

      {!enoughData ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-white p-12 text-center text-sm text-muted-foreground">
          More activity is needed to generate insights.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Chart title="Top skills across confirmed candidates">
            {topSkills.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={topSkills} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="skill" tick={{ fontSize: 12 }} width={90} />
                  <Tooltip />
                  <Bar dataKey="value" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Chart>
          <Chart title="Candidate status distribution">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={statusCounts}>
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Chart>
        </div>
      )}
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Chart({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <div className="mb-2 text-sm font-medium">{title}</div>
      {children}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="grid h-60 place-items-center text-sm text-muted-foreground">
      No chart data yet.
    </div>
  );
}
