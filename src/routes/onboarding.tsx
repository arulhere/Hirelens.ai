import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { onAuthStateChanged, type User } from "firebase/auth";
import { Building2, CheckCircle2, Loader2, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FlowerBackground } from "@/components/branding/FlowerBackground";
import { HireLensLogo } from "@/components/branding/HireLensLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { auth, getClientUserProfile } from "@/lib/firebase";
import {
  cleanOnboardingInput,
  HIRING_GOAL_OPTIONS,
  isOnboardingComplete,
  ORGANIZATION_ROLE_OPTIONS,
  ORGANIZATION_SIZE_OPTIONS,
  type OnboardingInput,
} from "@/lib/user-profile";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [{ title: "Onboarding - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: Onboarding,
});

const EMPTY_FORM: OnboardingInput = {
  fullName: "",
  phoneNumber: "",
  organizationName: "",
  organizationRole: "",
  organizationSize: "",
  hiringGoal: "",
};

function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [form, setForm] = useState<OnboardingInput>(EMPTY_FORM);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailResending, setEmailResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setLoadingProfile(false);
        navigate({ to: "/login", replace: true });
        return;
      }

      const profile = await getClientUserProfile(nextUser.uid).catch(() => null);
      if (isOnboardingComplete(profile)) {
        navigate({ to: "/dashboard", replace: true });
        return;
      }

      setForm({
        fullName: profile?.fullName || nextUser.displayName || "",
        phoneNumber: profile?.phoneNumber || "",
        organizationName: profile?.organizationName || "",
        organizationRole: profile?.organizationRole || "",
        organizationSize: profile?.organizationSize || "",
        hiringGoal: profile?.hiringGoal || "",
      });
      setLoadingProfile(false);
    });

    return () => unsub();
  }, [navigate]);

  const clean = useMemo(() => cleanOnboardingInput(form), [form]);
  const stepOneValid = clean.fullName && clean.phoneNumber;
  const stepTwoValid =
    clean.organizationName && clean.organizationRole && clean.organizationSize && clean.hiringGoal;

  const updateField = (field: keyof OnboardingInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError(null);
  };

  const save = async () => {
    if (!user) {
      setError("Please sign in again to finish onboarding.");
      return;
    }

    if (!stepOneValid || !stepTwoValid) {
      setError("Please complete every onboarding field.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const token = await user.getIdToken(true);
      const response = await fetch("/api/auth/complete-onboarding", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(clean),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not save onboarding.");

      setSuccess("Workspace ready. Redirecting to dashboard.");
      fetch("/api/auth/send-welcome", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch((emailError) => {
        console.error("welcome email request failed", emailError);
      });

      toast.success("Workspace ready");
      await user.getIdToken(true);
      navigate({ to: "/dashboard", replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save onboarding.");
    } finally {
      setSaving(false);
    }
  };

  const resendWelcomeEmail = async () => {
    if (!user) {
      setError("Please sign in again to resend onboarding email.");
      return;
    }

    setEmailResending(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/auth/send-welcome", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok && response.status !== 202) {
        throw new Error(payload.error || "Could not resend onboarding email.");
      }
      if (payload.success === false) {
        toast.warning("Email retry queued", {
          description: "Your account is ready, but the email provider did not confirm delivery.",
        });
      } else if (payload.rateLimited) {
        toast.info("Please wait a moment", {
          description: "We recently tried sending your onboarding email.",
        });
      } else {
        toast.success("Onboarding email requested", {
          description: payload.skipped ? "It was already sent earlier." : "Check your inbox.",
        });
      }
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Could not resend email.");
    } finally {
      setEmailResending(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <FlowerBackground variant="auth" />
      <header className="relative h-20 border-b border-border bg-white/90 px-5 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <HireLensLogo variant="navbar" />
          </Link>
          <div className="rounded-md border border-border bg-white px-4 py-2 text-sm text-muted-foreground">
            Step {step} of 2
          </div>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[360px_1fr] lg:py-12">
        <aside className="space-y-7">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Workspace setup
            </div>
            <h1 className="mt-5 text-4xl font-medium leading-tight text-foreground md:text-5xl">
              Build your hiring workspace
            </h1>
            <p className="mt-4 max-w-sm text-base leading-7 text-muted-foreground">
              Add a few details so your dashboard, team, and emails use the right workspace context.
            </p>
          </div>

          <div className="space-y-3">
            <StepPill
              active={step === 1}
              done={step > 1}
              icon={<UserRound className="h-4 w-4" />}
              title="Personal details"
              description="Name and contact number"
            />
            <StepPill
              active={step === 2}
              done={false}
              icon={<Building2 className="h-4 w-4" />}
              title="Organization"
              description="Company, role, size, and goal"
            />
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Secure setup
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Roles are assigned server-side and your welcome email is sent after the profile is
              saved.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4 w-full rounded-full"
              disabled={emailResending}
              onClick={resendWelcomeEmail}
            >
              {emailResending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Resend onboarding email
            </Button>
          </div>
        </aside>

        <section className="grid gap-5 xl:grid-cols-[1fr_300px]">
          <div className="rounded-lg border border-border bg-white p-6 shadow-sm md:p-10">
            <div className="mb-8">
              <div className="mb-4 flex gap-2">
                {[1, 2].map((index) => (
                  <div
                    key={index}
                    className={`h-2 flex-1 rounded-full ${
                      index <= step ? "bg-primary" : "bg-muted"
                    }`}
                  />
                ))}
              </div>
              <h2 className="text-2xl font-medium md:text-3xl">
                {step === 1 ? "Personal details" : "Organization details"}
              </h2>
              <p className="mt-2 text-base text-muted-foreground">
                {step === 1
                  ? "Your name and mobile number stay with your profile."
                  : "This creates your admin workspace and hiring context."}
              </p>
            </div>

            {step === 1 ? (
              <div className="grid gap-5">
                <Field label="Full name" htmlFor="fullName">
                  <Input
                    id="fullName"
                    value={form.fullName}
                    onChange={(event) => updateField("fullName", event.target.value)}
                    placeholder="Arul Raj"
                    autoComplete="name"
                    className="h-12 text-base"
                  />
                </Field>
                <Field label="Mobile number" htmlFor="phoneNumber">
                  <Input
                    id="phoneNumber"
                    value={form.phoneNumber}
                    onChange={(event) => updateField("phoneNumber", event.target.value)}
                    placeholder="+91 98765 43210"
                    autoComplete="tel"
                    className="h-12 text-base"
                  />
                </Field>
              </div>
            ) : (
              <div className="grid gap-5">
                <Field label="Organization / company name" htmlFor="organizationName">
                  <Input
                    id="organizationName"
                    value={form.organizationName}
                    onChange={(event) => updateField("organizationName", event.target.value)}
                    placeholder="HireLens Labs"
                    autoComplete="organization"
                    className="h-12 text-base"
                  />
                </Field>
                <Field label="Role in organization">
                  <Select
                    value={form.organizationRole}
                    onValueChange={(value) => updateField("organizationRole", value)}
                  >
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue placeholder="Choose your role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ORGANIZATION_ROLE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Organization size">
                  <Select
                    value={form.organizationSize}
                    onValueChange={(value) => updateField("organizationSize", value)}
                  >
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue placeholder="Choose organization size" />
                    </SelectTrigger>
                    <SelectContent>
                      {ORGANIZATION_SIZE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Hiring goal">
                  <Select
                    value={form.hiringGoal}
                    onValueChange={(value) => updateField("hiringGoal", value)}
                  >
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue placeholder="Choose hiring goal" />
                    </SelectTrigger>
                    <SelectContent>
                      {HIRING_GOAL_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            )}

            {error && (
              <div className="mt-6 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-6 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary">
                {success}
              </div>
            )}

            <div className="mt-9 flex items-center justify-between border-t border-border pt-6">
              <Button
                type="button"
                variant="ghost"
                disabled={step === 1 || saving}
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              {step === 1 ? (
                <Button type="button" size="lg" disabled={!stepOneValid} onClick={() => setStep(2)}>
                  Continue
                </Button>
              ) : (
                <Button type="button" size="lg" disabled={!stepTwoValid || saving} onClick={save}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Finish onboarding
                </Button>
              )}
            </div>
          </div>

          <aside className="rounded-lg border border-border bg-white p-6 shadow-sm">
            <div className="text-sm font-medium text-muted-foreground">Workspace preview</div>
            <div className="mt-5 space-y-4">
              <PreviewRow label="User" value={clean.fullName || "Your name"} />
              <PreviewRow label="Company" value={clean.organizationName || "Organization"} />
              <PreviewRow label="Role" value={clean.organizationRole || "Workspace role"} />
              <PreviewRow label="Goal" value={clean.hiringGoal || "Hiring focus"} />
            </div>
            <div className="mt-6 rounded-lg bg-foreground p-5 text-white">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Admin workspace
              </div>
              <p className="mt-2 text-sm leading-6 text-white/70">
                You will be the admin for this new workspace after onboarding.
              </p>
            </div>
          </aside>
        </section>
      </main>
    </div>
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
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </Label>
      {children}
    </div>
  );
}

function StepPill({
  active,
  done,
  icon,
  title,
  description,
}: {
  active: boolean;
  done: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-4 ${
        active || done ? "border-primary/30 bg-white" : "border-border bg-white/70"
      }`}
    >
      <span
        className={`grid h-10 w-10 place-items-center rounded-xl ${
          active || done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        }`}
      >
        {done ? <CheckCircle2 className="h-4 w-4" /> : icon}
      </span>
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted/50 p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-sm font-medium">{value}</div>
    </div>
  );
}
