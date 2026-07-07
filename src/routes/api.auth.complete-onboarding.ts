import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getAdminDb,
  isResponseError,
  jsonError,
  setUserRoleClaim,
  verifyBearerToken,
} from "@/lib/firebase-admin";
import {
  cleanOnboardingInput,
  getMissingOnboardingFields,
  type UserProfile,
} from "@/lib/user-profile";

const onboardingSchema = z.object({
  fullName: z.string().min(1).max(120),
  phoneNumber: z.string().min(6).max(40),
  organizationName: z.string().min(1).max(160),
  organizationRole: z.string().min(1).max(80),
  organizationSize: z.string().min(1).max(40),
  hiringGoal: z.string().min(1).max(120),
});

export const Route = createFileRoute("/api/auth/complete-onboarding")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const token = await verifyBearerToken(request);
          const body = await request.json().catch(() => null);
          const parsed = onboardingSchema.safeParse(body);
          if (!parsed.success) return jsonError("Please complete all onboarding fields.", 422);

          const clean = cleanOnboardingInput(parsed.data);
          const missing = getMissingOnboardingFields(clean);
          if (missing.length) return jsonError(`Missing fields: ${missing.join(", ")}`, 422);

          const now = new Date().toISOString();
          const userRef = getAdminDb().collection("users").doc(token.uid);
          const existing = await userRef.get();
          const existingData = existing.exists ? (existing.data() as Partial<UserProfile>) : {};

          const profile: UserProfile = {
            uid: token.uid,
            email: token.email ?? existingData.email ?? "",
            fullName: clean.fullName,
            phoneNumber: clean.phoneNumber,
            organizationName: clean.organizationName,
            organizationRole: clean.organizationRole,
            organizationSize: clean.organizationSize,
            hiringGoal: clean.hiringGoal,
            role: existingData.role ?? "admin",
            onboardingCompleted: true,
            welcomeEmailSent: existingData.welcomeEmailSent ?? false,
            welcomeEmailSentAt: existingData.welcomeEmailSentAt ?? null,
            welcomeEmailStatus: existingData.welcomeEmailStatus ?? "pending",
            welcomeEmailQueuedAt: existingData.welcomeEmailQueuedAt ?? null,
            welcomeEmailFailedAt: existingData.welcomeEmailFailedAt ?? null,
            welcomeEmailCorrelationId: existingData.welcomeEmailCorrelationId ?? null,
            welcomeEmailProvider: existingData.welcomeEmailProvider ?? null,
            welcomeEmailProviderMessageId: existingData.welcomeEmailProviderMessageId ?? null,
            welcomeEmailLastError: existingData.welcomeEmailLastError ?? null,
            createdAt: existingData.createdAt ?? now,
            updatedAt: now,
          };

          await userRef.set(profile, { merge: true });
          await setUserRoleClaim(token.uid, profile.role);

          return Response.json({ success: true, profile });
        } catch (error) {
          if (isResponseError(error)) return error;
          console.error("complete-onboarding failed", error);
          return jsonError("Could not save onboarding right now.", 500);
        }
      },
    },
  },
});
