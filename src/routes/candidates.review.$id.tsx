import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createCandidateFromResume } from "@/lib/resume-candidate";
import { getPendingReview, removePendingReview } from "@/lib/resume-review-store";
import { confirmCandidateExtraction } from "@/lib/resume-processing";
import {
  getCurrentUserToken,
  saveConfirmedCandidateToFirestore,
  useFirestoreJobs,
} from "@/lib/firestore-data";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/candidates/review/$id")({
  head: () => ({
    meta: [
      { title: "Review extracted candidate - HireLens AI" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CandidateReviewPage,
});

type EducationItem = {
  institution: string | null;
  degree: string | null;
  field?: string | null;
  startYear?: string | null;
  endYear?: string | null;
  year?: string | null;
  score?: string | null;
  confidence?: "high" | "medium" | "low";
  evidence: string;
};

type ExperienceItem = {
  company: string | null;
  role: string | null;
  duration: string | null;
  location?: string | null;
  description?: string | null;
  confidence?: "high" | "medium" | "low";
  evidence: string;
};

type ProjectItem = {
  name: string | null;
  description: string | null;
  technologies: string[];
  githubUrl?: string | null;
  liveUrl?: string | null;
  confidence?: "high" | "medium" | "low";
  evidence: string;
};

function CandidateReviewPage() {
  const { id } = useParams({ from: "/candidates/review/$id" });
  const navigate = useNavigate();
  const review = getPendingReview(id);
  const { data: jobs } = useFirestoreJobs();
  const selectedJob = jobs.find((job) => job.id === review?.jobId);

  const [candidateName, setCandidateName] = useState(review?.extractedData.candidateName ?? "");
  const [email, setEmail] = useState(review?.extractedData.email ?? "");
  const [phone, setPhone] = useState(review?.extractedData.phone ?? "");
  const [linkedin, setLinkedin] = useState(review?.extractedData.linkedin ?? "");
  const [github, setGithub] = useState(review?.extractedData.github ?? "");
  const [portfolio, setPortfolio] = useState(review?.extractedData.portfolio ?? "");
  const [skills, setSkills] = useState(
    (review?.extractedData.skills ?? []).map((skill) => skill.name),
  );
  const [education, setEducation] = useState<EducationItem[]>(
    (review?.extractedData.education ?? []) as EducationItem[],
  );
  const [experience, setExperience] = useState<ExperienceItem[]>(
    (review?.extractedData.experience ?? []) as ExperienceItem[],
  );
  const [projects, setProjects] = useState<ProjectItem[]>(
    (review?.extractedData.projects ?? []) as ProjectItem[],
  );
  const [saving, setSaving] = useState(false);

  const warnings = useMemo(
    () =>
      Array.from(
        new Set([
          ...(review?.extractedData.extractionWarnings ?? []),
          ...(review?.validationWarnings ?? []),
        ]),
      ).filter(Boolean),
    [review],
  );

  if (!review) {
    return (
      <AppShell>
        <div className="rounded-lg border border-border bg-white p-8 text-center">
          <div className="text-sm font-medium">Review draft not found</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload the resume again to create a new extraction review.
          </p>
          <Button asChild className="mt-5">
            <Link to="/candidates/upload">Upload resumes</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const confidence =
    review.needsManualReview || review.extractedData.candidateNameConfidence === "low"
      ? "Needs review"
      : review.extractedData.candidateNameConfidence === "high"
        ? "High confidence"
        : "Medium confidence";

  const confirm = async () => {
    if (!candidateName.trim()) {
      toast.error("Enter the candidate name before saving");
      return;
    }

    setSaving(true);
    const confirmed = {
      candidateName: candidateName.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      linkedin: linkedin.trim() || null,
      github: github.trim() || null,
      portfolio: portfolio.trim() || null,
      skills: skills.map((skill) => skill.trim()).filter(Boolean),
      education,
      experience,
      projects,
      certifications: review.extractedData.certifications ?? [],
    };

    try {
      await confirmCandidateExtraction({
        data: {
          candidateId: review.candidateId,
          authToken: await getCurrentUserToken(),
          recruiterConfirmedData: confirmed,
        },
      });

      const candidate = createCandidateFromResume({
        resumeFileName: review.resumeFileName,
        resumeMimeType: review.resumeMimeType,
        selectedJob,
        jobId: review.jobId,
        result: {
          ...review,
          candidateName: confirmed.candidateName,
          email: confirmed.email,
          phone: confirmed.phone,
          linkedin: confirmed.linkedin,
          github: confirmed.github,
          portfolio: confirmed.portfolio,
          skills: confirmed.skills,
          education:
            confirmed.education
              .map((item) =>
                [item.degree, item.field, item.institution, item.endYear ?? item.year]
                  .filter(Boolean)
                  .join(", "),
              )
              .filter(Boolean)[0] ?? "",
          companies: confirmed.experience
            .map((item) => item.company)
            .filter((value): value is string => Boolean(value)),
          extractedData: {
            ...review.extractedData,
            portfolio: review.extractedData.portfolio ?? null,
            education: confirmed.education,
            experience: confirmed.experience,
            projects: confirmed.projects,
            certifications: confirmed.certifications,
          },
          needsManualReview: false,
        },
      });
      if (review.resumePreviewId) candidate.resumePreviewId = review.resumePreviewId;

      await saveConfirmedCandidateToFirestore(candidate);
      removePendingReview(review.candidateId);
      toast.success("Candidate details confirmed");
      navigate({ to: "/candidates/$id", params: { id: candidate.id } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not confirm candidate");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Candidates", "Review"]}
      title="Extracted Candidate Details"
      subtitle="We extracted available details. Please verify highlighted fields before confirming."
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="rounded-lg border border-border bg-white p-5 md:p-6">
          <Link
            to="/candidates/upload"
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Upload
          </Link>

          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {confidence}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
              {review.extractionMetadata.extractionMethod} · {review.extractionMetadata.textQuality}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <EvidenceField
              label="Candidate name"
              value={candidateName}
              onChange={setCandidateName}
              evidence={review.extractedData.candidateNameEvidence}
              lowConfidence={review.extractedData.candidateNameConfidence !== "high"}
            />
            <EvidenceField
              label="Email"
              value={email}
              onChange={setEmail}
              evidence={review.extractedData.emailEvidence}
              lowConfidence={!email}
            />
            <EvidenceField
              label="Phone number"
              value={phone}
              onChange={setPhone}
              evidence={review.extractedData.phoneEvidence}
              lowConfidence={!phone}
            />
            <EvidenceField
              label="LinkedIn"
              value={linkedin}
              onChange={setLinkedin}
              evidence={review.extractedData.linkedinEvidence}
              lowConfidence={false}
            />
            <EvidenceField
              label="GitHub"
              value={github}
              onChange={setGithub}
              evidence={review.extractedData.githubEvidence}
              lowConfidence={false}
            />
            <EvidenceField
              label="Portfolio"
              value={portfolio}
              onChange={setPortfolio}
              evidence={review.extractedData.portfolioEvidence}
              lowConfidence={false}
            />
          </div>

          <EditableList
            title="Skills"
            items={skills}
            setItems={setSkills}
            placeholder="Add skill"
          />
          <EditableCards
            title="Education"
            items={education}
            setItems={setEducation}
            emptyItem={{
              institution: null,
              degree: null,
              field: null,
              startYear: null,
              endYear: null,
              score: null,
              evidence: "",
            }}
            fields={["degree", "field", "institution", "startYear", "endYear", "score"]}
          />
          <EditableCards
            title="Experience"
            items={experience}
            setItems={setExperience}
            emptyItem={{
              company: null,
              role: null,
              duration: null,
              location: null,
              description: null,
              evidence: "",
            }}
            fields={["role", "company", "duration", "location", "description"]}
          />
          <EditableCards
            title="Projects"
            items={projects}
            setItems={setProjects}
            emptyItem={{
              name: null,
              description: null,
              technologies: [],
              githubUrl: null,
              liveUrl: null,
              evidence: "",
            }}
            fields={["name", "description", "githubUrl", "liveUrl"]}
          />

          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={confirm} disabled={saving || !candidateName.trim()}>
              <Check className="mr-2 h-4 w-4" />
              {saving ? "Saving" : "Confirm candidate details"}
            </Button>
            <Button variant="outline" asChild>
              <Link to="/candidates/upload">Cancel</Link>
            </Button>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-white p-5">
            <div className="text-sm font-medium">Extraction status</div>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 text-xs">
              <dt className="text-muted-foreground">Header</dt>
              <dd>{review.extractionMetadata.headerDetected ? "Detected" : "Review"}</dd>
              <dt className="text-muted-foreground">Columns</dt>
              <dd>{review.extractionMetadata.columnsDetected ?? "Unknown"}</dd>
              <dt className="text-muted-foreground">Pages</dt>
              <dd>{review.extractionMetadata.pageCount ?? "Unknown"}</dd>
            </dl>
          </div>

          {warnings.length > 0 && (
            <details className="rounded-lg border border-blue-200 bg-blue-50 p-5" open>
              <summary className="cursor-pointer text-sm font-medium text-blue-950">
                Review recommended
              </summary>
              <ul className="mt-3 space-y-2 text-xs text-blue-900">
                {warnings.slice(0, 8).map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </details>
          )}

          <details className="rounded-lg border border-border bg-white p-5" open>
            <summary className="cursor-pointer text-sm font-medium">Source evidence</summary>
            <div className="mt-3 text-xs text-muted-foreground">
              <div className="font-medium text-foreground">Header text</div>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted/50 p-3">
                {review.headerText || review.firstPageText || "No header text extracted."}
              </pre>
              <div className="mt-4 font-medium text-foreground">Top resume lines</div>
              <ol className="mt-2 space-y-1">
                {(review.first20NonEmptyLines ?? review.first12NonEmptyLines)
                  .slice(0, 20)
                  .map((line, index) => (
                    <li key={`${line}-${index}`} className="truncate">
                      {index + 1}. {line}
                    </li>
                  ))}
              </ol>
            </div>
          </details>
        </aside>
      </div>
    </AppShell>
  );
}

function EvidenceField({
  label,
  value,
  onChange,
  evidence,
  lowConfidence,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  evidence?: string | null;
  lowConfidence: boolean;
}) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={lowConfidence ? "mt-1 border-blue-300 bg-blue-50/50" : "mt-1"}
      />
      <div className="mt-1 min-h-5 truncate text-[11px] text-muted-foreground">
        {evidence || (lowConfidence ? "Needs review" : "No source evidence")}
      </div>
    </div>
  );
}

function EditableList({
  title,
  items,
  setItems,
  placeholder,
}: {
  title: string;
  items: string[];
  setItems: (items: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  return (
    <div className="mt-6">
      <div className="text-sm font-medium">{title}</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs"
          >
            {item}
            <button
              onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}
              aria-label={`Remove ${item}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!draft.trim()) return;
            setItems([...items, draft.trim()]);
            setDraft("");
          }}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function EditableCards<T extends { evidence: string; confidence?: "high" | "medium" | "low" }>({
  title,
  items,
  setItems,
  emptyItem,
  fields,
}: {
  title: string;
  items: T[];
  setItems: (items: T[]) => void;
  emptyItem: T;
  fields: Array<keyof T>;
}) {
  const update = (index: number, key: keyof T, value: string) => {
    setItems(
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value || null } : item,
      ),
    );
  };

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium">{title}</div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setItems([...items, emptyItem])}
        >
          Add
        </Button>
      </div>
      {items.length === 0 ? (
        <div className="mt-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          No extracted {title.toLowerCase()}. You can add it manually.
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          {items.map((item, index) => (
            <div key={index} className="rounded-lg border border-border p-3">
              <div className="grid gap-3 md:grid-cols-2">
                {fields.map((field) => (
                  <div key={String(field)}>
                    <Label className="text-[11px] capitalize text-muted-foreground">
                      {String(field)}
                    </Label>
                    <Input
                      value={String(item[field] ?? "")}
                      onChange={(event) => update(index, field, event.target.value)}
                    />
                  </div>
                ))}
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-muted-foreground">
                  Source evidence
                </summary>
                <Textarea
                  className="mt-2 min-h-16 text-xs"
                  value={item.evidence}
                  onChange={(event) => update(index, "evidence", event.target.value)}
                />
              </details>
              <div className="mt-3 flex justify-between">
                <span className="text-xs text-muted-foreground">
                  {item.confidence ?? "medium"} confidence
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
