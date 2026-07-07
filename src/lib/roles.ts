export const APP_ROLES = ["admin", "recruiter", "hiring_manager", "viewer"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  recruiter: "Recruiter",
  hiring_manager: "Hiring Manager",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  admin: "Manage team members, jobs, resumes, permissions, and workspace settings.",
  recruiter: "Upload resumes, create job roles, compare candidates, and shortlist applicants.",
  hiring_manager: "Review shortlisted candidates and make hiring decisions.",
  viewer: "View hiring insights and candidate information with read-only access.",
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && APP_ROLES.includes(value as AppRole);
}

export function formatAppRole(role: AppRole) {
  return ROLE_LABELS[role];
}
