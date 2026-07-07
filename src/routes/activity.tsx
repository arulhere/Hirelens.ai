import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useFirestoreActivity } from "@/lib/firestore-data";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [{ title: "Activity - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: ActivityPage,
});

function ActivityPage() {
  const { data: activity, loading, error } = useFirestoreActivity();
  const [q, setQ] = useState("");
  const filtered = useMemo(
    () =>
      activity.filter(
        (item) =>
          !q ||
          item.description.toLowerCase().includes(q.toLowerCase()) ||
          item.target.toLowerCase().includes(q.toLowerCase()),
      ),
    [activity, q],
  );

  return (
    <AppShell
      breadcrumb={["Workspace", "Activity"]}
      title="Activity"
      subtitle="Real workspace events from your jobs and candidates."
    >
      <div className="relative mb-4 max-w-lg">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search activity..."
          className="pl-9"
        />
      </div>
      {loading ? (
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading activity...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/20 bg-white p-6 text-sm text-destructive">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-sm text-muted-foreground">
          No activity found.
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-white">
          {filtered.map((item) => (
            <div key={item.id} className="flex gap-3 border-b border-border p-4 last:border-b-0">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-primary" />
              <div>
                <div className="text-sm">{item.description}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.date).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
