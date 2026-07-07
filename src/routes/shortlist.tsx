import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { GitCompareArrows, X } from "lucide-react";
import { toast } from "sonner";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { updateCandidateStatus, useFirestoreCandidates } from "@/lib/firestore-data";

export const Route = createFileRoute("/shortlist")({
  head: () => ({
    meta: [{ title: "Shortlist - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: ShortlistPage,
});

function ShortlistPage() {
  const { data: candidates, loading, error } = useFirestoreCandidates();
  const shortlisted = candidates.filter((candidate) => candidate.status === "shortlisted");

  const remove = async (id: string) => {
    const candidate = candidates.find((item) => item.id === id);
    if (!candidate) return;
    await updateCandidateStatus(candidate, "reviewing");
    toast.success("Removed from shortlist");
  };

  const addToCompare = (id: string) => {
    const current = storage.get<string[]>(STORAGE_KEYS.compareIds, []);
    if (current.includes(id)) return;
    if (current.length >= 3) {
      toast.warning("Compare workspace holds up to 3 candidates");
      return;
    }
    storage.set(STORAGE_KEYS.compareIds, [...current, id]);
    toast.success("Added to compare");
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Shortlist"]}
      title="Shortlist"
      subtitle="Candidates you explicitly shortlisted."
    >
      {loading ? (
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading shortlist...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/20 bg-white p-6 text-sm text-destructive">
          {error}
        </div>
      ) : shortlisted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-16 text-center">
          <div className="mt-2 font-medium">No shortlisted candidates yet</div>
          <div className="text-sm text-muted-foreground">
            Move candidates from the Candidates page to see them here.
          </div>
          <Link to="/candidates">
            <Button className="mt-6">Browse candidates</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shortlisted.map((candidate) => (
            <div key={candidate.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                    {candidate.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{candidate.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {candidate.roleApplied}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {candidate.matchScore ? `${candidate.matchScore}%` : "No match"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {candidate.skills.slice(0, 4).map((skill) => (
                  <span key={skill} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                    {skill}
                  </span>
                ))}
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                {candidate.recommendation || "No AI match analysis has been run yet."}
              </p>
              <div className="mt-4 flex items-center gap-2">
                <Link to="/candidates/$id" params={{ id: candidate.id }} className="flex-1">
                  <Button variant="outline" className="w-full">
                    View profile
                  </Button>
                </Link>
                <Link to="/compare" onClick={() => addToCompare(candidate.id)}>
                  <Button variant="outline" size="icon" aria-label="Compare">
                    <GitCompareArrows className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Remove"
                  onClick={() => remove(candidate.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
