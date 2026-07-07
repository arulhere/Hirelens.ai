import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";

export const Route = createFileRoute("/integrations")({
  head: () => ({
    meta: [{ title: "Integrations - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: IntegrationsPage,
});

const AVAILABLE_INTEGRATIONS = ["Google Drive", "Slack", "Greenhouse", "Lever", "Workday"];

function IntegrationsPage() {
  return (
    <AppShell
      breadcrumb={["Workspace", "Integrations"]}
      title="Integrations"
      subtitle="External connectors for this workspace."
    >
      <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
        <div className="font-medium">No integrations connected yet</div>
        <div className="mt-2 text-sm text-muted-foreground">
          OAuth connectors are not configured in this deployment.
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {AVAILABLE_INTEGRATIONS.map((name) => (
          <div key={name} className="rounded-2xl border border-border bg-white p-5">
            <div className="font-medium">{name}</div>
            <div className="mt-1 text-sm text-muted-foreground">Not connected</div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
