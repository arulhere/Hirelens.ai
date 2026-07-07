import { createFileRoute } from "@tanstack/react-router";
import { onAuthStateChanged } from "firebase/auth";
import { MoreHorizontal, Plus, UserCog, Loader2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { auth, getClientUserProfile } from "@/lib/firebase";
import { APP_ROLES, formatAppRole, type AppRole } from "@/lib/roles";
import { useFirestoreTeam } from "@/lib/firestore-data";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [{ title: "Team - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: TeamPage,
});

type InviteState = {
  email: string;
  role: AppRole;
  optionalMessage: string;
};

const EMPTY_INVITE: InviteState = {
  email: "",
  role: "recruiter",
  optionalMessage: "",
};

function TeamPage() {
  const { data: team, loading, error: teamError } = useFirestoreTeam();
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState<InviteState>(EMPTY_INVITE);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<AppRole | null>(null);
  const isAdmin = currentRole === "admin";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentRole(null);
        return;
      }

      const tokenResult = await user.getIdTokenResult().catch(() => null);
      const claimRole = tokenResult?.claims.role;
      if (APP_ROLES.includes(claimRole as AppRole)) {
        setCurrentRole(claimRole as AppRole);
        return;
      }

      const profile = await getClientUserProfile(user.uid).catch(() => null);
      setCurrentRole(profile?.role ?? null);
    });

    return () => unsub();
  }, []);

  const sendInvite = async () => {
    setError(null);
    setSuccess(null);

    const user = auth.currentUser;
    if (!user) {
      setError("Sign in with a Firebase account to send invitations.");
      return;
    }
    if (!isAdmin) {
      setError("Only admins can invite team members.");
      return;
    }
    if (!invite.email.trim()) {
      setError("Enter an invitee email address.");
      return;
    }

    setSending(true);
    try {
      const token = await user.getIdToken(true);
      const response = await fetch("/api/invitations/create", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: invite.email,
          role: invite.role,
          optionalMessage: invite.optionalMessage,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not send invitation.");

      if (payload.emailStatus !== "sent") {
        throw new Error(payload.error || "Email provider did not confirm invitation delivery.");
      }

      setSuccess(`Invitation email sent to ${invite.email}.`);
      toast.success("Invitation email sent");
      setInvite(EMPTY_INVITE);
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Could not send invitation.");
    } finally {
      setSending(false);
    }
  };

  const clearPendingInvites = async () => {
    setError(null);
    setSuccess(null);
    const user = auth.currentUser;
    if (!user) {
      setError("Sign in with a Firebase account to clear pending invitations.");
      return;
    }
    if (!isAdmin) {
      setError("Only admins can clear pending invitations.");
      return;
    }

    setClearing(true);
    try {
      const token = await user.getIdToken(true);
      const response = await fetch("/api/invitations/clear-pending", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not clear pending invitations.");
      const deleted = Number(payload.deleted ?? 0);
      const message =
        deleted === 1
          ? "Removed 1 pending invitation email."
          : `Removed ${deleted} pending invitation emails.`;
      setSuccess(message);
      toast.success("Pending invitations cleared", { description: message });
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : "Could not clear invitations.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Team"]}
      title="Team members"
      subtitle="Who's in your workspace, and what they can do."
    >
      <div className="mb-4 flex justify-end gap-2">
        <Button variant="outline" onClick={() => toast.info("Role changes are managed by admins.")}>
          <UserCog className="mr-1 h-4 w-4" />
          Manage roles
        </Button>
        <Button variant="outline" onClick={clearPendingInvites} disabled={!isAdmin || clearing}>
          {clearing ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="mr-1 h-4 w-4" />
          )}
          Clear pending email
        </Button>
        <Button onClick={() => setOpen(true)} disabled={!isAdmin}>
          <Plus className="mr-1 h-4 w-4" />
          Invite Team Member
        </Button>
      </div>
      {currentRole !== null && !isAdmin && (
        <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
          Your role is {formatAppRole(currentRole)}. Only admins can send invitations.
        </div>
      )}

      {teamError && (
        <div className="mb-4 rounded-xl border border-destructive/20 bg-white px-4 py-3 text-sm text-destructive">
          {teamError}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              {["Member", "Email", "Role", "Last active", "Status", ""].map((header) => (
                <th key={header} className="px-4 py-3 font-medium">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  Loading team members...
                </td>
              </tr>
            ) : team.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  No team members invited yet.
                </td>
              </tr>
            ) : (
              team.map((member) => (
                <tr key={member.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {member.initials}
                      </span>
                      {member.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{member.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                      {member.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{member.lastActive}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        member.status === "Active"
                          ? "bg-success/10 text-success"
                          : member.status === "Invited"
                            ? "bg-warning/10 text-warning"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {member.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="grid h-8 w-8 place-items-center rounded hover:bg-accent">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem disabled={!isAdmin}>Change role</DropdownMenuItem>
                        <DropdownMenuItem disabled={!isAdmin}>Resend invite</DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          disabled={!isAdmin}
                          onClick={() =>
                            toast.info("Member removal requires an admin API endpoint.")
                          }
                        >
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <Field label="Invitee email" htmlFor="invite-email">
              <Input
                id="invite-email"
                type="email"
                value={invite.email}
                onChange={(event) => setInvite({ ...invite, email: event.target.value })}
                placeholder="colleague@company.com"
              />
            </Field>
            <Field label="Role">
              <Select
                value={invite.role}
                onValueChange={(value) => setInvite({ ...invite, role: value as AppRole })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APP_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {formatAppRole(role)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Optional personal message" htmlFor="invite-message">
              <Textarea
                id="invite-message"
                rows={3}
                value={invite.optionalMessage}
                onChange={(event) => setInvite({ ...invite, optionalMessage: event.target.value })}
              />
            </Field>
            {error && <div className="text-xs text-destructive">{error}</div>}
            {success && <div className="text-xs text-primary">{success}</div>}
            <Button onClick={sendInvite} disabled={sending || !isAdmin}>
              {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send invitation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs">
        {label}
      </Label>
      {children}
    </div>
  );
}
