import { randomBytes, createHash } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  assertAdmin,
  getAdminDb,
  getUserProfile,
  isResponseError,
  jsonError,
  verifyBearerToken,
} from "@/lib/firebase-admin";
import { getAppUrl, getInviteTemplateId, sendEmailJsTemplate } from "@/lib/email";
import { formatAppRole, isAppRole, ROLE_DESCRIPTIONS } from "@/lib/roles";

const inviteSchema = z.object({
  email: z.string().email().max(254),
  role: z.string(),
  optionalMessage: z.string().max(600).optional().nullable(),
});

const recentInvites = new Map<string, number>();

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function isRateLimited(key: string) {
  const now = Date.now();
  const last = recentInvites.get(key) ?? 0;
  if (now - last < 30_000) return true;
  recentInvites.set(key, now);
  return false;
}

function getInviteeName(email: string) {
  const local = email.split("@")[0] ?? "teammate";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getCorrelationId() {
  return `invite_${Date.now()}_${crypto.randomUUID()}`;
}

export const Route = createFileRoute("/api/invitations/create")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = getCorrelationId();
        try {
          const token = await verifyBearerToken(request);
          await assertAdmin(token);

          const body = await request.json().catch(() => null);
          const parsed = inviteSchema.safeParse(body);
          if (!parsed.success) return jsonError("Enter a valid invitee email and role.", 422);

          const inviteeEmail = parsed.data.email.trim().toLowerCase();
          const role = parsed.data.role;
          if (!isAppRole(role)) return jsonError("Invalid invitation role.", 422);

          const rateKey = `${token.uid}:${inviteeEmail}:${role}`;
          if (isRateLimited(rateKey)) {
            return jsonError("Please wait a moment before sending this invitation again.", 429);
          }

          const inviterProfile = await getUserProfile(token.uid);
          if (!inviterProfile) return jsonError("Inviter profile was not found.", 404);
          if (!inviterProfile.organizationName) {
            return jsonError("Finish onboarding before inviting teammates.", 422);
          }

          const existingMember = await getAdminDb()
            .collection("users")
            .where("organizationName", "==", inviterProfile.organizationName)
            .where("email", "==", inviteeEmail)
            .limit(1)
            .get();
          if (!existingMember.empty) {
            return jsonError("That person is already a member of this workspace.", 409);
          }

          const existingInvitations = await getAdminDb()
            .collection("invitations")
            .where("organizationName", "==", inviterProfile.organizationName)
            .where("email", "==", inviteeEmail)
            .where("status", "==", "pending")
            .limit(5)
            .get();
          const activeInvitation = existingInvitations.docs.find((item) => {
            const invite = item.data() as { expiresAt?: string; revokedAt?: string | null };
            return !invite.revokedAt && new Date(invite.expiresAt ?? 0).getTime() > Date.now();
          });
          if (activeInvitation) {
            return jsonError("A pending invitation already exists for this email.", 409);
          }

          const rawToken = randomBytes(32).toString("base64url");
          const tokenHash = sha256(rawToken);
          const now = new Date();
          const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000);
          const optionalMessage = parsed.data.optionalMessage?.trim() || null;

          const invitationRef = getAdminDb().collection("invitations").doc(tokenHash);
          await invitationRef.set({
            invitationId: tokenHash,
            email: inviteeEmail,
            role,
            organizationName: inviterProfile.organizationName,
            invitedByUid: token.uid,
            invitedByName: inviterProfile.fullName,
            optionalMessage,
            status: "pending",
            emailStatus: "queued",
            retryCount: 0,
            correlationId,
            createdAt: now.toISOString(),
            expiresAt: expiresAt.toISOString(),
            sentAt: null,
            failedAt: null,
            revokedAt: null,
            acceptedAt: null,
            provider: null,
            providerMessageId: null,
            lastEmailError: null,
            used: false,
            usedAt: null,
            tokenHash,
          });

          const inviteUrl = `${getAppUrl()}/invite/accept?token=${encodeURIComponent(rawToken)}`;
          let emailStatus: "sent" | "failed" = "failed";
          let providerMessageId: string | null = null;
          try {
            const inviteeName = getInviteeName(inviteeEmail);
            const providerResult = await sendEmailJsTemplate(getInviteTemplateId(), {
              to_email: inviteeEmail,
              to_name: inviteeName,
              recipient_email: inviteeEmail,
              email: inviteeEmail,
              logo_url: `${getAppUrl()}/branding/hirelens-logo.png`,
              brand_logo_url: `${getAppUrl()}/branding/hirelens-logo.png`,
              invitee_name: inviteeName,
              inviter_name: inviterProfile.fullName,
              from_name: inviterProfile.fullName,
              organization_name: inviterProfile.organizationName,
              workspace_name: inviterProfile.organizationName,
              role_name: formatAppRole(role),
              role_description: ROLE_DESCRIPTIONS[role],
              invite_url: inviteUrl,
              invite_link: inviteUrl,
              reply_to: token.email ?? inviterProfile.email,
              expires_at: expiresAt.toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              }),
              current_year: new Date().getFullYear().toString(),
            });

            emailStatus = "sent";
            providerMessageId = providerResult.providerMessageId;
            await invitationRef.set(
              {
                emailStatus,
                sentAt: new Date().toISOString(),
                provider: providerResult.provider,
                providerMessageId,
                lastEmailError: null,
              },
              { merge: true },
            );
          } catch (emailError) {
            const retryable =
              typeof emailError === "object" && emailError !== null && "retryable" in emailError
                ? Boolean((emailError as { retryable?: boolean }).retryable)
                : false;
            await invitationRef.delete().catch(() => undefined);
            console.error("invitation email failed", {
              correlationId,
              retryable,
              message: emailError instanceof Error ? emailError.message : "Unknown email error",
            });
            return Response.json(
              {
                success: false,
                error:
                  "Email provider did not confirm delivery. No pending invitation was kept, so you can try again.",
                emailStatus: "failed",
                correlationId,
              },
              { status: 502 },
            );
          }

          return Response.json({
            success: true,
            email: inviteeEmail,
            expiresAt: expiresAt.toISOString(),
            invitationId: tokenHash,
            emailStatus,
            providerMessageId,
            correlationId,
          });
        } catch (error) {
          if (isResponseError(error)) return error;
          console.error("invitation create failed", {
            correlationId,
            message: error instanceof Error ? error.message : "Unknown invitation error",
          });
          return jsonError("Could not send invitation right now.", 500);
        }
      },
    },
  },
});
