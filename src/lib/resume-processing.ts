import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import {
  assessTextQuality,
  isPoorTextExtraction,
  normalizeResumeText,
  type ExtractionMethod,
  type TextQuality,
} from "@/lib/resume/normalize-text";
import { getNameCandidateLines } from "@/lib/resume/name-candidates";
import {
  extractDeterministicContacts,
  type DeterministicContacts,
} from "@/lib/resume/deterministic-extraction";
import {
  validateResumeExtraction,
  type ResumeExtractionSchema,
} from "@/lib/resume/validate-extraction";
import {
  buildDeterministicExtraction,
  mergeAiExtraction,
  parseSections,
} from "@/lib/resume/structured-extraction";

const BUCKET = "resumes";

export const RESUME_EXTRACTION_SYSTEM_PROMPT = `You are a strict resume information extraction system.

Extract only information explicitly written in the supplied resume text and approved evidence fields.

Never guess, infer, complete, or fabricate missing information.

Candidate name rules:
- You may choose candidateName only from approvedCandidateNameLines.
- candidateName must exactly match one approved candidate-name source line.
- candidateNameEvidence must exactly equal the source line used.
- Never derive a candidate name from email, URL, filename, LinkedIn username, GitHub username, college, university, company, project, role, or section heading.
- If there is no clear personal name, candidateName must be null.
- If confidence is not high, needsManualReview must be true.

All other field rules:
- Every extracted value must have evidence copied exactly from the resume text.
- If a value is not explicitly present, return null.
- Do not use generic assumptions.
- Do not convert a skill, organization, job title, or project into a person name.
- Preserve uncertainty through extractionWarnings.
- Output JSON only and follow the supplied schema exactly.`;

type VoyageEmbeddingResponse = {
  data?: Array<{ embedding?: number[] }>;
};

type GroqJsonResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

export type ExtractionMetadata = {
  extractionMethod: ExtractionMethod;
  textQuality: TextQuality;
  rawTextLength: number;
  pageCount: number | null;
  ocrConfidence: number | null;
  headerDetected: boolean;
  columnsDetected: 1 | 2 | null;
  needsManualReview: boolean;
};

export type UploadResult = {
  candidateId: string;
  name: string;
  size: number;
  storagePath: string;
  publicUrl: string;
  storageStatus: "uploaded" | "local";
  storageError?: string;
  extractedText: string;
  rawText: string;
  orderedText: string;
  firstPageText: string;
  headerText: string;
  leftColumnText: string;
  rightColumnText: string;
  first20NonEmptyLines: string[];
  first12NonEmptyLines: string[];
  pageTexts: string[];
  extractionMetadata: ExtractionMetadata;
  deterministicContacts: DeterministicContacts;
  approvedCandidateNameLines: Array<{ line: string; lineIndex: number }>;
  rejectedCandidateNameLines: Array<{ line: string; lineIndex: number; reason: string }>;
  extractedData: ResumeExtractionSchema;
  validationWarnings: string[];
  needsManualReview: boolean;
  extractionStatus: "needs_review" | "failed";
  embeddingDimensions: number;
  summary: string;
  skills: string[];
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  github: string | null;
  portfolio: string | null;
  location: string;
  experienceYears: number;
  education: string;
  companies: string[];
  targetRole: string;
};

const emptyExtraction: ResumeExtractionSchema = {
  candidateName: null,
  candidateNameEvidence: null,
  candidateNameConfidence: "low",
  email: null,
  emailEvidence: null,
  phone: null,
  phoneEvidence: null,
  linkedin: null,
  linkedinEvidence: null,
  github: null,
  githubEvidence: null,
  portfolio: null,
  portfolioEvidence: null,
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
  extractionWarnings: [],
  needsManualReview: true,
};

function getAdminSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured.");
  }

  const urlRef = getSupabaseRefFromUrl(url);
  const keyRef = getSupabaseRefFromJwt(key);

  if (urlRef && keyRef && urlRef !== keyRef) {
    throw new Error(
      `Supabase URL and service-role key do not match. URL project ref is "${urlRef}", key project ref is "${keyRef}".`,
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getSupabaseRefFromUrl(url: string) {
  try {
    return new URL(url).hostname.split(".")[0];
  } catch {
    return "";
  }
}

function getSupabaseRefFromJwt(jwt: string) {
  try {
    const [, payload] = jwt.split(".");
    if (!payload) return "";

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const decoded = JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as { ref?: string };
    return decoded.ref ?? "";
  } catch {
    return "";
  }
}

async function ensureBucket() {
  const supabase = getAdminSupabase();
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();

  if (listError) throw listError;

  if (!buckets?.some((bucket) => bucket.name === BUCKET)) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
      ],
    });

    if (error) throw error;
  }

  return supabase;
}

function toNodeBuffer(arrayBuffer: ArrayBuffer) {
  return Buffer.from(new Uint8Array(arrayBuffer));
}

async function extractReadableText(file: File, buffer: Buffer, forceOcr = false) {
  const lowerName = file.name.toLowerCase();
  let direct = { text: "", pageTexts: [] as string[], pageCount: null as number | null };

  if (!forceOcr) {
    direct = await extractDirectText(file, buffer);
  }

  const directNormalized = normalizeResumeText(direct.text, direct.pageTexts);
  const directQuality = assessTextQuality(
    directNormalized.normalizedText,
    directNormalized.firstPageText,
  );
  const shouldUseOcr =
    forceOcr ||
    ((file.type === "application/pdf" || lowerName.endsWith(".pdf")) &&
      isPoorTextExtraction(directNormalized.normalizedText, directNormalized.firstPageText));

  if (!shouldUseOcr) {
    return {
      ...directNormalized,
      extractionMethod: "pdf_text" as const,
      textQuality: directQuality,
      pageCount: direct.pageCount ?? (directNormalized.pageTexts.length || null),
      ocrConfidence: null,
    };
  }

  const ocr = await extractWithOcrFallback(file, buffer);
  if (!ocr.text.trim()) {
    return {
      ...directNormalized,
      extractionMethod: "pdf_text" as const,
      textQuality: directQuality,
      pageCount: direct.pageCount ?? (directNormalized.pageTexts.length || null),
      ocrConfidence: null,
    };
  }

  const ocrNormalized = normalizeResumeText(ocr.text, ocr.pageTexts);
  const ocrQuality = assessTextQuality(ocrNormalized.normalizedText, ocrNormalized.firstPageText);
  const useHybrid = directNormalized.normalizedText.trim().length > 0;

  return {
    ...ocrNormalized,
    extractionMethod: useHybrid ? ("hybrid" as const) : ("ocr" as const),
    textQuality: ocrQuality,
    pageCount: ocr.pageCount ?? direct.pageCount ?? (ocrNormalized.pageTexts.length || null),
    ocrConfidence: ocr.ocrConfidence,
  };
}

async function extractDirectText(file: File, buffer: Buffer) {
  const lowerName = file.name.toLowerCase();

  if (file.type === "application/pdf" || lowerName.endsWith(".pdf")) {
    const coordinateText = await extractPdfTextWithCoordinates(buffer);
    if (coordinateText.text.trim()) return coordinateText;

    try {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      await parser.destroy();
      const text = result.text?.trim() ?? "";
      return {
        text,
        pageTexts: text
          .split(/\f+/)
          .map((page) => page.trim())
          .filter(Boolean),
        pageCount: result.total ?? null,
      };
    } catch {
      return { text: "", pageTexts: [], pageCount: null };
    }
  }

  if (
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    lowerName.endsWith(".docx")
  ) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value.trim(),
      pageTexts: [result.value.trim()].filter(Boolean),
      pageCount: null,
    };
  }

  if (file.type.startsWith("text/") || lowerName.endsWith(".txt")) {
    const text = buffer.toString("utf8").trim();
    return { text, pageTexts: [text].filter(Boolean), pageCount: null };
  }

  return { text: "", pageTexts: [], pageCount: null };
}

async function extractPdfTextWithCoordinates(buffer: Buffer) {
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "";
    const documentTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });
    const pdf = await documentTask.promise;
    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const items = content.items
        .map((item) => {
          const textItem = item as {
            str?: string;
            transform?: number[];
            width?: number;
            height?: number;
          };
          const text = textItem.str?.replace(/\s+/g, " ").trim() ?? "";
          const transform = textItem.transform ?? [];
          return {
            text,
            x: Number(transform[4] ?? 0),
            y: viewport.height - Number(transform[5] ?? 0),
            width: Number(textItem.width ?? 0),
            height: Number(textItem.height ?? 0),
          };
        })
        .filter((item) => item.text);

      const lines = groupCoordinateItems(items);
      pageTexts.push(lines.join("\n"));
    }

    await pdf.destroy();
    return {
      text: pageTexts.join("\n\n").trim(),
      pageTexts,
      pageCount: pdf.numPages,
    };
  } catch {
    return { text: "", pageTexts: [] as string[], pageCount: null as number | null };
  }
}

function groupCoordinateItems(
  items: Array<{ text: string; x: number; y: number; width: number; height: number }>,
) {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: Array<typeof items> = [];
  const tolerance = 4;

  for (const item of sorted) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - item.y) <= tolerance);
    if (row) row.push(item);
    else rows.push([item]);
  }

  return rows.map((row) => {
    const ordered = row.sort((a, b) => a.x - b.x);
    return ordered
      .map((item, index) => {
        const previous = ordered[index - 1];
        if (!previous) return item.text;
        const gap = item.x - (previous.x + previous.width);
        return `${gap > 24 ? "    " : " "}${item.text}`;
      })
      .join("")
      .trim();
  });
}

async function extractWithOcrFallback(file: File, buffer: Buffer) {
  const endpoint = process.env.RESUME_OCR_ENDPOINT;
  const apiKey = process.env.RESUME_OCR_API_KEY;

  if (!endpoint) {
    return {
      text: "",
      pageTexts: [] as string[],
      pageCount: null as number | null,
      ocrConfidence: null as number | null,
    };
  }

  const formData = new FormData();
  const blobPart = new Uint8Array(buffer.byteLength);
  blobPart.set(buffer);
  formData.set("file", new Blob([blobPart], { type: file.type || "application/pdf" }), file.name);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
    body: formData,
  });

  if (!response.ok) {
    return { text: "", pageTexts: [], pageCount: null, ocrConfidence: null };
  }

  const payload = (await response.json()) as {
    text?: string;
    rawText?: string;
    pageTexts?: string[];
    pages?: Array<{ text?: string }>;
    pageCount?: number;
    confidence?: number;
    ocrConfidence?: number;
  };
  const pageTexts =
    payload.pageTexts ?? payload.pages?.map((page) => page.text ?? "").filter(Boolean) ?? [];
  const text = payload.text ?? payload.rawText ?? pageTexts.join("\n\n");

  return {
    text: text.trim(),
    pageTexts,
    pageCount: payload.pageCount ?? (pageTexts.length || null),
    ocrConfidence: payload.ocrConfidence ?? payload.confidence ?? null,
  };
}

async function embedWithVoyage(text: string) {
  const apiKey = process.env.VOYAGE_API_KEY;

  if (!apiKey || !text.trim()) return 0;

  const response = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "voyage-3.5-lite",
      input: [text.slice(0, 12000)],
      input_type: "document",
    }),
  });

  if (!response.ok) {
    throw new Error(`Voyage embedding failed: ${response.status}`);
  }

  const payload = (await response.json()) as VoyageEmbeddingResponse;
  return payload.data?.[0]?.embedding?.length ?? 0;
}

function extractJsonObject(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? text.match(/\{[\s\S]*\}/)?.[0] ?? "";
  return candidate ? JSON.parse(candidate) : {};
}

async function parseResumeWithGroq(input: {
  normalizedText: string;
  headerText: string;
  sections: ReturnType<typeof parseSections>;
  first20NonEmptyLines: string[];
  approvedCandidateNameLines: Array<{ line: string; lineIndex: number }>;
  deterministicContacts: DeterministicContacts;
}): Promise<ResumeExtractionSchema> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || !input.normalizedText.trim()) {
    return {
      ...emptyExtraction,
      email: input.deterministicContacts.email.value,
      emailEvidence: input.deterministicContacts.email.evidence,
      phone: input.deterministicContacts.phone.value,
      phoneEvidence: input.deterministicContacts.phone.evidence,
      linkedin: input.deterministicContacts.linkedin.value,
      linkedinEvidence: input.deterministicContacts.linkedin.evidence,
      github: input.deterministicContacts.github.value,
      githubEvidence: input.deterministicContacts.github.evidence,
      portfolio: input.deterministicContacts.portfolio.value,
      portfolioEvidence: input.deterministicContacts.portfolio.evidence,
      extractionWarnings: ["LLM extraction skipped because GROQ_API_KEY is not configured."],
    };
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        max_completion_tokens: 1800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: RESUME_EXTRACTION_SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              approvedCandidateNameLines: input.approvedCandidateNameLines,
              headerText: input.headerText,
              first20NonEmptyLines: input.first20NonEmptyLines,
              sections: input.sections,
              deterministicContacts: input.deterministicContacts,
              normalizedResumeText: input.normalizedText.slice(0, 16000),
              outputSchema: emptyExtraction,
            }),
          },
        ],
      }),
    });

    if (!response.ok) {
      return {
        ...emptyExtraction,
        extractionWarnings: [`LLM extraction failed: ${response.status}`],
      };
    }

    const payload = (await response.json()) as GroqJsonResponse;
    const parsed = extractJsonObject(
      payload.choices?.[0]?.message?.content ?? "",
    ) as Partial<ResumeExtractionSchema>;

    return {
      ...emptyExtraction,
      ...parsed,
      candidateName: parsed.candidateName?.trim() || null,
      candidateNameEvidence: parsed.candidateNameEvidence?.trim() || null,
      candidateNameConfidence: parsed.candidateNameConfidence ?? "low",
      email: parsed.email ?? input.deterministicContacts.email.value,
      emailEvidence: parsed.emailEvidence ?? input.deterministicContacts.email.evidence,
      phone: parsed.phone ?? input.deterministicContacts.phone.value,
      phoneEvidence: parsed.phoneEvidence ?? input.deterministicContacts.phone.evidence,
      linkedin: parsed.linkedin ?? input.deterministicContacts.linkedin.value,
      linkedinEvidence: parsed.linkedinEvidence ?? input.deterministicContacts.linkedin.evidence,
      github: parsed.github ?? input.deterministicContacts.github.value,
      githubEvidence: parsed.githubEvidence ?? input.deterministicContacts.github.evidence,
      portfolio: parsed.portfolio ?? input.deterministicContacts.portfolio.value,
      portfolioEvidence: parsed.portfolioEvidence ?? input.deterministicContacts.portfolio.evidence,
      skills: parsed.skills ?? [],
      education: parsed.education ?? [],
      experience: parsed.experience ?? [],
      projects: parsed.projects ?? [],
      certifications: parsed.certifications ?? [],
      extractionWarnings: parsed.extractionWarnings ?? [],
      needsManualReview: parsed.needsManualReview ?? true,
    };
  } catch (error) {
    return {
      ...emptyExtraction,
      extractionWarnings: [error instanceof Error ? error.message : "LLM extraction failed."],
    };
  }
}

function summarizeExtraction(extraction: ResumeExtractionSchema) {
  const parts = [
    extraction.candidateName,
    extraction.experience[0]?.role,
    extraction.skills.length
      ? `skills: ${extraction.skills
          .slice(0, 6)
          .map((skill) => skill.name)
          .join(", ")}`
      : "",
  ].filter(Boolean);

  if (parts.length) return parts.join(" · ");
  return "Resume extracted for recruiter review. Confirm candidate details before matching.";
}

function inferExperienceYears(experience: ResumeExtractionSchema["experience"]) {
  const text = experience.map((item) => item.duration ?? "").join(" ");
  const years = Array.from(text.matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)/gi))
    .map((match) => Number(match[1]))
    .filter((value) => Number.isFinite(value));
  return years.length ? Math.round(Math.max(...years)) : 0;
}

async function saveDraftToFirestore(result: UploadResult, jobId: string, uploadedByUid: string) {
  try {
    const now = new Date().toISOString();
    const extractedProfile = toConfirmedProfile(result.extractedData);
    const candidateName = result.extractedData.candidateName || "Name needs review";
    await getAdminDb()
      .collection("candidates")
      .doc(result.candidateId)
      .set(
        {
          originalFileName: result.name,
          uploadedByUid,
          createdAt: now,
          updatedAt: now,
          jobId,
          organizationId: uploadedByUid,
          name: candidateName,
          email: result.extractedData.email ?? "",
          phone: result.extractedData.phone ?? "",
          skills: result.extractedData.skills.map((skill) => skill.name),
          education:
            result.extractedData.education
              .map((item) =>
                [item.degree, item.field, item.institution, item.endYear ?? item.year]
                  .filter(Boolean)
                  .join(", "),
              )
              .filter(Boolean)[0] ?? "",
          status: result.needsManualReview ? "reviewing" : "new",
          extractionStatus: result.needsManualReview ? "needs_review" : "confirmed",
          extractionMetadata: {
            extractionMethod: result.extractionMetadata.extractionMethod,
            textQuality: result.extractionMetadata.textQuality,
            headerDetected: result.extractionMetadata.headerDetected,
            columnsDetected: result.extractionMetadata.columnsDetected,
            pageCount: result.extractionMetadata.pageCount,
          },
          rawExtraction: result.extractedData,
          extractedData: result.extractedData,
          confirmedProfile: extractedProfile,
          recruiterConfirmedData: extractedProfile,
          needsManualReview: result.needsManualReview,
          reviewedByUid: null,
          reviewedAt: null,
          resumeFileName: result.name,
          storagePath: result.storagePath,
          resumeStorageUrl: result.publicUrl,
          resumeStorageStatus: result.storageStatus,
          resumeExtractedText: result.extractedText,
          first20Lines: result.first20NonEmptyLines,
          headerText: result.headerText,
          summary: result.summary,
          roleApplied: result.targetRole || "Uploaded Resume",
          matchScore: 0,
          analysisStatus: "not_started",
          experienceYears: result.experienceYears,
          previousCompanies: result.companies,
          strengths: result.skills.slice(0, 3).map((skill) => `Resume mentions ${skill}`),
          gaps: [],
          recommendation: "No job match analysis has been run yet.",
          priority: "Standard",
          appliedDate: now.slice(0, 10),
          lastUpdated: now,
        },
        { merge: true },
      );
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("Firestore draft save skipped:", error instanceof Error ? error.message : error);
    }
  }
}

function toConfirmedProfile(extraction: ResumeExtractionSchema) {
  return {
    candidateName: extraction.candidateName,
    email: extraction.email,
    phone: extraction.phone,
    linkedin: extraction.linkedin,
    github: extraction.github,
    portfolio: extraction.portfolio ?? null,
    skills: extraction.skills.map((skill) => skill.name),
    education: extraction.education,
    experience: extraction.experience,
    projects: extraction.projects,
    certifications: extraction.certifications ?? [],
  };
}

function logExtractionDebug(result: UploadResult) {
  if (process.env.NODE_ENV === "production") return;

  console.info("Resume extraction debug", {
    extractionMethod: result.extractionMetadata.extractionMethod,
    textQuality: result.extractionMetadata.textQuality,
    first12Lines: result.first12NonEmptyLines.map(redactContact),
    safeCandidateLines: result.approvedCandidateNameLines,
    candidateNameChosen: result.extractedData.candidateName,
    candidateNameEvidence: result.extractedData.candidateNameEvidence,
    confidence: result.extractedData.candidateNameConfidence,
    validationWarnings: result.validationWarnings,
    needsManualReview: result.needsManualReview,
  });
}

function redactContact(line: string) {
  return line
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]");
}

export const uploadAndProcessResume = createServerFn({ method: "POST", strict: false })
  .validator((data: unknown) => data as FormData)
  .handler(async ({ data }) => {
    if (!(data instanceof FormData)) {
      throw new Error("Expected resume upload form data.");
    }

    const file = data.get("file");
    const jobId = z.string().min(1).parse(data.get("jobId"));
    const forceOcr = data.get("forceOcr") === "true";
    const authToken = z.string().min(10).parse(data.get("authToken"));
    const decodedToken = await getAdminAuth().verifyIdToken(authToken);

    if (!(file instanceof File)) {
      throw new Error("Please attach a resume file.");
    }

    const candidateId = `c-${crypto.randomUUID()}`;
    const safeFileName = file.name.replace(/[^A-Za-z0-9._-]/g, "_");
    const buffer = toNodeBuffer(await file.arrayBuffer());
    let storagePath = `${jobId}/${Date.now()}-${safeFileName}`;
    let publicUrl = "";
    let storageStatus: UploadResult["storageStatus"] = "uploaded";
    let storageError: string | undefined;

    const readable = await extractReadableText(file, buffer, forceOcr);
    const deterministicContacts = extractDeterministicContacts(readable.normalizedText);
    const sections = parseSections(readable.orderedText || readable.normalizedText);
    const candidateLines = getNameCandidateLines([
      ...readable.headerText.split(/\n+/).filter(Boolean),
      ...readable.first20NonEmptyLines,
    ]);
    const deterministicExtraction = buildDeterministicExtraction(readable);
    const llmExtraction = await parseResumeWithGroq({
      normalizedText: readable.normalizedText,
      headerText: readable.headerText,
      sections,
      first20NonEmptyLines: readable.first20NonEmptyLines,
      approvedCandidateNameLines: candidateLines.safeCandidateLines,
      deterministicContacts,
    });
    const mergedExtraction = mergeAiExtraction(
      deterministicExtraction,
      llmExtraction,
      readable.rawText || readable.normalizedText,
      sections,
    );
    const validation = validateResumeExtraction({
      extraction: mergedExtraction,
      rawText: readable.rawText || readable.normalizedText,
      first12NonEmptyLines: readable.first12NonEmptyLines,
      safeCandidateLines: candidateLines.safeCandidateLines,
      deterministicContacts,
    });
    const extractedData = validation.validatedExtraction;
    const needsManualReview =
      validation.needsManualReview ||
      readable.textQuality === "low" ||
      candidateLines.safeCandidateLines.length === 0;
    const extractionMetadata: ExtractionMetadata = {
      extractionMethod: readable.extractionMethod,
      textQuality: readable.textQuality,
      rawTextLength: readable.rawText.length,
      pageCount: readable.pageCount,
      ocrConfidence: readable.ocrConfidence,
      headerDetected: readable.headerDetected,
      columnsDetected: readable.columnsDetected,
      needsManualReview,
    };
    const embeddingDimensions = await embedWithVoyage(readable.normalizedText);

    try {
      const supabase = await ensureBucket();
      const { error } = await supabase.storage.from(BUCKET).upload(storagePath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: true,
      });

      if (error) throw error;

      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(storagePath, 60 * 60 * 24 * 7);
      publicUrl = signed?.signedUrl ?? "";
    } catch (error) {
      storageStatus = "local";
      storagePath = `local-analysis/${jobId}/${safeFileName}`;
      storageError = error instanceof Error ? error.message : "Supabase upload failed.";
    }

    const result: UploadResult = {
      candidateId,
      name: file.name,
      size: file.size,
      storagePath,
      publicUrl,
      storageStatus,
      storageError,
      extractedText: readable.normalizedText,
      rawText: readable.rawText,
      orderedText: readable.orderedText,
      firstPageText: readable.firstPageText,
      headerText: readable.headerText,
      leftColumnText: readable.leftColumnText,
      rightColumnText: readable.rightColumnText,
      first20NonEmptyLines: readable.first20NonEmptyLines,
      first12NonEmptyLines: readable.first12NonEmptyLines,
      pageTexts: readable.pageTexts,
      extractionMetadata,
      deterministicContacts,
      approvedCandidateNameLines: candidateLines.safeCandidateLines,
      rejectedCandidateNameLines: candidateLines.rejectedLines,
      extractedData,
      validationWarnings: validation.validationWarnings,
      needsManualReview,
      extractionStatus: "needs_review",
      embeddingDimensions,
      summary: summarizeExtraction(extractedData),
      skills: extractedData.skills.map((skill) => skill.name).filter(Boolean),
      candidateName: extractedData.candidateName,
      email: extractedData.email,
      phone: extractedData.phone,
      linkedin: extractedData.linkedin,
      github: extractedData.github,
      portfolio: extractedData.portfolio ?? null,
      location: "",
      experienceYears: inferExperienceYears(extractedData.experience),
      education:
        extractedData.education.map((item) =>
          [item.degree, item.institution, item.year].filter(Boolean).join(", "),
        )[0] ?? "",
      companies: extractedData.experience
        .map((item) => item.company)
        .filter((value): value is string => Boolean(value)),
      targetRole: extractedData.experience.find((item) => item.role)?.role ?? "",
    };

    logExtractionDebug(result);
    await saveDraftToFirestore(result, jobId, decodedToken.uid);

    return result;
  });

export const confirmCandidateExtraction = createServerFn({ method: "POST" })
  .validator((data) =>
    z
      .object({
        candidateId: z.string().min(1),
        authToken: z.string().min(10),
        recruiterConfirmedData: z.record(z.unknown()),
        reviewedByUid: z.string().nullable().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const now = new Date().toISOString();
    const decodedToken = await getAdminAuth().verifyIdToken(data.authToken);
    try {
      await getAdminDb().collection("candidates").doc(data.candidateId).set(
        {
          confirmedProfile: data.recruiterConfirmedData,
          recruiterConfirmedData: data.recruiterConfirmedData,
          extractionStatus: "confirmed",
          status: "new",
          needsManualReview: false,
          reviewedByUid: decodedToken.uid,
          reviewedAt: now,
          updatedAt: now,
        },
        { merge: true },
      );
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "Firestore confirmation save skipped:",
          error instanceof Error ? error.message : error,
        );
      }
    }

    return { ok: true, reviewedAt: now };
  });

export const reExtractCandidateResume = createServerFn({ method: "POST", strict: false })
  .validator((data: unknown) => data as FormData)
  .handler(async ({ data }) => {
    if (!(data instanceof FormData)) {
      throw new Error("Expected resume upload form data.");
    }
    data.set("forceOcr", "true");
    return (
      uploadAndProcessResume as unknown as (args: { data: FormData }) => Promise<UploadResult>
    )({ data });
  });
