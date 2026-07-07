import type { Candidate, Job } from "./types";

type ProcessedResume = {
  name: string;
  candidateId?: string;
  publicUrl: string;
  storagePath: string;
  storageStatus: "uploaded" | "local";
  extractedText: string;
  embeddingDimensions: number;
  summary: string;
  skills: string[];
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  linkedin?: string | null;
  github?: string | null;
  portfolio?: string | null;
  location: string;
  experienceYears: number;
  education: string;
  companies: string[];
  targetRole: string;
  extractionMetadata?: Candidate["extractionMetadata"] & { needsManualReview?: boolean };
  extractedData?: Candidate["extractedData"];
  needsManualReview?: boolean;
};

export function createCandidateFromResume({
  resumeFileName,
  result,
  selectedJob,
  jobId,
  resumeMimeType,
  resumePreviewUrl,
}: {
  resumeFileName: string;
  result: ProcessedResume;
  selectedJob?: Job;
  jobId: string;
  resumeMimeType?: string;
  resumePreviewUrl?: string;
}): Candidate {
  const skills = result.skills.length ? result.skills : [];
  const score = 0;
  const name = result.candidateName || "Unverified Candidate";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return {
    id: result.candidateId ?? `c-${crypto.randomUUID()}`,
    name,
    email: result.email || "",
    phone: result.phone || "",
    avatarInitials: initials || "UP",
    roleApplied: selectedJob?.title ?? result.targetRole ?? "Uploaded Resume",
    jobId,
    matchScore: score,
    analysisStatus: "not_started",
    experienceYears: result.experienceYears,
    skills,
    education: result.education || "Parsed from resume",
    status: result.needsManualReview ? "reviewing" : "new",
    appliedDate: new Date().toISOString().slice(0, 10),
    lastUpdated: new Date().toISOString().slice(0, 10),
    resumeFileName,
    resumeMimeType,
    resumePreviewUrl,
    resumeStorageUrl: result.publicUrl,
    resumeStorageStatus: result.storageStatus,
    resumeExtractedText: result.extractedText,
    summary: result.summary,
    strengths: skills.slice(0, 3).map((skill) => `Resume mentions ${skill}`),
    gaps: selectedJob?.requiredSkills.filter((skill) => !skills.includes(skill)).slice(0, 3) ?? [],
    recommendedQuestions: skills
      .slice(0, 3)
      .map((skill) => `Walk me through your strongest project using ${skill}.`),
    experienceMatch: score,
    skillsMatch: score,
    educationMatch: 0,
    locationMatch: 0,
    recommendation: "No job match analysis has been run yet.",
    priority: "Standard",
    notes: [
      {
        id: `n${Date.now()}`,
        text:
          result.storageStatus === "uploaded"
            ? `Uploaded to Supabase at ${result.storagePath}. Voyage embedding dimensions: ${result.embeddingDimensions}.`
            : `Cloud sync is pending. Candidate analysis was completed with Voyage embedding dimensions: ${result.embeddingDimensions}.`,
        author: "HireLens AI",
        date: new Date().toLocaleString(),
      },
    ],
    location: result.location || selectedJob?.location || "Remote",
    previousCompanies: result.companies,
    extractionStatus: "confirmed",
    extractionMetadata: result.extractionMetadata
      ? {
          extractionMethod: result.extractionMetadata.extractionMethod,
          textQuality: result.extractionMetadata.textQuality,
          rawTextLength: result.extractionMetadata.rawTextLength,
          pageCount: result.extractionMetadata.pageCount,
          ocrConfidence: result.extractionMetadata.ocrConfidence,
          headerDetected: result.extractionMetadata.headerDetected,
          columnsDetected: result.extractionMetadata.columnsDetected,
        }
      : undefined,
    rawExtraction: result.extractedData,
    extractedData: result.extractedData,
    confirmedProfile: {
      candidateName: result.candidateName,
      email: result.email,
      phone: result.phone,
      linkedin: result.linkedin,
      github: result.github,
      portfolio: result.portfolio,
      skills,
      education: result.extractedData?.education ?? [],
      experience: result.extractedData?.experience ?? [],
      projects: result.extractedData?.projects ?? [],
      certifications: result.extractedData?.certifications ?? [],
    },
    recruiterConfirmedData: {
      candidateName: result.candidateName,
      email: result.email,
      phone: result.phone,
      linkedin: result.linkedin,
      github: result.github,
      portfolio: result.portfolio,
      skills,
      education: result.extractedData?.education ?? [],
      experience: result.extractedData?.experience ?? [],
      projects: result.extractedData?.projects ?? [],
    },
    needsManualReview: false,
    reviewedByUid: null,
    reviewedAt: new Date().toISOString(),
  };
}

export function updateJobAfterResumeUpload(jobs: Job[], jobId: string, score: number) {
  return jobs.map((job) =>
    job.id === jobId
      ? {
          ...job,
          applicants: job.applicants + 1,
          averageMatchScore: Math.round(
            (job.averageMatchScore * job.applicants + score) / (job.applicants + 1),
          ),
        }
      : job,
  );
}
