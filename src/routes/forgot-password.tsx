import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Check } from "lucide-react";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot password — HireLens AI" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a link to reset your password."
    >
      {sent ? (
        <div className="rounded-md border border-border bg-white p-6 text-center">
          <span className="mx-auto grid place-items-center h-10 w-10 rounded-full bg-success/10 text-success">
            <Check className="h-5 w-5" />
          </span>
          <div className="mt-3 font-medium">Check your inbox</div>
          <p className="mt-1 text-sm text-muted-foreground">
            We sent a password reset link to {email}.
          </p>
          <Link to="/login" className="mt-6 inline-block text-sm text-primary hover:underline">
            Back to login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!email) return;
            setSent(true);
            toast.success("Reset link sent", { description: "Check your inbox to continue." });
          }}
          className="space-y-4"
        >
          <div className="grid gap-1.5">
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>
          <Button type="submit" className="w-full">
            Send reset link
          </Button>
          <div className="text-center text-sm text-muted-foreground">
            Remembered?{" "}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Log in
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
