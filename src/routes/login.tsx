import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { toast } from "sonner";
import { auth, getPostAuthRedirect, signInWithEmail, signInWithGoogle } from "@/lib/firebase";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in - HireLens AI" },
      { name: "description", content: "Sign in to your HireLens AI workspace." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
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

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading("email");
    try {
      await signInWithEmail(email.trim(), password, remember);
      const user = auth.currentUser;
      const redirectTo = user ? await getPostAuthRedirect(user) : "/onboarding";
      toast.success("Signed in", { description: "Welcome back." });
      navigate({ to: redirectTo, replace: true });
    } catch (loginError) {
      setError(mapAuthError(loginError));
    } finally {
      setLoading(null);
    }
  };

  const googleLogin = async () => {
    setError(null);
    setLoading("google");
    try {
      const user = await signInWithGoogle();
      const currentUser = auth.currentUser;
      const redirectTo = currentUser ? await getPostAuthRedirect(currentUser) : "/onboarding";
      toast.success("Signed in with Google", {
        description: `Welcome back, ${user.name.split(" ")[0]}.`,
      });
      navigate({ to: redirectTo, replace: true });
    } catch (googleError) {
      setError(mapAuthError(googleError));
    } finally {
      setLoading(null);
    }
  };

  return (
    <AuthFrame>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
        className="w-full rounded-3xl border border-border bg-card/85 p-8 shadow-2xl shadow-black/5 backdrop-blur-xl md:p-10"
      >
        <div className="font-mono-tag text-cobalt">SIGN IN / 01</div>
        <h1 className="text-display mt-3 text-4xl leading-tight md:text-5xl">Welcome back.</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Sign in to your HireLens workspace and pick up where you left off.
        </p>

        <button
          type="button"
          onClick={googleLogin}
          disabled={loading !== null}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-border bg-background px-5 py-3 text-sm font-medium transition hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading === "google" ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
          Continue with Google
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
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            className="w-full rounded-full border border-border bg-background px-5 py-3 font-mono text-sm outline-none transition focus:border-cobalt"
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              autoComplete="current-password"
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

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 accent-cobalt"
              />
              Remember me
            </label>
            <Link
              to="/forgot-password"
              className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-cobalt"
            >
              Forgot password?
            </Link>
          </div>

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
            {loading === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          New to HireLens?{" "}
          <Link to="/signup" className="text-foreground underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </motion.div>
    </AuthFrame>
  );
}

function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { top: "8%", left: "6%", size: 180 },
          { top: "70%", left: "80%", size: 220 },
        ].map((flower, index) => (
          <motion.img
            key={index}
            src="/branding/hirelens-flower.png"
            alt=""
            style={{
              position: "absolute",
              top: flower.top,
              left: flower.left,
              width: flower.size,
              height: flower.size,
              opacity: 0.075,
            }}
            animate={{ y: [0, -14, 0, 10, 0], rotate: [0, 10, -6, 4, 0] }}
            transition={{ duration: 14 + index * 2, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </div>
      <div className="bg-grid mask-fade-y absolute inset-0 opacity-40" />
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
      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-96px)] max-w-md place-items-center px-6 pb-16">
        {children}
      </main>
    </div>
  );
}

function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.6 16.1 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35 26.7 36 24 36c-5.2 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.2 5.2C41.5 35.5 44 30.2 44 24c0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}

function mapAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) {
    return "That email or password does not look right.";
  }
  if (message.includes("auth/user-not-found")) return "No account exists for that email.";
  if (message.includes("auth/too-many-requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (message.includes("popup")) return "Google sign-in was closed before it finished.";
  return message || "Sign in failed. Please try again.";
}
