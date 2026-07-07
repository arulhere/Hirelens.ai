import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Plus, Search, Filter, MoreHorizontal, Upload, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/modals/ConfirmDialog";
import { toast } from "sonner";
import { updateJobInFirestore, useFirestoreJobs } from "@/lib/firestore-data";

export const Route = createFileRoute("/jobs")({
  head: () => ({ meta: [{ title: "Jobs — HireLens AI" }, { name: "robots", content: "noindex" }] }),
  component: JobsPage,
});

function JobsPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data: jobs, loading, error } = useFirestoreJobs();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("All");
  const [confirm, setConfirm] = useState<{ id?: string; action?: "delete" | "archive" }>({});

  const filtered = useMemo(() => {
    return jobs.filter(
      (j) =>
        (status === "All" || j.status === status) &&
        (!q ||
          j.title.toLowerCase().includes(q.toLowerCase()) ||
          j.department.toLowerCase().includes(q.toLowerCase())),
    );
  }, [jobs, q, status]);

  if (pathname !== "/jobs") return <Outlet />;

  const remove = (id: string) => {
    updateJobInFirestore(id, { status: "Archived" }).then(() => toast.success("Job archived"));
  };
  const archive = (id: string) => {
    updateJobInFirestore(id, { status: "Archived" }).then(() => toast.success("Job archived"));
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Jobs"]}
      title="Jobs"
      subtitle="Manage open roles and candidate pipelines."
    >
      {loading && (
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading jobs...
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
                placeholder="Search jobs…"
                className="pl-9"
              />
            </div>
            <div className="inline-flex rounded-md border border-input p-0.5">
              {["All", "Open", "Paused", "Draft", "Archived"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`px-2.5 py-1 text-xs rounded ${status === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <Button variant="outline" asChild>
              <Link to="/candidates/upload">
                <Upload className="h-4 w-4 mr-1" />
                Upload resumes
              </Link>
            </Button>
            <Button asChild>
              <Link to="/jobs/new">
                <Plus className="h-4 w-4 mr-1" />
                Create Job
              </Link>
            </Button>
          </div>

          {filtered.length === 0 ? (
            <EmptyJobs />
          ) : (
            <div className="rounded-2xl border border-border bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr className="text-xs text-muted-foreground text-left">
                      {[
                        "Job title",
                        "Department",
                        "Location",
                        "Type",
                        "Applicants",
                        "Shortlisted",
                        "Avg",
                        "Status",
                        "Deadline",
                        "",
                      ].map((h) => (
                        <th key={h} className="font-medium px-4 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((j) => (
                      <tr key={j.id} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <Link
                            to="/jobs/$id"
                            params={{ id: j.id }}
                            className="font-medium hover:text-primary"
                          >
                            {j.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{j.department}</td>
                        <td className="px-4 py-3 text-muted-foreground">{j.location}</td>
                        <td className="px-4 py-3 text-muted-foreground">{j.employmentType}</td>
                        <td className="px-4 py-3 tabular-nums">{j.applicants}</td>
                        <td className="px-4 py-3 tabular-nums">{j.shortlisted}</td>
                        <td className="px-4 py-3 tabular-nums font-medium text-primary">
                          {j.averageMatchScore}%
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={j.status} />
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{j.deadline}</td>
                        <td className="px-2 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="h-8 w-8 grid place-items-center rounded hover:bg-accent">
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to="/jobs/$id" params={{ id: j.id }}>
                                  View job
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => toast.info("Job editing is not available yet.")}
                              >
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toast.success("Duplicated")}>
                                Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setConfirm({ id: j.id, action: "archive" })}
                              >
                                Archive
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setConfirm({ id: j.id, action: "delete" })}
                              >
                                Delete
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

      <ConfirmDialog
        open={!!confirm.id}
        onOpenChange={(v) => {
          if (!v) setConfirm({});
        }}
        title={confirm.action === "delete" ? "Delete this job?" : "Archive this job?"}
        description={
          confirm.action === "delete"
            ? "This will remove the job and all associated pipeline data. This cannot be undone."
            : "Archived jobs are hidden but their data is preserved."
        }
        destructive={confirm.action === "delete"}
        confirmLabel={confirm.action === "delete" ? "Delete" : "Archive"}
        onConfirm={() => {
          if (!confirm.id) return;
          if (confirm.action === "delete") {
            remove(confirm.id);
          } else {
            archive(confirm.id);
          }
          setConfirm({});
        }}
      />
    </AppShell>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Open: "bg-success/10 text-success",
    Paused: "bg-warning/10 text-warning",
    Draft: "bg-muted text-muted-foreground",
    Archived: "bg-muted text-muted-foreground",
    Closed: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function EmptyJobs() {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-white p-16 text-center">
      <div className="text-3xl">💼</div>
      <div className="mt-2 font-medium">No jobs yet</div>
      <div className="mt-1 text-sm text-muted-foreground">
        Create your first role to start building a candidate pipeline.
      </div>
      <Button className="mt-6" asChild>
        <Link to="/jobs/new">
          <Plus className="h-4 w-4 mr-1" />
          Create Job
        </Link>
      </Button>
    </div>
  );
}
