import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Briefcase, Users, Star, Clock, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useAuthProfile,
  useFirestoreActivity,
  useFirestoreCandidates,
  useFirestoreJobs,
  useFirestoreTeam,
} from "@/lib/firestore-data";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: Dashboard,
});

function hour() {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

function Dashboard() {
  const { profile } = useAuthProfile();
  const jobs = useFirestoreJobs();
  const candidates = useFirestoreCandidates();
  const activity = useFirestoreActivity();
  const team = useFirestoreTeam();
  const loading = jobs.loading || candidates.loading || activity.loading || team.loading;
  const error = jobs.error || candidates.error || activity.error || team.error;
  const confirmedCandidates = candidates.data.filter(
    (candidate) => candidate.extractionStatus === "confirmed",
  );
  const needsReview = candidates.data.filter(
    (candidate) => candidate.needsManualReview || candidate.extractionStatus === "needs_review",
  );
  const activeJobs = jobs.data.filter((job) => job.status === "Open").slice(0, 4);
  const recentCandidates = [...candidates.data].slice(0, 5);
  const recentActivity = activity.data.slice(0, 6);
  const enoughChartData = activity.data.length >= 5;

  return (
    <AppShell
      breadcrumb={["Workspace", "Overview"]}
      title={`Good ${hour()}, ${profile?.fullName?.split(" ")[0] || "there"}.`}
      subtitle="Your workspace reflects real jobs, uploads, and analysis results."
    >
      {loading ? (
        <div className="grid min-h-64 place-items-center rounded-2xl border border-border bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/20 bg-white p-8 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard icon={Briefcase} label="Jobs created" value={jobs.data.length} to="/jobs" />
            <MetricCard
              icon={Users}
              label="Resumes uploaded"
              value={candidates.data.length}
              to="/candidates"
            />
            <MetricCard
              icon={Star}
              label="Candidates analyzed"
              value={confirmedCandidates.length}
              to="/candidates"
            />
            <MetricCard
              icon={AlertCircle}
              label="Needs review"
              value={needsReview.length}
              to="/candidates"
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-border bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Open jobs</div>
                  <div className="text-xs text-muted-foreground">Created from your workspace</div>
                </div>
                <Link to="/jobs" className="text-xs text-primary hover:underline">
                  View all
                </Link>
              </div>
              {activeJobs.length === 0 ? (
                <EmptyState
                  title="Create your first job description"
                  action="/jobs/new"
                  actionLabel="Create job"
                />
              ) : (
                <div className="divide-y divide-border">
                  {activeJobs.map((job) => (
                    <Link
                      key={job.id}
                      to="/jobs/$id"
                      params={{ id: job.id }}
                      className="flex items-center justify-between py-3"
                    >
                      <div>
                        <div className="text-sm font-medium">{job.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {job.department} · {job.location}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {job.applicants} applicants
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-white p-5">
              <div className="text-sm font-medium">Team members</div>
              <div className="mt-3 text-3xl font-semibold tabular-nums">{team.data.length}</div>
              {team.data.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">No team members invited yet.</p>
              )}
              <Button asChild variant="outline" className="mt-5 w-full">
                <Link to="/team">Manage team</Link>
              </Button>
            </section>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-border bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Recent uploads</div>
                  <div className="text-xs text-muted-foreground">Real resume records only</div>
                </div>
                <Link to="/candidates/upload" className="text-xs text-primary hover:underline">
                  Upload resumes
                </Link>
              </div>
              {recentCandidates.length === 0 ? (
                <EmptyState
                  title="No resumes uploaded yet"
                  action="/candidates/upload"
                  actionLabel="Upload resume"
                />
              ) : (
                <div className="space-y-2">
                  {recentCandidates.map((candidate) => (
                    <Link
                      key={candidate.id}
                      to="/candidates/$id"
                      params={{ id: candidate.id }}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent/50"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {candidate.avatarInitials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{candidate.name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {candidate.resumeFileName}
                        </div>
                      </div>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        {candidate.extractionStatus ?? "uploaded"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-white p-5">
              <div className="text-sm font-medium">Insights</div>
              <div className="mt-4 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
                {enoughChartData
                  ? "Recent activity is available for analytics."
                  : "More activity is needed to generate insights."}
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-2xl border border-border bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm font-medium">Recent activity</div>
              <Link to="/activity" className="text-xs text-primary hover:underline">
                View all
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No recent activity yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentActivity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 py-3">
                    <Clock className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="text-sm">{item.description}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(item.date).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  to,
}: {
  icon: typeof Briefcase;
  label: string;
  value: number;
  to: "/jobs" | "/candidates";
}) {
  return (
    <Link
      to={to}
      className="block rounded-2xl border border-border bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

function EmptyState({
  title,
  action,
  actionLabel,
}: {
  title: string;
  action: "/jobs/new" | "/candidates/upload";
  actionLabel: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border p-8 text-center">
      <div className="text-sm text-muted-foreground">{title}</div>
      <Button asChild className="mt-4">
        <Link to={action}>{actionLabel}</Link>
      </Button>
    </div>
  );
}
