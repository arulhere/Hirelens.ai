import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

const chatInputSchema = z.object({
  authToken: z.string().min(10),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .min(1)
    .max(20),
});

type GroqChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

export const askHireLens = createServerFn({ method: "POST" })
  .validator((data) => chatInputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not configured.");
    }

    const token = await getAdminAuth().verifyIdToken(data.authToken);
    const [jobsSnapshot, candidatesSnapshot] = await Promise.all([
      getAdminDb().collection("jobs").where("createdByUid", "==", token.uid).limit(50).get(),
      getAdminDb().collection("candidates").where("uploadedByUid", "==", token.uid).limit(50).get(),
    ]);
    const pipelineContext = {
      jobs: jobsSnapshot.docs.map((item) => {
        const job = item.data();
        return {
          id: item.id,
          title: job.title,
          department: job.department,
          location: job.location,
          status: job.status,
          requiredSkills: job.requiredSkills,
          preferredSkills: job.preferredSkills,
          description: String(job.description ?? "").slice(0, 1200),
        };
      }),
      candidates: candidatesSnapshot.docs.map((item) => {
        const candidate = item.data();
        return {
          id: item.id,
          name: candidate.recruiterConfirmedData?.candidateName ?? candidate.name ?? null,
          roleApplied: candidate.roleApplied,
          matchScore: candidate.matchScore ?? null,
          status: candidate.status,
          skills: candidate.recruiterConfirmedData?.skills ?? candidate.skills ?? [],
          extractionStatus: candidate.extractionStatus,
          needsManualReview: candidate.needsManualReview,
          summary: candidate.summary,
        };
      }),
    };

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.4,
        max_completion_tokens: 700,
        messages: [
          {
            role: "system",
            content:
              "You are HireLens AI, a concise recruiting assistant inside an ATS dashboard. Answer using only the real hiring pipeline context provided. Do not invent candidates, scores, jobs, or analysis. If the context is empty, say what data is needed. Prefer short practical answers.",
          },
          {
            role: "system",
            content: `Current pipeline context JSON: ${JSON.stringify(pipelineContext)}`,
          },
          ...data.messages.map((message) => ({
            role: message.role === "assistant" ? "assistant" : "user",
            content: message.content,
          })),
        ],
      }),
    });

    const payload = (await response.json()) as GroqChatResponse;

    if (!response.ok) {
      throw new Error(payload.error?.message ?? "Groq request failed.");
    }

    return {
      text:
        payload.choices?.[0]?.message?.content?.trim() ??
        "I could not generate a response from the current pipeline context.",
    };
  });
