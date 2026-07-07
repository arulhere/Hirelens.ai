import type { DeterministicContacts } from "./deterministic-extraction";
import { getNameLineRejectionReason, type NameCandidateLine } from "./name-candidates";

export type ResumeExtractionSchema = {
  candidateName: string | null;
  candidateNameEvidence: string | null;
  candidateNameConfidence: "high" | "medium" | "low";
  email: string | null;
  emailEvidence: string | null;
  phone: string | null;
  phoneEvidence: string | null;
  linkedin: string | null;
  linkedinEvidence: string | null;
  github: string | null;
  githubEvidence: string | null;
  portfolio?: string | null;
  portfolioEvidence?: string | null;
  skills: Array<{ name: string; confidence: "high" | "medium" | "low"; evidence: string }>;
  education: Array<{
    institution: string | null;
    degree: string | null;
    field?: string | null;
    startYear?: string | null;
    endYear?: string | null;
    year?: string | null;
    score?: string | null;
    confidence?: "high" | "medium" | "low";
    evidence: string;
  }>;
  experience: Array<{
    company: string | null;
    role: string | null;
    duration: string | null;
    location?: string | null;
    description?: string | null;
    confidence?: "high" | "medium" | "low";
    evidence: string;
  }>;
  projects: Array<{
    name: string | null;
    description: string | null;
    technologies: string[];
    githubUrl?: string | null;
    liveUrl?: string | null;
    confidence?: "high" | "medium" | "low";
    evidence: string;
  }>;
  certifications?: Array<{
    name: string | null;
    issuer?: string | null;
    year?: string | null;
    confidence?: "high" | "medium" | "low";
    evidence: string;
  }>;
  extractionWarnings: string[];
  needsManualReview: boolean;
};

export function validateResumeExtraction({
  extraction,
  rawText,
  first12NonEmptyLines,
  safeCandidateLines,
  deterministicContacts,
}: {
  extraction: ResumeExtractionSchema;
  rawText: string;
  first12NonEmptyLines: string[];
  safeCandidateLines: NameCandidateLine[];
  deterministicContacts: DeterministicContacts;
}) {
  const validationWarnings: string[] = [];
  const validatedExtraction: ResumeExtractionSchema = {
    ...extraction,
    skills: validateEvidenceItems(extraction.skills, rawText, "skill", validationWarnings),
    education: validateEvidenceItems(
      extraction.education,
      rawText,
      "education",
      validationWarnings,
    ),
    experience: validateEvidenceItems(
      extraction.experience,
      rawText,
      "experience",
      validationWarnings,
    ),
    projects: validateEvidenceItems(extraction.projects, rawText, "project", validationWarnings),
    certifications: validateEvidenceItems(
      extraction.certifications ?? [],
      rawText,
      "certification",
      validationWarnings,
    ),
    extractionWarnings: [...(extraction.extractionWarnings ?? [])],
  };

  const approvedNames = new Set([
    ...first12NonEmptyLines,
    ...safeCandidateLines.map((candidate) => candidate.line),
  ]);
  const name = extraction.candidateName?.trim() || null;
  const evidence = extraction.candidateNameEvidence?.trim() || null;
  const nameRejection = !name
    ? "candidate name missing"
    : name.length < 3 || name.length > 70
      ? "candidate name length outside 3-70 characters"
      : getNameLineRejectionReason(name)
        ? `candidate name rejected: ${getNameLineRejectionReason(name)}`
        : !hasLooseMatch(rawText, evidence || name) &&
            !Array.from(approvedNames).some((line) => hasLooseMatch(line, name))
          ? "candidate name source support was not found"
          : evidence && !hasLooseMatch(rawText, evidence)
            ? "candidate name evidence was normalized from source text"
            : null;

  if (
    nameRejection &&
    nameRejection !== "candidate name evidence was normalized from source text"
  ) {
    validatedExtraction.candidateName = null;
    validatedExtraction.candidateNameEvidence = null;
    validatedExtraction.candidateNameConfidence = "low";
    validatedExtraction.needsManualReview = true;
    validationWarnings.push(nameRejection);
  } else if (nameRejection) {
    validatedExtraction.candidateNameConfidence = "medium";
    validationWarnings.push(nameRejection);
  }

  validatedExtraction.email = validateContact(
    extraction.email,
    extraction.emailEvidence,
    deterministicContacts.email.value,
    rawText,
    "email",
    validationWarnings,
  );
  validatedExtraction.emailEvidence = validatedExtraction.email ? extraction.emailEvidence : null;
  validatedExtraction.phone = validateContact(
    extraction.phone,
    extraction.phoneEvidence,
    deterministicContacts.phone.value,
    rawText,
    "phone",
    validationWarnings,
  );
  validatedExtraction.phoneEvidence = validatedExtraction.phone ? extraction.phoneEvidence : null;
  validatedExtraction.linkedin = validateUrl(
    extraction.linkedin,
    rawText,
    "linkedin",
    validationWarnings,
  );
  validatedExtraction.linkedinEvidence = validatedExtraction.linkedin
    ? extraction.linkedinEvidence
    : null;
  validatedExtraction.github = validateUrl(
    extraction.github,
    rawText,
    "github",
    validationWarnings,
  );
  validatedExtraction.githubEvidence = validatedExtraction.github
    ? extraction.githubEvidence
    : null;
  validatedExtraction.portfolio = validateUrl(
    extraction.portfolio ?? null,
    rawText,
    "portfolio",
    validationWarnings,
  );
  validatedExtraction.portfolioEvidence = validatedExtraction.portfolio
    ? (extraction.portfolioEvidence ?? null)
    : null;
  validatedExtraction.extractionWarnings = [
    ...validatedExtraction.extractionWarnings,
    ...validationWarnings,
  ];

  const needsManualReview =
    validatedExtraction.needsManualReview ||
    !validatedExtraction.candidateName ||
    validatedExtraction.candidateNameConfidence === "low" ||
    validationWarnings.some((warning) => /low confidence|missing|not found/i.test(warning));

  return { validatedExtraction, validationWarnings, needsManualReview };
}

function validateContact(
  value: string | null,
  evidence: string | null,
  deterministicValue: string | null,
  rawText: string,
  label: string,
  warnings: string[],
) {
  if (!value) return null;
  if (deterministicValue && value === deterministicValue) return value;
  if (evidence && hasLooseMatch(rawText, evidence)) return value;
  warnings.push(`${label} dropped because source evidence was not found`);
  return null;
}

function validateUrl(value: string | null, rawText: string, label: string, warnings: string[]) {
  if (!value) return null;
  const withoutProtocol = value.replace(/^https?:\/\//i, "");
  if (hasLooseMatch(rawText, value) || hasLooseMatch(rawText, withoutProtocol)) return value;
  warnings.push(`${label} URL dropped because it was not found in source text`);
  return null;
}

function validateEvidenceItems<
  T extends { evidence: string; confidence?: "high" | "medium" | "low" },
>(items: T[] | undefined, rawText: string, label: string, warnings: string[]) {
  return (items ?? [])
    .map((item) => {
      if (item.evidence && hasLooseMatch(rawText, item.evidence)) {
        return { ...item, confidence: item.confidence ?? "medium" };
      }
      warnings.push(`${label} item kept for review because exact evidence was missing`);
      return { ...item, confidence: "low" as const };
    })
    .filter((item) => item.evidence || item.confidence !== "low");
}

function hasLooseMatch(haystack: string, needle: string) {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9+#.]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const normalizedNeedle = normalize(needle);
  if (!normalizedNeedle) return false;
  return normalize(haystack).includes(normalizedNeedle);
}
