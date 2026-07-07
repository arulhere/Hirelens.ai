import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Upload, Archive } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  getCurrentUserToken,
  updateJobInFirestore,
  useFirestoreCandidates,
  useFirestoreJobs,
} from "@/lib/firestore-data";
import { analyzeCandidateJobMatch } from "@/lib/matching";

export const Route = createFileRoute("/jobs/$id")({
  head: ({ params }) => ({
    meta: [{ title: `Job ${params.id} - HireLens AI` }, { name: "robots", content: "noindex" }],
  }),
  component: JobDetail,
});

function JobDetail() {
  const { id } = useParams({ from: "/jobs/$id" });
  const { data: jobs, loading: loadingJobs } = useFirestoreJobs();
  const { data: candidates } = useFirestoreCandidates();
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const job = jobs.find((item) => item.id === id);
  const cands = candidates.filter((candidate) => candidate.jobId === id);
  const analyzed = cands.filter((candidate) => candidate.analysisStatus === "succeeded");
  const shortlisted = cands.filter((candidate) => candidate.status === "shortlisted");
  const avgScore = analyzed.length
    ? Math.round(
        analyzed.reduce((sum, candidate) => sum + candidate.matchScore, 0) / analyzed.length,
      )
    : 0;

  if (loadingJobs) {
    return (
      <AppShell>
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading job...
        </div>
      </AppShell>
    );
  }

  if (!job)
    return (
      <AppShell breadcrumb={["Jobs", "Not found"]}>
        <div className="rounded-2xl border border-border bg-white p-10 text-center">
          <div className="font-medium">Job not found</div>
          <Link to="/jobs" className="mt-2 inline-block text-sm text-primary hover:underline">
            Back to jobs
          </Link>
        </div>
      </AppShell>
    );

  const archive = async () => {
    await updateJobInFirestore(job.id, { status: "Archived" });
    toast.success("Job archived");
  };

  const analyze = async (candidateId: string) => {
    setAnalyzingId(candidateId);
    try {
      await analyzeCandidateJobMatch({
        data: {
          authToken: await getCurrentUserToken(),
          candidateId,
          jobId: job.id,
        },
      });
      toast.success("AI match analysis completed");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "AI analysis could not be completed. Please retry.",
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <AppShell breadcrumb={["Jobs", job.title]}>
      <div className="rounded-2xl border border-border bg-white p-6 md:p-8">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <div className="text-xs text-muted-foreground">
              {job.department} · {job.location || "Location not set"} · {job.employmentType}
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{job.title}</h1>
            <div className="mt-2 text-sm text-muted-foreground">
              Hiring manager: {job.hiringManager || "Not assigned"} · Deadline{" "}
              {job.deadline || "Not set"}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/candidates/upload">
                <Upload className="mr-1 h-4 w-4" />
                Upload resumes
              </Link>
            </Button>
            <Button variant="outline" onClick={archive}>
              <Archive className="mr-1 h-4 w-4" />
              Archive
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Metric label="Applicants" value={cands.length} />
        <Metric label="Shortlisted" value={shortlisted.length} />
        <Metric
          label="Avg match score"
          value={analyzed.length ? `${avgScore}%` : "Not analyzed"}
          accent
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-border bg-white p-6">
          <div className="text-sm font-medium">Job description</div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {job.description}
          </p>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <SkillGroup title="Required skills" skills={job.requiredSkills} accent />
            <SkillGroup title="Preferred skills" skills={job.preferredSkills} />
          </div>

          <div className="mt-8">
            <div className="text-sm font-medium">Candidates ({cands.length})</div>
            {cands.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No resumes uploaded for this job yet.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-border rounded-xl border border-border">
                {cands.map((candidate) => (
                  <div key={candidate.id} className="flex items-center gap-3 px-3 py-2.5">
                    <Link
                      to="/candidates/$id"
                      params={{ id: candidate.id }}
                      className="flex min-w-0 flex-1 items-center gap-3 hover:text-primary"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {candidate.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{candidate.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {candidate.status} · {candidate.extractionStatus ?? "uploaded"}
                        </div>
                      </div>
                    </Link>
                    <span className="text-sm font-semibold text-primary">
                      {candidate.analysisStatus === "succeeded"
                        ? `${candidate.matchScore}%`
                        : "No match"}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={
                        candidate.extractionStatus !== "confirmed" || analyzingId === candidate.id
                      }
                      onClick={() => analyze(candidate.id)}
                    >
                      {analyzingId === candidate.id ? "Analyzing" : "Run match"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="text-sm font-medium">Match analysis</div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              No match result is shown until a confirmed candidate and this job are analyzed with
              AI.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function SkillGroup({
  title,
  skills,
  accent,
}: {
  title: string;
  skills: string[];
  accent?: boolean;
}) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {skills.length === 0 ? (
          <span className="text-sm text-muted-foreground">No skills added.</span>
        ) : (
          skills.map((skill) => (
            <span
              key={skill}
              className={`rounded-full px-2.5 py-1 text-xs ${
                accent ? "bg-primary/10 text-primary" : "bg-muted text-foreground"
              }`}
            >
              {skill}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${accent ? "text-primary" : ""}`}>
        {value}
      </div>
    </div>
  );
}
