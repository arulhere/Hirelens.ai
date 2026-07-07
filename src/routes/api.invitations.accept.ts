import { createHash } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getAdminDb,
  isResponseError,
  jsonError,
  setUserRoleClaim,
  verifyBearerToken,
} from "@/lib/firebase-admin";
import { formatAppRole, isAppRole, type AppRole } from "@/lib/roles";
import type { UserProfile } from "@/lib/user-profile";

const acceptSchema = z.object({
  token: z.string().min(20).max(300),
});

type InvitationDoc = {
  email: string;
  role: AppRole;
  organizationName: string;
  invitedByUid: string;
  invitedByName: string;
  optionalMessage: string | null;
  createdAt: string;
  expiresAt: string;
  used: boolean;
  usedAt: string | null;
  status?: "pending" | "accepted" | "expired" | "revoked";
  revokedAt?: string | null;
  tokenHash: string;
};

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function displayNameFromEmail(email: string) {
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export const Route = createFileRoute("/api/invitations/accept")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authToken = await verifyBearerToken(request);
          const body = await request.json().catch(() => null);
          const parsed = acceptSchema.safeParse(body);
          if (!parsed.success) return jsonError("Invalid invitation token.", 422);

          const tokenHash = sha256(parsed.data.token);
          const invitationRef = getAdminDb().collection("invitations").doc(tokenHash);
          const userRef = getAdminDb().collection("users").doc(authToken.uid);
          const signedInEmail = (authToken.email ?? "").trim().toLowerCase();
          if (!signedInEmail) return jsonError("Signed-in account does not have an email.", 403);

          const result = await getAdminDb().runTransaction(async (transaction) => {
            const invitationSnapshot = await transaction.get(invitationRef);
            if (!invitationSnapshot.exists) {
              throw new Error("INVITE_NOT_FOUND");
            }

            const invitation = invitationSnapshot.data() as InvitationDoc;
            if (invitation.status === "revoked" || invitation.revokedAt)
              throw new Error("INVITE_REVOKED");
            if (invitation.used) throw new Error("INVITE_USED");
            if (new Date(invitation.expiresAt).getTime() <= Date.now()) {
              transaction.update(invitationRef, { status: "expired" });
              throw new Error("INVITE_EXPIRED");
            }
            if (signedInEmail !== invitation.email.trim().toLowerCase()) {
              throw new Error("INVITE_EMAIL_MISMATCH");
            }
            if (!isAppRole(invitation.role)) throw new Error("INVITE_INVALID_ROLE");

            const userSnapshot = await transaction.get(userRef);
            const existingProfile = userSnapshot.exists
              ? (userSnapshot.data() as Partial<UserProfile>)
              : null;
            const now = new Date().toISOString();
            const fullName =
              existingProfile?.fullName ||
              authToken.name ||
              displayNameFromEmail(signedInEmail) ||
              "Hiring teammate";
            const profile: UserProfile = {
              uid: authToken.uid,
              email: signedInEmail,
              fullName,
              phoneNumber: existingProfile?.phoneNumber ?? "",
              organizationName: invitation.organizationName,
              organizationRole: formatAppRole(invitation.role),
              organizationSize: existingProfile?.organizationSize ?? "2-10 members",
              hiringGoal: existingProfile?.hiringGoal ?? "Build a hiring pipeline",
              role: invitation.role,
              onboardingCompleted: true,
              welcomeEmailSent: existingProfile?.welcomeEmailSent ?? false,
              welcomeEmailSentAt: existingProfile?.welcomeEmailSentAt ?? null,
              createdAt: existingProfile?.createdAt ?? now,
              updatedAt: now,
            };

            transaction.set(userRef, profile, { merge: true });
            transaction.update(invitationRef, {
              used: true,
              usedAt: now,
              status: "accepted",
              acceptedAt: now,
            });

            return { role: invitation.role, profile };
          });

          await setUserRoleClaim(authToken.uid, result.role);

          return Response.json({ success: true, role: result.role, profile: result.profile });
        } catch (error) {
          if (isResponseError(error)) return error;
          const message = error instanceof Error ? error.message : "";
          if (message === "INVITE_NOT_FOUND") return jsonError("Invitation was not found.", 404);
          if (message === "INVITE_USED") return jsonError("Invitation has already been used.", 409);
          if (message === "INVITE_EXPIRED") return jsonError("Invitation has expired.", 410);
          if (message === "INVITE_REVOKED") return jsonError("Invitation has been revoked.", 410);
          if (message === "INVITE_EMAIL_MISMATCH") {
            return jsonError("Please sign in with the invited email address.", 403);
          }
          if (message === "INVITE_INVALID_ROLE")
            return jsonError("Invitation role is invalid.", 422);
          console.error("invitation accept failed", message || error);
          return jsonError("Could not accept invitation right now.", 500);
        }
      },
    },
  },
});
