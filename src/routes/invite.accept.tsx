import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { onAuthStateChanged, type User } from "firebase/auth";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { auth, signInWithGoogle } from "@/lib/firebase";

export const Route = createFileRoute("/invite/accept")({
  head: () => ({
    meta: [{ title: "Accept invitation - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: AcceptInvitationPage,
});

function AcceptInvitationPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const token = useMemo(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("token") ?? "";
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoadingAuth(false);
    });

    return () => unsub();
  }, []);

  const acceptInvitation = useCallback(
    async (currentUser: User) => {
      setAccepting(true);
      setError(null);

      try {
        const idToken = await currentUser.getIdToken(true);
        const response = await fetch("/api/invitations/accept", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Could not accept invitation.");

        await currentUser.getIdToken(true);
        setAccepted(true);
        setTimeout(() => navigate({ to: "/dashboard" }), 700);
      } catch (acceptError) {
        setError(
          acceptError instanceof Error ? acceptError.message : "Could not accept invitation.",
        );
      } finally {
        setAccepting(false);
      }
    },
    [navigate, token],
  );

  useEffect(() => {
    if (!user || !token || accepting || accepted) return;
    acceptInvitation(user);
  }, [acceptInvitation, user, token, accepting, accepted]);

  const googleAuth = async () => {
    setError(null);
    await signInWithGoogle().catch((authError) => {
      setError(authError instanceof Error ? authError.message : "Google sign-in failed.");
    });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-5 py-10">
      <main className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-sm">
        <div className="text-xs font-medium uppercase tracking-wider text-primary">
          HireLens AI invitation
        </div>
        <h1 className="mt-3 text-2xl font-medium tracking-tight text-foreground">
          Join your hiring workspace
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Sign in with the invited email address to accept the invitation. The invite token stays
          private and the role is assigned securely on the server.
        </p>

        {!token && (
          <div className="mt-5 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            This invitation link is missing a token.
          </div>
        )}

        {loadingAuth && (
          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking sign-in status
          </div>
        )}

        {!loadingAuth && token && !user && (
          <div className="mt-6 grid gap-3">
            <Button onClick={googleAuth}>Sign in with Google</Button>
            <Button variant="outline" onClick={googleAuth}>
              Create account with Google
            </Button>
          </div>
        )}

        {!loadingAuth && token && user && !accepted && (
          <div className="mt-6 grid gap-3">
            <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
              Signed in as <span className="font-medium">{user.email}</span>
            </div>
            <Button onClick={() => acceptInvitation(user)} disabled={accepting}>
              {accepting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Accept invitation
            </Button>
          </div>
        )}

        {accepted && (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-primary">
            <CheckCircle2 className="h-4 w-4" />
            Invitation accepted. Redirecting to dashboard.
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-6 text-center text-sm text-muted-foreground">
          Need a different account?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Go to login
          </Link>
        </div>
      </main>
    </div>
  );
}
