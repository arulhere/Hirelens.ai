import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { Fragment, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { GitCompareArrows, X, Download, Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  updateCandidateStatus,
  useFirestoreCandidateMatches,
  useFirestoreCandidates,
  useFirestoreJobs,
} from "@/lib/firestore-data";
import type { Candidate } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [{ title: "Compare — HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: ComparePage,
});

function ComparePage() {
  const [ids, setIds] = useState<string[]>(storage.get<string[]>(STORAGE_KEYS.compareIds, []));
  const { data: all } = useFirestoreCandidates();
  const { data: jobs } = useFirestoreJobs();
  const [jobId, setJobId] = useState("");
  const { data: matches } = useFirestoreCandidateMatches(jobId || undefined);
  const cands = useMemo(
    () =>
      ids
        .map((id) => all.find((c) => c.id === id))
        .filter((candidate): candidate is Candidate => Boolean(candidate)),
    [ids, all],
  );

  const remove = (id: string) => {
    const next = ids.filter((x) => x !== id);
    setIds(next);
    storage.set(STORAGE_KEYS.compareIds, next);
  };

  if (all.length < 2)
    return (
      <AppShell
        breadcrumb={["Workspace", "Compare"]}
        title="Compare candidates"
        subtitle="Compare real confirmed candidates against stored analyses."
      >
        <div className="rounded-2xl border border-dashed border-border bg-white p-16 text-center">
          <GitCompareArrows className="mx-auto h-10 w-10 text-muted-foreground" />
          <div className="mt-2 font-medium">No candidate comparisons available</div>
          <div className="text-sm text-muted-foreground">
            Upload and confirm at least two candidates first.
          </div>
          <Link to="/candidates/upload">
            <Button className="mt-6">Upload resumes</Button>
          </Link>
        </div>
      </AppShell>
    );

  if (cands.length === 0)
    return (
      <AppShell
        breadcrumb={["Workspace", "Compare"]}
        title="Compare candidates"
        subtitle="Select two or more real candidates to compare."
      >
        <div className="rounded-2xl border border-dashed border-border bg-white p-16 text-center">
          <GitCompareArrows className="mx-auto h-10 w-10 text-muted-foreground" />
          <div className="mt-2 font-medium">Select up to 3 candidates to compare</div>
          <div className="text-sm text-muted-foreground">
            Use the "Compare" action on the Candidates or Shortlist pages.
          </div>
          <Link to="/candidates">
            <Button className="mt-6">Go to candidates</Button>
          </Link>
        </div>
      </AppShell>
    );

  type NumericCandidateKey =
    "matchScore" | "experienceYears" | "skillsMatch" | "educationMatch" | "locationMatch";
  const metricRows: {
    key: NumericCandidateKey;
    label: string;
    fmt: (value: number) => string;
  }[] = [
    { key: "matchScore", label: "Match score", fmt: (v) => `${v}%` },
    { key: "experienceYears", label: "Experience", fmt: (v) => `${v} yrs` },
    { key: "skillsMatch", label: "Skills match", fmt: (v) => `${v}%` },
    { key: "educationMatch", label: "Education match", fmt: (v) => `${v}%` },
    { key: "locationMatch", label: "Location match", fmt: (v) => `${v}%` },
  ];
  const scoreFor = (candidate: Candidate) =>
    matches.find((match) => match.candidateId === candidate.id)?.matchScore ?? 0;
  const bestScore = Math.max(...cands.map(scoreFor));
  const bestBy = (key: NumericCandidateKey) =>
    key === "matchScore" ? bestScore : Math.max(...cands.map((c) => Number(c[key] ?? 0)));
  const valueFor = (candidate: Candidate, key: NumericCandidateKey) =>
    key === "matchScore" ? scoreFor(candidate) : Number(candidate[key] ?? 0);
  const isBest = (value: number, key: NumericCandidateKey) => value > 0 && value === bestBy(key);

  const shortlist = async (candidate: Candidate) => {
    try {
      await updateCandidateStatus(candidate, "shortlisted");
      toast.success(`${candidate.name} shortlisted`);
    } catch {
      toast.error("Candidate could not be shortlisted. Please retry.");
    }
  };
  const matchFor = (candidate: Candidate) =>
    matches.find((match) => match.candidateId === candidate.id);

  return (
    <AppShell
      breadcrumb={["Workspace", "Compare"]}
      title="Compare candidates"
      subtitle={`Comparing ${cands.length} real candidate${cands.length !== 1 ? "s" : ""}.`}
    >
      <div className="flex items-center justify-end gap-2 mb-3">
        <Select value={jobId} onValueChange={setJobId}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Select job for comparison" />
          </SelectTrigger>
          <SelectContent>
            {jobs.map((job) => (
              <SelectItem key={job.id} value={job.id}>
                {job.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" disabled>
          <Download className="h-4 w-4 mr-1" />
          Export
        </Button>
      </div>
      <div className="rounded-2xl border border-border bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <div
            className="grid"
            style={{ gridTemplateColumns: `220px repeat(${cands.length}, minmax(220px, 1fr))` }}
          >
            <div className="p-4 border-b border-border bg-muted/30" />
            {cands.map((c) => (
              <div key={c.id} className="p-4 border-b border-border bg-muted/30">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid place-items-center h-9 w-9 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                      {c.avatarInitials}
                    </span>
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.roleApplied}</div>
                    </div>
                  </div>
                  <button
                    aria-label="Remove"
                    onClick={() => remove(c.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {metricRows.map((row) => (
              <Fragment key={row.key}>
                <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                  {row.label}
                </div>
                {cands.map((c) => (
                  <div
                    key={row.key + c.id}
                    className={cn(
                      "p-4 border-b border-border tabular-nums font-medium",
                      isBest(valueFor(c, row.key), row.key) && "text-primary",
                    )}
                  >
                    {row.key === "matchScore" && !jobId
                      ? "Select a job"
                      : row.fmt(valueFor(c, row.key))}
                  </div>
                ))}
              </Fragment>
            ))}

            <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              Top skills
            </div>
            {cands.map((c) => (
              <div key={"sk" + c.id} className="p-4 border-b border-border">
                <div className="flex flex-wrap gap-1">
                  {(matchFor(c)?.matchedSkills ?? c.skills).slice(0, 5).map((s: string) => (
                    <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              Previous companies
            </div>
            {cands.map((c) => (
              <div
                key={"co" + c.id}
                className="p-4 border-b border-border text-sm text-muted-foreground"
              >
                {(matchFor(c)?.relevantExperience ?? c.previousCompanies).join(", ")}
              </div>
            ))}

            <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              Strengths
            </div>
            {cands.map((c) => (
              <div key={"st" + c.id} className="p-4 border-b border-border text-sm">
                <ul className="space-y-1 text-muted-foreground">
                  {(matchFor(c)?.strengths ?? c.strengths).map((s: string) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              Gaps
            </div>
            {cands.map((c) => (
              <div key={"gp" + c.id} className="p-4 border-b border-border text-sm">
                <ul className="space-y-1 text-muted-foreground">
                  {(matchFor(c)?.gaps ?? c.gaps).map((s: string) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="p-4 text-xs uppercase tracking-wider text-muted-foreground">
              AI explanation
            </div>
            {cands.map((c) => (
              <div key={"rc" + c.id} className="p-4 text-sm italic text-muted-foreground">
                {matchFor(c)?.explanation || "No AI match analysis has been run for this job yet."}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 justify-end">
        {cands.map((c) => (
          <div key={c.id} className="flex gap-2">
            <Link to="/candidates/$id" params={{ id: c.id }}>
              <Button variant="outline" size="sm">
                View {c.name.split(" ")[0]}
              </Button>
            </Link>
            <Button size="sm" onClick={() => shortlist(c)}>
              <Star className="h-4 w-4 mr-1" />
              Shortlist
            </Button>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
