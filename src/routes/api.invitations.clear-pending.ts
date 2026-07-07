import { createFileRoute } from "@tanstack/react-router";
import {
  assertAdmin,
  getAdminDb,
  getUserProfile,
  isResponseError,
  jsonError,
  verifyBearerToken,
} from "@/lib/firebase-admin";

export const Route = createFileRoute("/api/invitations/clear-pending")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const token = await verifyBearerToken(request);
          await assertAdmin(token);

          const profile = await getUserProfile(token.uid);
          if (!profile?.organizationName) {
            return jsonError("Finish onboarding before managing invitations.", 422);
          }

          const snapshot = await getAdminDb()
            .collection("invitations")
            .where("organizationName", "==", profile.organizationName)
            .where("status", "in", ["pending", "failed"])
            .limit(100)
            .get();

          const batch = getAdminDb().batch();
          snapshot.docs.forEach((doc) => batch.delete(doc.ref));
          if (!snapshot.empty) await batch.commit();

          return Response.json({ success: true, deleted: snapshot.size });
        } catch (error) {
          if (isResponseError(error)) return error;
          console.error("clear pending invitations failed", error);
          return jsonError("Could not clear pending invitations right now.", 500);
        }
      },
    },
  },
});
