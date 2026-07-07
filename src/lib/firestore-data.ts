import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { Candidate, Job, TeamMember, ActivityEvent, CandidateMatch } from "@/lib/types";
import type { UserProfile } from "@/lib/user-profile";
import { isOnboardingComplete } from "@/lib/user-profile";

type LoadState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};

export function useAuthProfile() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setError(null);
      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", nextUser.uid));
        if (!cancelled) {
          setProfile(snapshot.exists() ? (snapshot.data() as UserProfile) : null);
          setLoading(false);
        }
      } catch (readError) {
        if (!cancelled) {
          setError(readError instanceof Error ? readError.message : "Could not load profile.");
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  return {
    user,
    profile,
    loading,
    error,
    onboardingComplete: isOnboardingComplete(profile),
  };
}

export function useProtectedProfile() {
  return useAuthProfile();
}

export function useFirestoreJobs(): LoadState<Job[]> {
  const { user } = useAuthProfile();
  const [state, setState] = useState<LoadState<Job[]>>({ data: [], loading: true, error: null });

  useEffect(() => {
    if (!user) {
      setState({ data: [], loading: false, error: null });
      return;
    }

    const q = query(collection(db, "jobs"), where("createdByUid", "==", user.uid));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const jobs = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as Job)
          .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
        setState({ data: jobs, loading: false, error: null });
      },
      (error) => setState({ data: [], loading: false, error: error.message }),
    );

    return () => unsub();
  }, [user]);

  return state;
}

export function useFirestoreCandidates(): LoadState<Candidate[]> {
  const { user } = useAuthProfile();
  const [state, setState] = useState<LoadState<Candidate[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!user) {
      setState({ data: [], loading: false, error: null });
      return;
    }

    const q = query(collection(db, "candidates"), where("uploadedByUid", "==", user.uid));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const candidates = snapshot.docs
          .map((item) => normalizeCandidateDoc(item.id, item.data()))
          .sort((a, b) => (b.lastUpdated ?? "").localeCompare(a.lastUpdated ?? ""));
        setState({ data: candidates, loading: false, error: null });
      },
      (error) => setState({ data: [], loading: false, error: error.message }),
    );

    return () => unsub();
  }, [user]);

  return state;
}

export function useFirestoreTeam(): LoadState<TeamMember[]> {
  const { profile } = useAuthProfile();
  const [state, setState] = useState<LoadState<TeamMember[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!profile?.organizationName) {
      setState({ data: [], loading: false, error: null });
      return;
    }

    const q = query(
      collection(db, "users"),
      where("organizationName", "==", profile.organizationName),
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setState({
          data: snapshot.docs.map((item) => {
            const user = item.data() as UserProfile;
            return {
              id: user.uid,
              name: user.fullName || user.email,
              email: user.email,
              role: displayRole(user.role),
              lastActive: user.updatedAt || user.createdAt,
              status: "Active",
              initials: initials(user.fullName || user.email),
            };
          }),
          loading: false,
          error: null,
        });
      },
      (error) => setState({ data: [], loading: false, error: error.message }),
    );

    return () => unsub();
  }, [profile?.organizationName]);

  return state;
}

export function useFirestoreActivity(): LoadState<ActivityEvent[]> {
  const { user } = useAuthProfile();
  const [state, setState] = useState<LoadState<ActivityEvent[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!user) {
      setState({ data: [], loading: false, error: null });
      return;
    }
    const q = query(collection(db, "activity"), where("actorUid", "==", user.uid));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const activity = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }) as ActivityEvent)
          .sort((a, b) => b.date.localeCompare(a.date));
        setState({ data: activity, loading: false, error: null });
      },
      (error) => setState({ data: [], loading: false, error: error.message }),
    );

    return () => unsub();
  }, [user]);

  return state;
}

export function useFirestoreCandidateMatches(jobId?: string): LoadState<CandidateMatch[]> {
  const { user } = useAuthProfile();
  const [state, setState] = useState<LoadState<CandidateMatch[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!user || !jobId) {
      setState({ data: [], loading: false, error: null });
      return;
    }
    const q = query(collection(db, "candidateMatches"), where("jobId", "==", jobId));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const matches = snapshot.docs.map(
          (item) => ({ id: item.id, ...item.data() }) as CandidateMatch,
        );
        setState({ data: matches, loading: false, error: null });
      },
      (error) => setState({ data: [], loading: false, error: error.message }),
    );
    return () => unsub();
  }, [jobId, user]);

  return state;
}

export async function saveJobToFirestore(job: Job) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to save jobs.");
  const ref = doc(collection(db, "jobs"));
  await setDoc(ref, {
    ...job,
    id: ref.id,
    createdByUid: user.uid,
    updatedAt: new Date().toISOString(),
  });
  await addActivity("job_created", job.title, `Created job: ${job.title}`);
  return ref.id;
}

export async function updateJobInFirestore(jobId: string, patch: Partial<Job>) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to update jobs.");
  await updateDoc(doc(db, "jobs", jobId), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function saveConfirmedCandidateToFirestore(candidate: Candidate) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to save candidates.");
  await setDoc(
    doc(db, "candidates", candidate.id),
    stripUndefined({
      ...candidate,
      uploadedByUid: user.uid,
      extractionStatus: "confirmed",
      needsManualReview: false,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true },
  );
  await addActivity("candidate_analyzed", candidate.name, `Confirmed candidate: ${candidate.name}`);
}

export async function updateCandidateInFirestore(candidateId: string, patch: Partial<Candidate>) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to update candidates.");
  await updateDoc(
    doc(db, "candidates", candidateId),
    stripUndefined({
      ...patch,
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    }),
  );
}

export async function addActivity(
  type: ActivityEvent["type"],
  target: string,
  description: string,
) {
  const user = auth.currentUser;
  if (!user) return;
  await addDoc(collection(db, "activity"), {
    type,
    actorUid: user.uid,
    actor: user.displayName || user.email || "User",
    target,
    date: new Date().toISOString(),
    description,
  });
}

export async function getCandidateById(candidateId: string) {
  const snapshot = await getDoc(doc(db, "candidates", candidateId));
  if (!snapshot.exists()) return null;
  return normalizeCandidateDoc(snapshot.id, snapshot.data());
}

export async function getJobById(jobId: string) {
  const snapshot = await getDoc(doc(db, "jobs", jobId));
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() } as Job;
}

export async function getCurrentUserToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");
  return user.getIdToken();
}

function normalizeCandidateDoc(id: string, data: Record<string, unknown>): Candidate {
  const confirmed = (data.confirmedProfile ?? data.recruiterConfirmedData) as
    Candidate["confirmedProfile"] | null | undefined;
  const extracted = (data.rawExtraction ?? data.extractedData) as
    Candidate["rawExtraction"] | undefined;
  const name = String(
    data.name ?? confirmed?.candidateName ?? extracted?.candidateName ?? "Name needs review",
  );
  const skills = confirmed?.skills ?? (data.skills as string[] | undefined) ?? [];

  return {
    id,
    name,
    email: String(data.email ?? confirmed?.email ?? extracted?.email ?? ""),
    phone: String(data.phone ?? confirmed?.phone ?? extracted?.phone ?? ""),
    avatarInitials: String(data.avatarInitials ?? initials(name)),
    roleApplied: String(data.roleApplied ?? "Uploaded Resume"),
    jobId: String(data.jobId ?? ""),
    matchScore: Number(data.matchScore ?? 0),
    experienceYears: Number(data.experienceYears ?? 0),
    skills,
    education: String(data.education ?? ""),
    status: normalizeStatus(data.status),
    appliedDate: String(data.appliedDate ?? data.createdAt ?? ""),
    lastUpdated: String(data.lastUpdated ?? data.updatedAt ?? data.createdAt ?? ""),
    resumeFileName: String(data.resumeFileName ?? data.originalFileName ?? ""),
    resumeMimeType: data.resumeMimeType as string | undefined,
    resumePreviewId: data.resumePreviewId as string | undefined,
    resumePreviewUrl: data.resumePreviewUrl as string | undefined,
    resumeStorageUrl: data.resumeStorageUrl as string | undefined,
    resumeStorageStatus: data.resumeStorageStatus as Candidate["resumeStorageStatus"],
    resumeExtractedText: data.resumeExtractedText as string | undefined,
    summary: String(data.summary ?? ""),
    strengths: (data.strengths as string[] | undefined) ?? [],
    gaps: (data.gaps as string[] | undefined) ?? [],
    recommendedQuestions: (data.recommendedQuestions as string[] | undefined) ?? [],
    experienceMatch: Number(data.experienceMatch ?? 0),
    skillsMatch: Number(data.skillsMatch ?? 0),
    educationMatch: Number(data.educationMatch ?? 0),
    locationMatch: Number(data.locationMatch ?? 0),
    recommendation: String(data.recommendation ?? ""),
    priority: (data.priority as Candidate["priority"]) ?? "Standard",
    notes: (data.notes as Candidate["notes"] | undefined) ?? [],
    location: String(data.location ?? ""),
    previousCompanies: (data.previousCompanies as string[] | undefined) ?? [],
    extractionStatus: data.extractionStatus as Candidate["extractionStatus"],
    extractionMetadata: data.extractionMetadata as Candidate["extractionMetadata"],
    extractedData: extracted,
    rawExtraction: extracted,
    confirmedProfile: confirmed ?? undefined,
    recruiterConfirmedData: confirmed ?? undefined,
    needsManualReview: Boolean(data.needsManualReview),
    reviewedByUid: data.reviewedByUid as string | null | undefined,
    reviewedAt: data.reviewedAt as string | null | undefined,
  };
}

export async function updateCandidateStatus(
  candidate: Pick<Candidate, "id" | "name" | "jobId">,
  status: Candidate["status"],
  jobTitle?: string,
) {
  await updateCandidateInFirestore(candidate.id, { status });
  const label = statusLabel(status).toLowerCase();
  const target = candidate.name || candidate.id;
  const suffix = jobTitle ? ` for ${jobTitle}` : "";
  await addActivity(
    status === "shortlisted"
      ? "candidate_shortlisted"
      : status === "rejected"
        ? "candidate_rejected"
        : "candidate_analyzed",
    target,
    `Candidate ${label}${suffix}`,
  );
}

export function statusLabel(status: Candidate["status"]) {
  const labels: Record<Candidate["status"], string> = {
    new: "New",
    reviewing: "Reviewing",
    shortlisted: "Shortlisted",
    rejected: "Rejected",
    hired: "Hired",
  };
  return labels[status];
}

function normalizeStatus(value: unknown): Candidate["status"] {
  const status = String(value ?? "")
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (status === "under_review" || status === "analyzed" || status === "interview")
    return "reviewing";
  if (status === "shortlisted") return "shortlisted";
  if (status === "rejected" || status === "archived") return "rejected";
  if (status === "hired") return "hired";
  return "new";
}

function displayRole(role: UserProfile["role"]): TeamMember["role"] {
  if (role === "admin") return "Admin";
  if (role === "hiring_manager") return "Hiring Manager";
  if (role === "viewer") return "Viewer";
  return "Recruiter";
}

function initials(value: string) {
  return value
    .split(/\s+|@/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)).filter((item) => item !== undefined) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)]),
    ) as T;
  }
  return value;
}
