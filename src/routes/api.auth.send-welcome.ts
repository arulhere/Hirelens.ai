import { createFileRoute } from "@tanstack/react-router";
import {
  getAdminDb,
  getUserProfile,
  isResponseError,
  jsonError,
  verifyBearerToken,
} from "@/lib/firebase-admin";
import { getAppUrl, getWelcomeTemplateId, sendEmailJsTemplate } from "@/lib/email";

const recentWelcomeRequests = new Map<string, number>();

function getCorrelationId() {
  return `welcome_${Date.now()}_${crypto.randomUUID()}`;
}

export const Route = createFileRoute("/api/auth/send-welcome")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const correlationId = getCorrelationId();
        try {
          const token = await verifyBearerToken(request);
          const rateKey = token.uid;
          const lastRequest = recentWelcomeRequests.get(rateKey) ?? 0;
          if (Date.now() - lastRequest < 60_000) {
            return Response.json({
              success: true,
              skipped: true,
              rateLimited: true,
              correlationId,
            });
          }
          recentWelcomeRequests.set(rateKey, Date.now());

          const profile = await getUserProfile(token.uid);
          if (!profile) return jsonError("User profile was not found.", 404);
          if (profile.welcomeEmailSent || profile.welcomeEmailStatus === "sent") {
            return Response.json({ success: true, skipped: true, correlationId });
          }

          const now = new Date().toISOString();
          const userRef = getAdminDb().collection("users").doc(token.uid);
          await userRef.set(
            {
              welcomeEmailStatus: "queued",
              welcomeEmailCorrelationId: correlationId,
              welcomeEmailQueuedAt: now,
              updatedAt: now,
            },
            { merge: true },
          );

          const providerResult = await sendEmailJsTemplate(getWelcomeTemplateId(), {
            to_email: token.email ?? profile.email,
            logo_url: `${getAppUrl()}/branding/hirelens-logo.png`,
            brand_logo_url: `${getAppUrl()}/branding/hirelens-logo.png`,
            user_name: profile.fullName,
            organization_name: profile.organizationName,
            organization_role: profile.organizationRole,
            dashboard_url: `${getAppUrl()}/dashboard`,
            current_year: new Date().getFullYear().toString(),
          });

          const sentAt = new Date().toISOString();
          await userRef.set(
            {
              welcomeEmailSent: true,
              welcomeEmailSentAt: sentAt,
              welcomeEmailStatus: "sent",
              welcomeEmailProvider: providerResult.provider,
              welcomeEmailProviderMessageId: providerResult.providerMessageId,
              welcomeEmailCorrelationId: correlationId,
              welcomeEmailLastError: null,
              updatedAt: sentAt,
            },
            { merge: true },
          );

          return Response.json({ success: true, skipped: false, correlationId });
        } catch (error) {
          if (isResponseError(error)) return error;
          const token = await verifyBearerToken(request).catch(() => null);
          const retryable =
            typeof error === "object" && error !== null && "retryable" in error
              ? Boolean((error as { retryable?: boolean }).retryable)
              : false;
          if (token?.uid) {
            const failedAt = new Date().toISOString();
            await getAdminDb()
              .collection("users")
              .doc(token.uid)
              .set(
                {
                  welcomeEmailSent: false,
                  welcomeEmailStatus: retryable ? "retrying" : "failed",
                  welcomeEmailCorrelationId: correlationId,
                  welcomeEmailLastError: "Email provider failed to send the welcome email.",
                  welcomeEmailFailedAt: failedAt,
                  updatedAt: failedAt,
                },
                { merge: true },
              )
              .catch(() => undefined);
          }
          console.error("send-welcome failed", {
            correlationId,
            message: error instanceof Error ? error.message : "Unknown email error",
          });
          return Response.json(
            {
              success: false,
              error: "Welcome email could not be sent.",
              correlationId,
            },
            { status: 202 },
          );
        }
      },
    },
  },
});
