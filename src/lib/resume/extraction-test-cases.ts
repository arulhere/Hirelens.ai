import { extractDeterministicContacts } from "./deterministic-extraction";
import { getNameCandidateLines } from "./name-candidates";
import { normalizeResumeText, assessTextQuality } from "./normalize-text";

export type ResumeExtractionTestCase = {
  name: string;
  text: string;
  expectedCandidateName: string | null;
  expectedManualReview: boolean;
  expectedEmail?: string | null;
  expectedPhone?: string | null;
};

export const resumeExtractionTestCases: ResumeExtractionTestCase[] = [
  {
    name: "standard one-column resume with name at first line",
    text: "Arul Raj P\narul@example.com\n+91 98765 43210\nSkills\nReact TypeScript",
    expectedCandidateName: "Arul Raj P",
    expectedManualReview: false,
    expectedEmail: "arul@example.com",
    expectedPhone: "+91 98765 43210",
  },
  {
    name: "two-column resume where text order is messy",
    text: "Skills\nReact\nArul Raj P\nExperience\narul@example.com",
    expectedCandidateName: "Arul Raj P",
    expectedManualReview: false,
    expectedEmail: "arul@example.com",
  },
  {
    name: "resume where college appears before name",
    text: "Karpagam Academy of Higher Education\nArul Raj P\narul@example.com",
    expectedCandidateName: "Arul Raj P",
    expectedManualReview: false,
  },
  {
    name: "LinkedIn username looks like a person name",
    text: "linkedin.com/in/arul-raj\nSoftware Engineer\narul@example.com",
    expectedCandidateName: null,
    expectedManualReview: true,
    expectedEmail: "arul@example.com",
  },
  {
    name: "project or company title at top",
    text: "Smart HireLens Project\nSoftware Engineer\nBlue Systems Pvt Ltd\nskills react",
    expectedCandidateName: null,
    expectedManualReview: true,
  },
  {
    name: "no visible name",
    text: "Professional Summary\nFrontend developer with React experience\nSkills\nReact TypeScript",
    expectedCandidateName: null,
    expectedManualReview: true,
  },
  {
    name: "email but no readable name",
    text: "Email: arul@example.com\nPhone: +91 98765 43210\nSkills\nReact",
    expectedCandidateName: null,
    expectedManualReview: true,
    expectedEmail: "arul@example.com",
  },
  {
    name: "OCR-scanned resume with broken order",
    text: "EDUCATION\nB Tech\nA R U L\nR A J\nP\narul@example.com",
    expectedCandidateName: null,
    expectedManualReview: true,
  },
  {
    name: "candidate name containing initials",
    text: "A. R. Kumar\nkumar@example.com\nExperience\nDeveloper",
    expectedCandidateName: "A. R. Kumar",
    expectedManualReview: false,
  },
  {
    name: "all caps candidate name",
    text: "ARUL RAJ P\narul@example.com\nSkills\nReact",
    expectedCandidateName: "ARUL RAJ P",
    expectedManualReview: false,
  },
  {
    name: "long multi-word name",
    text: "Sree Venkata Sai Arul Raj P\narul@example.com\nProjects\nPlatform",
    expectedCandidateName: "Sree Venkata Sai Arul Raj P",
    expectedManualReview: false,
  },
  {
    name: "invalid text extraction",
    text: "@@@@ #### $$$$ 1234 5678",
    expectedCandidateName: null,
    expectedManualReview: true,
  },
];

export function runResumeExtractionUnitChecks() {
  return resumeExtractionTestCases.map((testCase) => {
    const normalized = normalizeResumeText(testCase.text);
    const contacts = extractDeterministicContacts(normalized.normalizedText);
    const names = getNameCandidateLines(normalized.first12NonEmptyLines);
    const candidateName = names.safeCandidateLines[0]?.line ?? null;
    const textQuality = assessTextQuality(normalized.normalizedText, normalized.firstPageText);
    const needsManualReview = !candidateName;

    return {
      name: testCase.name,
      passed:
        candidateName === testCase.expectedCandidateName &&
        needsManualReview === testCase.expectedManualReview &&
        (testCase.expectedEmail === undefined || contacts.email.value === testCase.expectedEmail) &&
        (testCase.expectedPhone === undefined ||
          contacts.phone.evidence === testCase.expectedPhone),
      candidateName,
      needsManualReview,
      email: contacts.email.value,
      phoneEvidence: contacts.phone.evidence,
      textQuality,
    };
  });
}
