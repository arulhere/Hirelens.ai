import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

const matchSchema = z.object({
  authToken: z.string().min(10),
  candidateId: z.string().min(1),
  jobId: z.string().min(1),
});

type GroqJsonResponse = {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
};

type MatchResult = {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  relevantExperience: string[];
  relevantProjects: string[];
  strengths: string[];
  gaps: string[];
  explanation: string;
};

const EMPTY_MATCH: MatchResult = {
  matchScore: 0,
  matchedSkills: [],
  missingSkills: [],
  relevantExperience: [],
  relevantProjects: [],
  strengths: [],
  gaps: [],
  explanation: "AI analysis could not be completed. Please retry.",
};

export const analyzeCandidateJobMatch = createServerFn({ method: "POST" })
  .validator((data) => matchSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");

    const token = await getAdminAuth().verifyIdToken(data.authToken);
    const db = getAdminDb();
    const [candidateSnapshot, jobSnapshot] = await Promise.all([
      db.collection("candidates").doc(data.candidateId).get(),
      db.collection("jobs").doc(data.jobId).get(),
    ]);

    if (!candidateSnapshot.exists) throw new Error("Candidate was not found.");
    if (!jobSnapshot.exists) throw new Error("Job was not found.");

    const candidate = candidateSnapshot.data() ?? {};
    const job = jobSnapshot.data() ?? {};
    if (candidate.uploadedByUid !== token.uid || job.createdByUid !== token.uid) {
      throw new Error("You do not have access to this candidate/job.");
    }
    if (candidate.extractionStatus !== "confirmed") {
      throw new Error("Confirm candidate details before running match analysis.");
    }
    await candidateSnapshot.ref.set(
      { analysisStatus: "processing", updatedAt: new Date().toISOString() },
      { merge: true },
    );

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        max_completion_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a strict evidence-based recruiting analyst. Compare only the supplied confirmed candidate data and job description. Do not invent skills, employers, scores, or identity. Return JSON with matchScore 0-100, matchedSkills, missingSkills, relevantExperience, relevantProjects, strengths, gaps, explanation. If evidence is insufficient, use a low score and explain what is missing.",
          },
          {
            role: "user",
            content: JSON.stringify({
              job: {
                title: job.title,
                description: job.description,
                requiredSkills: job.requiredSkills ?? [],
                preferredSkills: job.preferredSkills ?? [],
                experienceLevel: job.experienceLevel,
              },
              candidate: {
                confirmed: candidate.recruiterConfirmedData,
                confirmedProfile: candidate.confirmedProfile,
                extracted: candidate.extractedData,
                rawExtraction: candidate.rawExtraction,
                resumeText: String(candidate.resumeExtractedText ?? "").slice(0, 14000),
              },
            }),
          },
        ],
      }),
    });
    const payload = (await response.json()) as GroqJsonResponse;
    if (!response.ok)
      throw new Error(
        payload.error?.message ?? "AI analysis could not be completed. Please retry.",
      );

    const result = normalizeMatch(JSON.parse(payload.choices?.[0]?.message?.content ?? "{}"));
    const now = new Date().toISOString();
    await Promise.all([
      db
        .collection("candidateMatches")
        .doc(`${data.jobId}_${data.candidateId}`)
        .set({
          ...result,
          jobId: data.jobId,
          candidateId: data.candidateId,
          organizationId: candidate.organizationId ?? token.uid,
          createdByUid: token.uid,
          analysisStatus: "succeeded",
          createdAt: now,
          updatedAt: now,
        }),
      db
        .collection("candidates")
        .doc(data.candidateId)
        .set(
          {
            matchScore: result.matchScore,
            skillsMatch: result.matchScore,
            experienceMatch: result.matchScore,
            educationMatch: 0,
            locationMatch: 0,
            strengths: result.strengths,
            gaps: result.gaps,
            recommendation: result.explanation,
            analysisStatus: "succeeded",
            priority:
              result.matchScore >= 85
                ? "Strong Match"
                : result.matchScore >= 70
                  ? "Review Soon"
                  : "Standard",
            lastUpdated: now,
            updatedAt: now,
          },
          { merge: true },
        ),
    ]);

    return result;
  });

function normalizeMatch(value: Partial<MatchResult>): MatchResult {
  return {
    ...EMPTY_MATCH,
    ...value,
    matchScore: Math.max(0, Math.min(100, Number(value.matchScore ?? 0))),
    matchedSkills: Array.isArray(value.matchedSkills) ? value.matchedSkills.map(String) : [],
    missingSkills: Array.isArray(value.missingSkills) ? value.missingSkills.map(String) : [],
    relevantExperience: Array.isArray(value.relevantExperience)
      ? value.relevantExperience.map(String)
      : [],
    relevantProjects: Array.isArray(value.relevantProjects)
      ? value.relevantProjects.map(String)
      : [],
    strengths: Array.isArray(value.strengths) ? value.strengths.map(String) : [],
    gaps: Array.isArray(value.gaps) ? value.gaps.map(String) : [],
    explanation: String(value.explanation ?? EMPTY_MATCH.explanation),
  };
}
