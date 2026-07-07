import { cert, getApps, initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { AppRole } from "./roles";
import { isAppRole } from "./roles";
import type { UserProfile } from "./user-profile";

type ServiceAccountJson = {
  project_id?: string;
  projectId?: string;
  client_email?: string;
  clientEmail?: string;
  private_key?: string;
  privateKey?: string;
};

function getProjectId() {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GCLOUD_PROJECT ||
    "hackathon-f20dc"
  );
}

function normalizePrivateKey(privateKey: string) {
  return privateKey.replace(/\\n/g, "\n");
}

function parseServiceAccountJson(value: string) {
  let candidate = value.trim();

  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (
      (candidate.startsWith('"') && candidate.endsWith('"')) ||
      (candidate.startsWith("'") && candidate.endsWith("'"))
    ) {
      candidate = candidate.slice(1, -1);
    }

    try {
      const parsed = JSON.parse(candidate) as ServiceAccountJson | string;
      if (typeof parsed === "string") {
        candidate = parsed;
        continue;
      }
      return parsed;
    } catch {
      candidate = candidate.replace(/\\+"/g, '"');
    }
  }

  const softened = candidate
    .replace(/\\+"/g, '"')
    .replace(/\\"/g, '"')
    .replace(/^["']|["']$/g, "");
  const projectId = softened.match(/"project_id"\s*:\s*"([^"]+)"/)?.[1];
  const clientEmail = softened.match(/"client_email"\s*:\s*"([^"]+)"/)?.[1];
  const privateKey = softened.match(/"private_key"\s*:\s*"([\s\S]+)"\s*}$/)?.[1];

  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.");
}

function getCredentialConfig() {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64;
  if (serviceAccountBase64) {
    const parsed = JSON.parse(
      Buffer.from(serviceAccountBase64, "base64").toString("utf8"),
    ) as ServiceAccountJson;
    return {
      projectId: parsed.project_id ?? parsed.projectId ?? getProjectId(),
      clientEmail: parsed.client_email ?? parsed.clientEmail,
      privateKey: normalizePrivateKey(parsed.private_key ?? parsed.privateKey ?? ""),
    };
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    const parsed = parseServiceAccountJson(serviceAccountJson);
    return {
      projectId: parsed.project_id ?? parsed.projectId ?? getProjectId(),
      clientEmail: parsed.client_email ?? parsed.clientEmail,
      privateKey: normalizePrivateKey(parsed.private_key ?? parsed.privateKey ?? ""),
    };
  }

  return {
    projectId: getProjectId(),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
  };
}

function getAdminApp() {
  if (getApps().length) return getApps()[0];

  const credential = getCredentialConfig();
  if (credential.clientEmail && credential.privateKey) {
    return initializeApp({
      credential: cert({
        projectId: credential.projectId,
        clientEmail: credential.clientEmail,
        privateKey: normalizePrivateKey(credential.privateKey),
      }),
      projectId: credential.projectId,
    });
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId: credential.projectId,
  });
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}

export async function verifyBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new Response(JSON.stringify({ error: "Missing Authorization bearer token." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return getAdminAuth().verifyIdToken(match[1]);
}

export async function getUserProfile(uid: string) {
  const snapshot = await getAdminDb().collection("users").doc(uid).get();
  if (!snapshot.exists) return null;
  return snapshot.data() as UserProfile;
}

export function getRoleFromToken(token: DecodedIdToken): AppRole | null {
  return isAppRole(token.role) ? token.role : null;
}

export async function assertAdmin(token: DecodedIdToken) {
  const claimsRole = getRoleFromToken(token);
  if (claimsRole === "admin") return;

  const profile = await getUserProfile(token.uid);
  if (profile?.role === "admin") return;

  throw new Response(JSON.stringify({ error: "Admin access is required." }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}

export async function setUserRoleClaim(uid: string, role: AppRole) {
  const currentUser = await getAdminAuth().getUser(uid);
  await getAdminAuth().setCustomUserClaims(uid, {
    ...(currentUser.customClaims ?? {}),
    role,
  });
}

export function isResponseError(error: unknown): error is Response {
  return error instanceof Response;
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
