export type CandidateStatus = "new" | "reviewing" | "shortlisted" | "rejected" | "hired";

export type JobStatus = "Draft" | "Open" | "Paused" | "Closed" | "Archived";

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarInitials: string;
  roleApplied: string;
  jobId: string;
  matchScore: number;
  analysisStatus?: "not_started" | "processing" | "succeeded" | "failed";
  experienceYears: number;
  experience?: string;
  skills: string[];
  education: string;
  status: CandidateStatus;
  appliedDate: string;
  lastUpdated: string;
  resumeFileName: string;
  resumeMimeType?: string;
  resumePreviewId?: string;
  resumePreviewUrl?: string;
  resumeStorageUrl?: string;
  resumeStorageStatus?: "uploaded" | "local";
  resumeExtractedText?: string;
  summary: string;
  strengths: string[];
  gaps: string[];
  recommendedQuestions: string[];
  experienceMatch: number;
  skillsMatch: number;
  educationMatch: number;
  locationMatch: number;
  recommendation: string;
  priority: "High Priority" | "Strong Match" | "Review Soon" | "Standard";
  notes: { id: string; text: string; author: string; date: string }[];
  location: string;
  previousCompanies: string[];
  extractionStatus?: "processing" | "needs_review" | "confirmed" | "failed";
  extractionMetadata?: {
    extractionMethod: "pdf_text" | "ocr" | "hybrid";
    textQuality: "high" | "medium" | "low";
    rawTextLength?: number;
    pageCount: number | null;
    ocrConfidence?: number | null;
    headerDetected?: boolean;
    columnsDetected?: number | null;
  };
  rawExtraction?: ExtractedResumeProfile;
  extractedData?: ExtractedResumeProfile;
  confirmedProfile?: ConfirmedCandidateProfile;
  recruiterConfirmedData?: ConfirmedCandidateProfile;
  needsManualReview?: boolean;
  reviewedByUid?: string | null;
  reviewedAt?: string | null;
}

export interface ExtractedResumeProfile {
  candidateName: string | null;
  candidateNameEvidence: string | null;
  candidateNameConfidence: "high" | "medium" | "low";
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  github: string | null;
  portfolio: string | null;
  skills: unknown[];
  education: unknown[];
  experience: unknown[];
  projects: unknown[];
  certifications?: unknown[];
  extractionWarnings: string[];
}

export interface ConfirmedCandidateProfile {
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  linkedin?: string | null;
  github?: string | null;
  portfolio?: string | null;
  skills: string[];
  education: unknown[];
  experience: unknown[];
  projects: unknown[];
  certifications?: unknown[];
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: "Full-time" | "Part-time" | "Contract" | "Internship";
  experienceLevel: string;
  status: JobStatus;
  applicants: number;
  shortlisted: number;
  averageMatchScore: number;
  createdAt: string;
  deadline: string;
  requiredSkills: string[];
  preferredSkills: string[];
  description: string;
  hiringManager: string;
}

export interface CandidateMatch {
  id: string;
  candidateId: string;
  jobId: string;
  organizationId?: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  relevantExperience: string[];
  relevantProjects: string[];
  strengths: string[];
  gaps: string[];
  explanation: string;
  analysisStatus: "processing" | "succeeded" | "failed";
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Recruiter" | "Hiring Manager" | "Viewer";
  lastActive: string;
  status: "Active" | "Invited" | "Suspended";
  initials: string;
}

export interface ActivityEvent {
  id: string;
  type:
    | "resume_uploaded"
    | "candidate_analyzed"
    | "candidate_shortlisted"
    | "candidate_rejected"
    | "job_created"
    | "job_archived"
    | "member_invited"
    | "note_added"
    | "shortlist_exported";
  actor: string;
  target: string;
  date: string;
  description: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  date: string;
  read: boolean;
  type: "analysis" | "candidate" | "job" | "team";
}

export interface PricingPlan {
  id: string;
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
}

export interface Resource {
  id: string;
  title: string;
  category: string;
  readTime: string;
  excerpt: string;
  date: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  initials: string;
}
