import { createFileRoute } from "@tanstack/react-router";
import { doc, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db } from "@/lib/firebase";
import { useAuthProfile } from "@/lib/firestore-data";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [{ title: "Settings - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, profile, loading } = useAuthProfile();
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber ?? "");
  const [organizationName, setOrganizationName] = useState(profile?.organizationName ?? "");

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName ?? "");
    setPhoneNumber(profile.phoneNumber ?? "");
    setOrganizationName(profile.organizationName ?? "");
  }, [profile]);

  if (loading) {
    return (
      <AppShell breadcrumb={["Workspace", "Settings"]} title="Settings">
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading settings...
        </div>
      </AppShell>
    );
  }

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        organizationName: organizationName.trim(),
        updatedAt: new Date().toISOString(),
      });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell breadcrumb={["Workspace", "Settings"]} title="Settings">
      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={fullName} onChange={(event) => setFullName(event.target.value)} />
              </Field>
              <Field label="Email">
                <Input value={profile?.email ?? user?.email ?? ""} disabled />
              </Field>
              <Field label="Mobile number">
                <Input
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                />
              </Field>
              <Field label="App role">
                <Input value={profile?.role ?? ""} disabled />
              </Field>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={saveProfile} disabled={saving}>
                {saving ? "Saving" : "Save changes"}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="workspace" className="mt-4">
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Organization name">
                <Input
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                />
              </Field>
              <Field label="Role in organization">
                <Input value={profile?.organizationRole ?? ""} disabled />
              </Field>
              <Field label="Organization size">
                <Input value={profile?.organizationSize ?? ""} disabled />
              </Field>
              <Field label="Hiring goal">
                <Input value={profile?.hiringGoal ?? ""} disabled />
              </Field>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={saveProfile} disabled={saving}>
                {saving ? "Saving" : "Save changes"}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <Card>
            <div className="text-sm font-medium">Authentication</div>
            <p className="mt-2 text-sm text-muted-foreground">
              Password reset and session management are handled by Firebase Auth. Use the reset
              password flow from the login page.
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <Card>
            <div className="text-sm font-medium">Billing</div>
            <p className="mt-2 text-sm text-muted-foreground">
              No billing provider is connected yet.
            </p>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-border bg-white p-6">{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
