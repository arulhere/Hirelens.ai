export type NameCandidateLine = {
  line: string;
  lineIndex: number;
};

export type RejectedNameLine = NameCandidateLine & {
  reason: string;
};

export type NameCandidateResult = {
  safeCandidateLines: NameCandidateLine[];
  rejectedLines: RejectedNameLine[];
};

const BLOCKED_TERMS = [
  "university",
  "college",
  "institute",
  "school",
  "company",
  "objective",
  "summary",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "developer",
  "engineer",
  "intern",
  "manager",
  "resume",
  "curriculum vitae",
  "email",
  "phone",
  "address",
  "portfolio",
  "linkedin",
  "github",
  "technical",
  "technologies",
];

const SECTION_HEADINGS =
  /^(profile|contact|about|professional summary|career objective|work experience|technical skills|technicall skills|academic projects|certifications?|education|experience|projects|skills|soft skills|summary)$/i;

export function getNameCandidateLines(first12NonEmptyLines: string[]): NameCandidateResult {
  const safeCandidateLines: NameCandidateLine[] = [];
  const rejectedLines: RejectedNameLine[] = [];

  first12NonEmptyLines.forEach((line, lineIndex) => {
    const reason = getNameLineRejectionReason(line);
    if (reason) {
      rejectedLines.push({ line, lineIndex, reason });
      return;
    }

    safeCandidateLines.push({ line, lineIndex });
  });

  return { safeCandidateLines, rejectedLines };
}

export function getNameLineRejectionReason(line: string) {
  const value = line.trim();
  const lower = value.toLowerCase();

  if (!value) return "empty line";
  if (value.length < 3 || value.length > 60) return "outside name length range";
  if (/@/.test(value)) return "contains email marker";
  if (/https?:|www\.|\.com\b/i.test(value)) return "contains URL marker";
  if (/(^|\s)@\w+/.test(value)) return "contains social handle";
  if ((value.match(/\d/g) ?? []).length > 2) return "contains too many digits";
  if (SECTION_HEADINGS.test(value)) return "section heading";

  const blocked = BLOCKED_TERMS.find((term) => lower.includes(term));
  if (blocked) {
    if (["university", "college", "institute", "school"].includes(blocked)) {
      return "contains blocked institution term";
    }
    return `contains blocked term: ${blocked}`;
  }

  if (!/^[A-Za-z][A-Za-z.' -]*[A-Za-z.]$/.test(value)) return "not a personal-name shaped line";

  const words = value.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 5) return "unexpected name word count";
  if (words.some((word) => word.length === 1 && !/^[A-Za-z]\.?$/.test(word))) {
    return "contains unsupported one-letter token";
  }

  return null;
}

export function normalizeCandidateName(line: string) {
  return line
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((part) =>
      /^[A-Za-z]\.?$/.test(part)
        ? part.replace(".", "").toUpperCase() + (part.endsWith(".") ? "." : "")
        : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
    )
    .join(" ");
}
