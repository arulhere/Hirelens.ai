import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { uploadAndProcessResume } from "@/lib/resume-processing";
import { saveResumePreview } from "@/lib/resume-preview-store";
import { savePendingReview } from "@/lib/resume-review-store";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { ArrowLeft, Check, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  getCurrentUserToken,
  updateCandidateInFirestore,
  useFirestoreJobs,
} from "@/lib/firestore-data";

export const Route = createFileRoute("/candidates/upload")({
  head: () => ({
    meta: [{ title: "Upload resumes - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: UploadResumesPage,
});

type LocalResume = {
  id: string;
  file: File;
  status: "ready" | "uploading" | "done" | "error";
  progress: number;
  result?: Awaited<ReturnType<typeof uploadAndProcessResume>>;
  error?: string;
};

function UploadResumesPage() {
  const navigate = useNavigate();
  const { data: jobs, loading: loadingJobs } = useFirestoreJobs();
  const [jobId, setJobId] = useState(jobs[0]?.id ?? "j1");
  const [files, setFiles] = useState<LocalResume[]>([]);
  const [running, setRunning] = useState(false);

  const selectedJob = jobs.find((job) => job.id === jobId);
  const doneCount = files.filter((file) => file.status === "done").length;
  const errorCount = files.filter((file) => file.status === "error").length;
  const hasFiles = files.length > 0;

  useEffect(() => {
    if ((!jobId || jobId === "j1") && jobs[0]?.id) {
      setJobId(jobs[0].id);
    }
  }, [jobId, jobs]);

  const totalProgress = useMemo(() => {
    if (!files.length) return 0;
    return Math.round(files.reduce((sum, file) => sum + file.progress, 0) / files.length);
  }, [files]);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || running) return;
    const next = Array.from(fileList).map((file) => ({
      id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
      file,
      status: "ready" as const,
      progress: 0,
    }));
    setFiles((current) => [...current, ...next]);
  };

  const removeFile = (id: string) => {
    if (running) return;
    setFiles((current) => current.filter((item) => item.id !== id));
  };

  const upsertCandidate = async (
    resume: LocalResume,
    result: NonNullable<LocalResume["result"]>,
  ) => {
    const previewSaved = await saveResumePreview(result.candidateId, resume.file);
    savePendingReview({
      ...result,
      jobId,
      resumeFileName: resume.file.name,
      resumeMimeType: resume.file.type,
      resumePreviewId: previewSaved ? result.candidateId : undefined,
    });
    await updateCandidateInFirestore(result.candidateId, {
      resumeMimeType: resume.file.type || undefined,
      resumePreviewId: previewSaved ? result.candidateId : undefined,
    });
  };

  const startUpload = async () => {
    if (!jobs.length) {
      toast.error("Create a job description before uploading resumes");
      return;
    }

    if (!files.length) {
      toast.error("Select at least one resume");
      return;
    }

    setRunning(true);
    let failedCount = 0;

    for (const resume of files) {
      setFiles((current) =>
        current.map((item) =>
          item.id === resume.id ? { ...item, status: "uploading", progress: 15 } : item,
        ),
      );

      try {
        const formData = new FormData();
        formData.set("file", resume.file);
        formData.set("jobId", jobId);
        formData.set("authToken", await getCurrentUserToken());

        const result = await uploadAndProcessResume({ data: formData });
        await upsertCandidate(resume, result);

        setFiles((current) =>
          current.map((item) =>
            item.id === resume.id ? { ...item, status: "done", progress: 100, result } : item,
          ),
        );
      } catch (error) {
        failedCount += 1;
        setFiles((current) =>
          current.map((item) =>
            item.id === resume.id
              ? {
                  ...item,
                  status: "error",
                  progress: 100,
                  error: error instanceof Error ? error.message : "Upload failed",
                }
              : item,
          ),
        );
      }
    }

    setRunning(false);
    if (failedCount > 0) {
      toast.error("Some resumes need attention");
    } else {
      storage.set(STORAGE_KEYS.uploadComplete, Date.now());
      toast.success("Resume extraction finished. Candidates were saved automatically.");
      navigate({ to: "/candidates" });
    }
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Candidates", "Upload"]}
      title="Upload resumes"
      subtitle="Store resumes in Supabase, extract readable text, and embed the content with Voyage."
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="rounded-2xl border border-border bg-white p-5 md:p-6">
          <Link
            to="/candidates"
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Candidates
          </Link>

          <label
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              addFiles(event.dataTransfer.files);
            }}
            className={cn(
              "flex min-h-72 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border px-4 py-10 text-center transition-colors",
              running
                ? "cursor-not-allowed opacity-60"
                : "hover:border-primary/50 hover:bg-primary/5",
            )}
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
              <UploadCloud className="h-6 w-6" />
            </span>
            <div>
              <div className="text-sm font-medium">Drop resumes here, or browse</div>
              <div className="mt-1 text-xs text-muted-foreground">
                PDF, DOCX, or TXT. Up to 10 MB each.
              </div>
            </div>
            <input
              type="file"
              multiple
              data-testid="resume-file-input"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="sr-only"
              disabled={running}
              onChange={(event) => addFiles(event.target.files)}
            />
          </label>

          {hasFiles && (
            <div className="mt-5 space-y-2">
              {files.map((resume) => (
                <div key={resume.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{resume.file.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {Math.round(resume.file.size / 1024)} KB
                      </div>
                    </div>
                    <StatusIcon status={resume.status} />
                    <button
                      onClick={() => removeFile(resume.id)}
                      disabled={running}
                      aria-label={`Remove ${resume.file.name}`}
                      className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {resume.status !== "ready" && (
                    <Progress value={resume.progress} className="mt-3" />
                  )}
                  {resume.result && (
                    <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                      <div className="font-medium text-foreground">
                        {resume.result.candidateName ?? "Needs name review"}
                      </div>
                      <div className="mt-1 line-clamp-2">{resume.result.summary}</div>
                      <div className="mt-2">
                        {resume.result.extractionMetadata.textQuality} text quality ·{" "}
                        {resume.result.extractionMetadata.extractionMethod}
                      </div>
                      {resume.result.storageStatus === "local" && (
                        <div className="mt-2 rounded-md bg-sky-50 px-2 py-1 text-sky-700">
                          Cloud sync pending. Candidate analysis was saved successfully.
                        </div>
                      )}
                    </div>
                  )}
                  {resume.error && (
                    <div className="mt-2 text-xs text-destructive">{resume.error}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="text-sm font-medium">Upload settings</div>
            <div className="mt-4 grid gap-2">
              <Label className="text-xs text-muted-foreground">Assign to job</Label>
              <Select value={jobId} onValueChange={setJobId} disabled={running || loadingJobs}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {jobs.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!loadingJobs && jobs.length === 0 && (
                <div className="text-xs text-muted-foreground">
                  Create your first job description before assigning resumes.
                </div>
              )}
            </div>

            <div className="mt-5 rounded-xl bg-muted/60 p-3">
              <div className="text-xs text-muted-foreground">Target role</div>
              <div className="mt-1 text-sm font-medium">
                {selectedJob?.title ?? "No job selected"}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedJob?.requiredSkills.map((skill) => (
                  <span key={skill} className="rounded-full bg-white px-2 py-0.5 text-[11px]">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {hasFiles && (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Batch progress</span>
                  <span className="font-medium">{totalProgress}%</span>
                </div>
                <Progress value={totalProgress} />
              </div>
            )}

            <Button
              className="mt-5 w-full"
              disabled={!hasFiles || running || jobs.length === 0}
              onClick={startUpload}
              data-testid="resume-upload-submit"
            >
              {running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {running ? "Processing" : `Upload ${files.length ? `(${files.length})` : ""}`}
            </Button>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="text-sm font-medium">Results</div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-muted/60 p-3">
                <div className="text-2xl font-semibold">{files.length}</div>
                <div className="text-xs text-muted-foreground">Queued</div>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <div className="text-2xl font-semibold text-success">{doneCount}</div>
                <div className="text-xs text-muted-foreground">Processed</div>
              </div>
              {errorCount > 0 && (
                <div className="rounded-xl bg-destructive/10 p-3">
                  <div className="text-2xl font-semibold text-destructive">{errorCount}</div>
                  <div className="text-xs text-muted-foreground">Needs review</div>
                </div>
              )}
            </div>
            {doneCount > 0 && (
              <Button
                variant="outline"
                className="mt-4 w-full"
                onClick={() => navigate({ to: "/candidates" })}
              >
                View saved candidates
              </Button>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function StatusIcon({ status }: { status: LocalResume["status"] }) {
  if (status === "uploading") return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
  if (status === "done") return <Check className="h-4 w-4 text-success" />;
  if (status === "error") return <X className="h-4 w-4 text-destructive" />;
  return <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />;
}
