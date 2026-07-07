import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Upload, Download, MoreHorizontal, GitCompareArrows, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import type { Candidate, CandidateStatus } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  statusLabel,
  updateCandidateInFirestore,
  updateCandidateStatus,
  useFirestoreCandidates,
} from "@/lib/firestore-data";

export const Route = createFileRoute("/candidates")({
  head: () => ({
    meta: [{ title: "Candidates — HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: CandidatesPage,
});

const STATUSES: (CandidateStatus | "All")[] = [
  "All",
  "new",
  "reviewing",
  "shortlisted",
  "rejected",
  "hired",
];

function CandidatesPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data: list, loading, error } = useFirestoreCandidates();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("All");
  const [scoreMin, setScoreMin] = useState(0);
  const [sort, setSort] = useState("score-desc");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (pathname === "/candidates") {
      setSelected(new Set());

      if (storage.get<number | null>(STORAGE_KEYS.uploadComplete, null)) {
        setQ("");
        setStatus("All");
        setScoreMin(0);
        setSort("recent");
        storage.remove(STORAGE_KEYS.uploadComplete);
      }
    }
  }, [pathname]);

  const filtered = useMemo(() => {
    let arr = list.filter(
      (c) =>
        (status === "All" || c.status === status) &&
        c.matchScore >= scoreMin &&
        (!q ||
          c.name.toLowerCase().includes(q.toLowerCase()) ||
          c.roleApplied.toLowerCase().includes(q.toLowerCase()) ||
          c.skills.some((s) => s.toLowerCase().includes(q.toLowerCase()))),
    );
    if (sort === "score-desc") arr = arr.sort((a, b) => b.matchScore - a.matchScore);
    if (sort === "score-asc") arr = arr.sort((a, b) => a.matchScore - b.matchScore);
    if (sort === "recent") arr = arr.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
    return arr;
  }, [list, q, status, scoreMin, sort]);

  if (pathname !== "/candidates") return <Outlet />;

  const toggle = (id: string) => {
    const s = new Set(selected);
    if (s.has(id)) {
      s.delete(id);
    } else {
      s.add(id);
    }
    setSelected(s);
  };
  const clearSel = () => setSelected(new Set());

  const bulk = async (status: CandidateStatus, msg: string) => {
    await Promise.all(
      Array.from(selected).map((id) => {
        const candidate = list.find((item) => item.id === id);
        return candidate
          ? updateCandidateStatus(candidate, status)
          : updateCandidateInFirestore(id, { status });
      }),
    );
    toast.success(msg);
    clearSel();
  };

  const setCompare = () => {
    const ids = Array.from(selected).slice(0, 3);
    storage.set(STORAGE_KEYS.compareIds, ids);
    toast.success(`Comparing ${ids.length} candidate${ids.length !== 1 ? "s" : ""}`);
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Candidates"]}
      title="Candidates"
      subtitle="Search, filter and act on your full candidate database."
    >
      {loading && (
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading candidates...
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-white p-6 text-sm text-destructive">
          {error}
        </div>
      )}
      {!loading && !error && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search candidates, skills, roles…"
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === "All" ? "All" : statusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(scoreMin)} onValueChange={(v) => setScoreMin(Number(v))}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Min score" />
              </SelectTrigger>
              <SelectContent>
                {[0, 60, 70, 80, 90].map((v) => (
                  <SelectItem key={v} value={String(v)}>
                    {v === 0 ? "Any score" : `${v}%+`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="score-desc">Highest score</SelectItem>
                <SelectItem value="score-asc">Lowest score</SelectItem>
                <SelectItem value="recent">Recently updated</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                toast.success("Export started");
              }}
            >
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            <Button asChild>
              <Link to="/candidates/upload">
                <Upload className="h-4 w-4 mr-1" />
                Upload resumes
              </Link>
            </Button>
          </div>

          {selected.size > 0 && (
            <div className="mb-3 rounded-xl border border-primary/40 bg-primary/5 p-3 flex flex-wrap items-center gap-2 animate-fade-in">
              <span className="text-sm font-medium">{selected.size} selected</span>
              <div className="flex flex-wrap gap-2 ml-auto">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => bulk("shortlisted", "Candidates shortlisted")}
                >
                  Shortlist
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => bulk("rejected", "Candidates rejected")}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => bulk("reviewing", "Candidates moved to reviewing")}
                >
                  Archive
                </Button>
                <Link to="/compare" onClick={setCompare}>
                  <Button size="sm">
                    <GitCompareArrows className="h-4 w-4 mr-1" />
                    Compare
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={clearSel}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-16 text-center">
              <div className="text-3xl">🧭</div>
              <div className="mt-2 font-medium">No candidates match</div>
              <div className="text-sm text-muted-foreground">
                Try clearing filters or upload new resumes.
              </div>
              <Button className="mt-6" asChild>
                <Link to="/candidates/upload">
                  <Upload className="h-4 w-4 mr-1" />
                  Upload resumes
                </Link>
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground text-left">
                    <tr>
                      <th className="w-8 px-3 py-3">
                        <Checkbox
                          checked={selected.size > 0 && selected.size === filtered.length}
                          onCheckedChange={(v) =>
                            setSelected(v ? new Set(filtered.map((c) => c.id)) : new Set())
                          }
                        />
                      </th>
                      {[
                        "Candidate",
                        "Applied role",
                        "Score",
                        "Exp",
                        "Skills",
                        "Status",
                        "Updated",
                        "",
                      ].map((h) => (
                        <th key={h} className="font-medium px-3 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((c) => (
                      <tr
                        key={c.id}
                        className={cn(
                          "border-t border-border hover:bg-muted/30",
                          selected.has(c.id) && "bg-primary/5",
                        )}
                      >
                        <td className="px-3 py-3">
                          <Checkbox
                            checked={selected.has(c.id)}
                            onCheckedChange={() => toggle(c.id)}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <Link
                            to="/candidates/$id"
                            params={{ id: c.id }}
                            className="flex items-center gap-3"
                          >
                            <span className="grid place-items-center h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                              {c.avatarInitials}
                            </span>
                            <div>
                              <div className="font-medium">{c.name}</div>
                              <div className="text-xs text-muted-foreground">{c.email}</div>
                            </div>
                          </Link>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{c.roleApplied}</td>
                        <td className="px-3 py-3">
                          <ScoreChip score={c.matchScore} />
                        </td>
                        <td className="px-3 py-3 tabular-nums text-muted-foreground">
                          {c.experienceYears}y
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {c.skills.slice(0, 3).map((s) => (
                              <span
                                key={s}
                                className="rounded-full bg-muted px-2 py-0.5 text-[11px]"
                              >
                                {s}
                              </span>
                            ))}
                            {c.skills.length > 3 && (
                              <span className="text-xs text-muted-foreground">
                                +{c.skills.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-3 py-3 text-muted-foreground text-xs">{c.lastUpdated}</td>
                        <td className="px-3 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="h-8 w-8 grid place-items-center rounded hover:bg-accent">
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to="/candidates/$id" params={{ id: c.id }}>
                                  View
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateCandidateStatus(c, "shortlisted").then(() =>
                                    toast.success("Shortlisted"),
                                  )
                                }
                              >
                                Shortlist
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateCandidateStatus(c, "rejected").then(() =>
                                    toast.success("Rejected"),
                                  )
                                }
                              >
                                Reject
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toast.success("Resume downloaded")}>
                                Download resume
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateCandidateStatus(c, "reviewing").then(() =>
                                    toast.success("Moved to reviewing"),
                                  )
                                }
                              >
                                Archive
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

function ScoreChip({ score }: { score: number }) {
  const color =
    score >= 85
      ? "text-success bg-success/10"
      : score >= 70
        ? "text-primary bg-primary/10"
        : "text-warning bg-warning/10";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${color}`}
    >
      {score}%
    </span>
  );
}
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    shortlisted: "bg-primary/10 text-primary",
    hired: "bg-success/10 text-success",
    reviewing: "bg-warning/10 text-warning",
    rejected: "bg-destructive/10 text-destructive",
    new: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status]}`}>
      {status in map ? statusLabel(status as CandidateStatus) : status}
    </span>
  );
}
