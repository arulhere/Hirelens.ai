import type { AppRole } from "./roles";

export const ORGANIZATION_ROLE_OPTIONS = [
  "Founder / Admin",
  "Recruiter",
  "Hiring Manager",
  "HR Team",
  "Student / Demo User",
] as const;

export const ORGANIZATION_SIZE_OPTIONS = [
  "Just me",
  "2-10 members",
  "11-50 members",
  "51-200 members",
  "200+ members",
] as const;

export const HIRING_GOAL_OPTIONS = [
  "Screen resumes faster",
  "Compare candidates",
  "Build a hiring pipeline",
  "Demo / explore HireLens",
  "Other",
] as const;

export type UserProfile = {
  uid: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  organizationName: string;
  organizationRole: string;
  organizationSize: string;
  hiringGoal: string;
  role: AppRole;
  onboardingCompleted: boolean;
  welcomeEmailSent: boolean;
  welcomeEmailSentAt: string | null;
  welcomeEmailStatus?: "pending" | "queued" | "sent" | "failed" | "retrying";
  welcomeEmailQueuedAt?: string | null;
  welcomeEmailFailedAt?: string | null;
  welcomeEmailCorrelationId?: string | null;
  welcomeEmailProvider?: string | null;
  welcomeEmailProviderMessageId?: string | null;
  welcomeEmailLastError?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OnboardingInput = {
  fullName: string;
  phoneNumber: string;
  organizationName: string;
  organizationRole: string;
  organizationSize: string;
  hiringGoal: string;
};

const REQUIRED_PROFILE_FIELDS = [
  "fullName",
  "phoneNumber",
  "organizationName",
  "organizationRole",
  "organizationSize",
  "hiringGoal",
] as const;

export function isOnboardingComplete(profile: Partial<UserProfile> | null | undefined) {
  if (!profile?.onboardingCompleted) return false;
  return REQUIRED_PROFILE_FIELDS.every((field) => {
    const value = profile[field];
    return typeof value === "string" && value.trim().length > 0;
  });
}

export function cleanOnboardingInput(input: Partial<OnboardingInput>) {
  return {
    fullName: input.fullName?.trim() ?? "",
    phoneNumber: input.phoneNumber?.trim() ?? "",
    organizationName: input.organizationName?.trim() ?? "",
    organizationRole: input.organizationRole?.trim() ?? "",
    organizationSize: input.organizationSize?.trim() ?? "",
    hiringGoal: input.hiringGoal?.trim() ?? "",
  };
}

export function getMissingOnboardingFields(input: Partial<OnboardingInput>) {
  const clean = cleanOnboardingInput(input);
  return REQUIRED_PROFILE_FIELDS.filter((field) => !clean[field]);
}
