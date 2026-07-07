import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { toast } from "sonner";
import {
  auth,
  createAccountWithEmail,
  getPostAuthRedirect,
  signInWithGoogle,
} from "@/lib/firebase";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign up - HireLens AI" },
      { name: "description", content: "Create your HireLens AI workspace." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const redirectTo = await getPostAuthRedirect(user).catch(() => "/dashboard");
      navigate({ to: redirectTo, replace: true });
    });
    return () => unsub();
  }, [navigate]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !company.trim() || !password) {
      setError("Complete every field to create your workspace.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (strength < 2) {
      setError("Choose a stronger password before continuing.");
      return;
    }
    if (!agree) {
      setError("Please accept the terms and privacy policy.");
      return;
    }

    setLoading("email");
    try {
      await createAccountWithEmail({
        name: name.trim(),
        email: email.trim(),
        password,
        company: company.trim(),
      });
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        fetch("/api/auth/send-welcome", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }).catch((emailError) => console.error("welcome email request failed", emailError));
      }
      toast.success("Account created", {
        description: "Check your inbox for onboarding details.",
      });
      navigate({ to: "/onboarding", replace: true });
    } catch (signupError) {
      setError(mapAuthError(signupError));
    } finally {
      setLoading(null);
    }
  };

  const googleSignup = async () => {
    setError(null);
    setLoading("google");
    try {
      const user = await signInWithGoogle();
      const currentUser = auth.currentUser;
      const redirectTo = currentUser ? await getPostAuthRedirect(currentUser) : "/onboarding";
      toast.success("Signed in with Google", {
        description: `Welcome, ${user.name.split(" ")[0]}.`,
      });
      navigate({ to: redirectTo, replace: true });
    } catch (googleError) {
      setError(mapAuthError(googleError));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="bg-grid mask-fade-y absolute inset-0 opacity-40" />
      <motion.img
        src="/branding/hirelens-flower.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute left-[6%] top-[8%] h-44 w-44 opacity-[0.08]"
        animate={{ y: [0, -14, 0, 10, 0], rotate: [0, 10, -6, 4, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.img
        src="/branding/hirelens-flower.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute bottom-[8%] right-[8%] h-56 w-56 opacity-[0.07]"
        animate={{ y: [0, 12, 0, -10, 0], rotate: [0, -8, 5, -4, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />

      <header className="relative z-10 mx-auto flex max-w-[1400px] items-center justify-between px-6 py-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <Link to="/">
          <img src="/branding/hirelens-logo.png" alt="HireLens AI" className="h-20 w-auto" />
        </Link>
        <div className="w-16" />
      </header>

      <main className="relative z-10 mx-auto grid max-w-md place-items-center px-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          className="w-full rounded-3xl border border-border bg-card/85 p-8 shadow-2xl shadow-black/5 backdrop-blur-xl md:p-10"
        >
          <div className="font-mono-tag text-cobalt">SIGN UP / 01</div>
          <h1 className="text-display mt-3 text-4xl leading-tight md:text-5xl">
            Create your lens.
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Spin up your HireLens workspace and keep real hiring data connected from the start.
          </p>

          <button
            type="button"
            onClick={googleSignup}
            disabled={loading !== null}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-border bg-background px-5 py-3 text-sm font-medium transition hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading === "google" ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            Sign up with Google
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              or
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              autoComplete="name"
              className="w-full rounded-full border border-border bg-background px-5 py-3 font-mono text-sm outline-none transition focus:border-cobalt"
            />
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              className="w-full rounded-full border border-border bg-background px-5 py-3 font-mono text-sm outline-none transition focus:border-cobalt"
            />
            <input
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              placeholder="Company / workspace"
              autoComplete="organization"
              className="w-full rounded-full border border-border bg-background px-5 py-3 font-mono text-sm outline-none transition focus:border-cobalt"
            />
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete="new-password"
                className="w-full rounded-full border border-border bg-background px-5 py-3 pr-12 font-mono text-sm outline-none transition focus:border-cobalt"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && <PasswordMeter strength={strength} />}
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm password"
              autoComplete="new-password"
              className="w-full rounded-full border border-border bg-background px-5 py-3 font-mono text-sm outline-none transition focus:border-cobalt"
            />
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-cobalt"
              />
              <span>I agree to the terms and privacy policy.</span>
            </label>
            {error && (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading !== null}
              className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === "email" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Create account"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-foreground underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}

function PasswordMeter({ strength }: { strength: number }) {
  const labels = ["Too short", "Weak", "OK", "Strong", "Excellent"];
  return (
    <div>
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full",
              index < strength
                ? strength <= 1
                  ? "bg-destructive"
                  : strength === 2
                    ? "bg-warning"
                    : "bg-success"
                : "bg-muted",
            )}
          />
        ))}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{labels[Math.min(4, strength)]}</div>
    </div>
  );
}

function getPasswordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

function mapAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("auth/email-already-in-use")) {
    return "An account already exists for that email. Try logging in instead.";
  }
  if (message.includes("auth/weak-password")) return "Choose a stronger password.";
  if (message.includes("auth/invalid-email")) return "Enter a valid work email.";
  if (message.includes("popup")) return "Google sign-in was closed before it finished.";
  return message || "Could not create your account. Please try again.";
}
