import {
  extractDeterministicContacts,
  type DeterministicContacts,
} from "./deterministic-extraction";
import { getNameLineRejectionReason, normalizeCandidateName } from "./name-candidates";
import { getNonEmptyLines, type NormalizedResumeText } from "./normalize-text";
import type { ResumeExtractionSchema } from "./validate-extraction";

export type Confidence = "high" | "medium" | "low";

export const SKILL_DICTIONARY = [
  "Python",
  "C++",
  "C",
  "Java",
  "JavaScript",
  "TypeScript",
  "SQL",
  "HTML",
  "CSS",
  "React",
  "Next.js",
  "Node.js",
  "Express.js",
  "Tailwind CSS",
  "Streamlit",
  "Firebase",
  "Firestore",
  "MongoDB",
  "MySQL",
  "PostgreSQL",
  "Supabase",
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "TensorFlow",
  "PyTorch",
  "Pandas",
  "NumPy",
  "Scikit-learn",
  "Git",
  "GitHub",
  "Docker",
  "VS Code",
  "Figma",
  "Postman",
  "Vercel",
];

type SectionKey = "summary" | "skills" | "education" | "experience" | "projects" | "certifications";

export type ParsedSections = Partial<Record<SectionKey, string>> & { allHeadings: string[] };

const SECTION_PATTERNS: Array<[SectionKey, RegExp]> = [
  [
    "skills",
    /^(technical+l?\s+skills|key\s+skills|core\s+skills|programming\s+skills|tools\s*&\s*technologies|technologies|competencies|soft\s+skills|skills)$/i,
  ],
  [
    "education",
    /^(education|academic\s+background|academic\s+qualifications|educational\s+qualification|qualifications)$/i,
  ],
  [
    "experience",
    /^(experience|work\s+experience|professional\s+experience|internships?|employment\s+history|volunteer\s+experience)$/i,
  ],
  [
    "projects",
    /^(projects?|academic\s+projects?|personal\s+projects?|major\s+projects?|mini\s+projects?|project\s+experience)$/i,
  ],
  ["certifications", /^(certifications?|courses|achievements|training)$/i],
  ["summary", /^(summary|profile|career\s+objective|about\s+me|professional\s+summary)$/i],
];

export function parseSections(text: string): ParsedSections {
  const lines = getNonEmptyLines(text);
  const sections: ParsedSections = { allHeadings: [] };
  let current: SectionKey | null = null;
  const buffers: Partial<Record<SectionKey, string[]>> = {};

  for (const line of lines) {
    const heading = detectHeading(line);
    if (heading) {
      current = heading;
      sections.allHeadings.push(line);
      buffers[current] ??= [];
      continue;
    }
    if (current) buffers[current]?.push(line);
  }

  for (const key of Object.keys(buffers) as SectionKey[]) {
    sections[key] = (buffers[key] ?? []).join("\n").trim();
  }

  return sections;
}

export function buildDeterministicExtraction(
  readable: NormalizedResumeText,
): ResumeExtractionSchema {
  const text = readable.orderedText || readable.normalizedText;
  const contacts = extractDeterministicContacts(text);
  const sections = parseSections(text);
  const name = pickCandidateName(readable, sections);
  const skills = extractSkills(sections.skills || text, text);
  const education = extractEducation(sections.education || text, text);
  const experience = extractExperience(sections.experience || text);
  const projects = extractProjects(sections.projects || text);
  const warnings = buildWarnings(readable, sections, name.value);

  return {
    candidateName: name.value,
    candidateNameEvidence: name.evidence,
    candidateNameConfidence: name.confidence,
    email: contacts.email.value,
    emailEvidence: contacts.email.evidence,
    phone: contacts.phone.value,
    phoneEvidence: contacts.phone.evidence,
    linkedin: contacts.linkedin.value,
    linkedinEvidence: contacts.linkedin.evidence,
    github: contacts.github.value,
    githubEvidence: contacts.github.evidence,
    portfolio: contacts.portfolio.value,
    portfolioEvidence: contacts.portfolio.evidence,
    skills,
    education,
    experience,
    projects,
    certifications: extractCertifications(sections.certifications || ""),
    extractionWarnings: warnings,
    needsManualReview:
      name.confidence !== "high" ||
      readable.headerDetected === false ||
      readable.pageTexts.length === 0,
  };
}

export function mergeAiExtraction(
  base: ResumeExtractionSchema,
  ai: ResumeExtractionSchema,
  sourceText: string,
  sections: ParsedSections,
): ResumeExtractionSchema {
  return {
    ...base,
    candidateName: base.candidateName ?? supportedName(ai.candidateName, sourceText)?.value ?? null,
    candidateNameEvidence:
      base.candidateNameEvidence ?? supportedName(ai.candidateName, sourceText)?.evidence ?? null,
    candidateNameConfidence: base.candidateName ? base.candidateNameConfidence : "medium",
    skills: mergeByKey(base.skills, ai.skills ?? [], "name", (item) =>
      normalizeSkill(item.name, sections.skills || sourceText),
    ),
    education: mergeByEvidence(base.education, ai.education ?? [], sourceText),
    experience: mergeByEvidence(base.experience, ai.experience ?? [], sourceText),
    projects: mergeByEvidence(base.projects, ai.projects ?? [], sourceText),
    certifications: mergeByEvidence(base.certifications ?? [], ai.certifications ?? [], sourceText),
    extractionWarnings: Array.from(
      new Set([...(base.extractionWarnings ?? []), ...(ai.extractionWarnings ?? [])]),
    ),
    needsManualReview: base.needsManualReview || ai.needsManualReview,
  };
}

export function extractDeterministicResumeContacts(text: string): DeterministicContacts {
  return extractDeterministicContacts(text);
}

function detectHeading(line: string): SectionKey | null {
  const cleaned = line.replace(/[:\-–—]+$/g, "").trim();
  if (cleaned.length > 50) return null;
  return SECTION_PATTERNS.find(([, pattern]) => pattern.test(cleaned))?.[0] ?? null;
}

function pickCandidateName(readable: NormalizedResumeText, sections: ParsedSections) {
  const headerLines = getNonEmptyLines(readable.headerText);
  const firstLines = getNonEmptyLines(readable.firstPageText).slice(0, 20);
  const allLines = getNonEmptyLines(readable.orderedText || readable.normalizedText);
  const pools = [headerLines, firstLines, allLines.slice(0, 60)];

  for (let poolIndex = 0; poolIndex < pools.length; poolIndex += 1) {
    for (const line of pools[poolIndex]) {
      const supported = supportedName(line, readable.rawText || readable.normalizedText);
      if (supported) {
        return {
          ...supported,
          confidence: poolIndex === 0 ? ("high" as const) : ("medium" as const),
        };
      }
    }
  }

  const beforeContact = allLines.find((line) => {
    if (/@|\+?\d[\d\s().-]{7,}\d/.test(line)) return false;
    return !getNameLineRejectionReason(line);
  });

  if (beforeContact) {
    return {
      value: normalizeCandidateName(beforeContact),
      evidence: beforeContact,
      confidence: "medium" as const,
    };
  }

  return {
    value: null,
    evidence: null,
    confidence: "low" as const,
  };
}

function supportedName(name: string | null | undefined, sourceText: string) {
  if (!name) return null;
  const candidate = name.trim().replace(/\s+/g, " ");
  if (getNameLineRejectionReason(candidate)) return null;
  const line = getNonEmptyLines(sourceText).find(
    (sourceLine) => normalizeLoose(sourceLine) === normalizeLoose(candidate),
  );
  return {
    value: normalizeCandidateName(candidate),
    evidence: line ?? candidate,
  };
}

function extractSkills(sectionText: string, fullText: string) {
  const found = new Map<string, { name: string; confidence: Confidence; evidence: string }>();
  for (const skill of SKILL_DICTIONARY) {
    const evidence = findSkillEvidence(skill, sectionText) ?? findSkillEvidence(skill, fullText);
    if (!evidence) continue;
    found.set(skill.toLowerCase(), {
      name: skill,
      confidence: sectionText && findSkillEvidence(skill, sectionText) ? "high" : "medium",
      evidence,
    });
  }
  return Array.from(found.values());
}

function normalizeSkill(name: string | undefined, sourceText: string) {
  if (!name) return null;
  const skill = SKILL_DICTIONARY.find((item) => normalizeLoose(item) === normalizeLoose(name));
  const evidence = skill ? findSkillEvidence(skill, sourceText) : null;
  return skill && evidence ? { name: skill, confidence: "medium" as const, evidence } : null;
}

function findSkillEvidence(skill: string, text: string) {
  const lines = getNonEmptyLines(text);
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\+/g, "\\+");
  const pattern =
    skill === "C" ? /(^|[^A-Za-z+#])C([^A-Za-z+#]|$)/i : new RegExp(`\\b${escaped}\\b`, "i");
  return lines.find((line) => pattern.test(line)) ?? null;
}

function extractEducation(sectionText: string, fullText: string) {
  const source = sectionText.trim() ? sectionText : fullText;
  return getNonEmptyLines(source)
    .filter((line) =>
      /(B\.?\s?Tech|B\.?\s?E\.?|B\.?\s?Sc|BCA|MCA|M\.?\s?Tech|Diploma|HSC|SSLC|CGPA|percentage|university|college|institute|20\d{2}\s*[-–]\s*20\d{2})/i.test(
        line,
      ),
    )
    .slice(0, 6)
    .map((line) => ({
      institution:
        line
          .match(/(?:at|,)\s*([^,|]+(?:University|College|Institute|School)[^,|]*)/i)?.[1]
          ?.trim() ?? extractInstitution(line),
      degree:
        line.match(
          /\b(B\.?\s?Tech|B\.?\s?E\.?|B\.?\s?Sc|BCA|MCA|M\.?\s?Tech|Diploma|HSC|SSLC)\b/i,
        )?.[0] ?? null,
      field: line.match(/\b(?:in|of)\s+([A-Za-z ]{3,40})(?:,|\||-|$)/i)?.[1]?.trim() ?? null,
      startYear: line.match(/\b(20\d{2})\s*[-–]\s*20\d{2}\b/)?.[1] ?? null,
      endYear:
        line.match(/\b20\d{2}\s*[-–]\s*(20\d{2})\b/)?.[1] ??
        line.match(/\b(20\d{2})\b/)?.[1] ??
        null,
      score:
        line.match(/\b(?:CGPA|GPA)\s*[:-]?\s*\d+(?:\.\d+)?|\b\d{2,3}(?:\.\d+)?\s*%/i)?.[0] ?? null,
      confidence: sectionText.trim() ? ("high" as const) : ("medium" as const),
      evidence: line,
    }));
}

function extractInstitution(line: string) {
  return (
    line
      .match(/\b([A-Za-z][A-Za-z .&'-]+(?:University|College|Institute|School))\b/i)?.[1]
      ?.trim() ?? null
  );
}

function extractExperience(sectionText: string) {
  return getBlocks(sectionText)
    .filter((block) =>
      /(intern|internship|developer|freelance|trainee|volunteer|work experience|engineer)/i.test(
        block,
      ),
    )
    .slice(0, 6)
    .map((block) => ({
      company: block.match(/\b(?:at|@)\s+([A-Za-z0-9 .&'-]{2,60})/i)?.[1]?.trim() ?? null,
      role:
        block
          .match(
            /\b((?:Software|Web|AI|ML|Frontend|Backend|Full Stack)?\s*(?:Developer|Engineer|Intern|Trainee|Volunteer)[A-Za-z ]*)\b/i,
          )?.[1]
          ?.trim() ?? null,
      duration:
        block.match(
          /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+20\d{2}\s*[-–]\s*(?:Present|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+20\d{2}|20\d{2})|\b20\d{2}\s*[-–]\s*(?:Present|20\d{2})/i,
        )?.[0] ?? null,
      location:
        block.match(
          /\b(?:Chennai|Bengaluru|Bangalore|Hyderabad|Coimbatore|Remote|India)\b/i,
        )?.[0] ?? null,
      description: block,
      confidence: "medium" as const,
      evidence: block,
    }));
}

function extractProjects(sectionText: string) {
  return getBlocks(sectionText)
    .filter((block) => block.length > 12 && !detectHeading(block))
    .slice(0, 8)
    .map((block) => {
      const first = block.split(/[.\n:-]/)[0]?.trim() || null;
      return {
        name: first && first.length <= 80 ? first : null,
        description: block,
        technologies: extractSkills(block, block).map((skill) => skill.name),
        githubUrl: block.match(/\bhttps?:\/\/github\.com\/\S+|\bgithub\.com\/\S+/i)?.[0] ?? null,
        liveUrl: block.match(/\bhttps?:\/\/(?!github\.com)\S+|\bwww\.\S+/i)?.[0] ?? null,
        confidence: "medium" as const,
        evidence: block,
      };
    });
}

function extractCertifications(sectionText: string) {
  return getNonEmptyLines(sectionText)
    .slice(0, 8)
    .map((line) => ({
      name: line,
      issuer: null,
      year: line.match(/\b(20\d{2})\b/)?.[1] ?? null,
      confidence: "medium" as const,
      evidence: line,
    }));
}

function getBlocks(text: string) {
  const lines = getNonEmptyLines(text);
  if (!lines.length) return [];
  const blocks: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (/^[•\-*]/.test(line) && current.length) {
      blocks.push(current.join(" "));
      current = [line.replace(/^[•\-*]\s*/, "")];
    } else {
      current.push(line.replace(/^[•\-*]\s*/, ""));
    }
  }
  if (current.length) blocks.push(current.join(" "));
  return blocks.filter((block) => block.trim().length > 0);
}

function mergeByKey<T, U>(base: T[], ai: U[], key: keyof T, normalize: (item: U) => T | null) {
  const out = [...base];
  const seen = new Set(out.map((item) => normalizeLoose(String(item[key]))));
  for (const item of ai) {
    const normalized = normalize(item);
    if (!normalized) continue;
    const value = normalizeLoose(String(normalized[key]));
    if (seen.has(value)) continue;
    seen.add(value);
    out.push(normalized);
  }
  return out;
}

function mergeByEvidence<T extends { evidence: string; confidence?: Confidence }>(
  base: T[],
  ai: T[],
  sourceText: string,
) {
  const out = [...base];
  const seen = new Set(out.map((item) => normalizeLoose(item.evidence)));
  for (const item of ai) {
    const evidence = item.evidence || "";
    if (!evidence || seen.has(normalizeLoose(evidence))) continue;
    if (!containsLoose(sourceText, evidence)) continue;
    out.push({ ...item, confidence: item.confidence ?? "medium" });
  }
  return out;
}

function buildWarnings(
  readable: NormalizedResumeText,
  sections: ParsedSections,
  name: string | null,
) {
  const warnings: string[] = [];
  if (!name) warnings.push("candidate name needs recruiter review");
  if (!sections.skills) warnings.push("skills section was not clearly detected");
  if (!sections.education) warnings.push("education section was not clearly detected");
  if (!readable.headerDetected) warnings.push("resume header was not confidently detected");
  return warnings;
}

function normalizeLoose(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsLoose(haystack: string, needle: string) {
  return normalizeLoose(haystack).includes(normalizeLoose(needle));
}
