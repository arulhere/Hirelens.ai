import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "Reset password — HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPage,
});

function ResetPage() {
  const nav = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  return (
    <AuthLayout title="Set a new password">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pw || pw !== pw2) {
            toast.error("Passwords don't match", {
              description: "Please re-enter your new password.",
            });
            return;
          }
          toast.success("Password updated", {
            description: "Please sign in with your new password.",
          });
          nav({ to: "/login" });
        }}
        className="space-y-4"
      >
        <div className="grid gap-1.5">
          <Label>New password</Label>
          <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label>Confirm password</Label>
          <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </div>
        <Button type="submit" className="w-full">
          Reset password
        </Button>
      </form>
    </AuthLayout>
  );
}
