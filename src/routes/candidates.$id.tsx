import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { getResumePreviewUrl } from "@/lib/resume-preview-store";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Star, Download, GitCompareArrows, X, FileText, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { HireLensMark } from "@/components/branding/HireLensLogo";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CandidateStatus } from "@/lib/types";
import {
  statusLabel,
  updateCandidateInFirestore,
  updateCandidateStatus,
  useFirestoreCandidates,
  useFirestoreJobs,
} from "@/lib/firestore-data";

export const Route = createFileRoute("/candidates/$id")({
  head: ({ params }) => ({
    meta: [{ title: `Candidate — HireLens AI` }, { name: "robots", content: "noindex" }],
  }),
  component: CandidateDetail,
});

function CandidateDetail() {
  const { id } = useParams({ from: "/candidates/$id" });
  const { data: all, loading } = useFirestoreCandidates();
  const { data: jobs } = useFirestoreJobs();
  const c = all.find((x) => x.id === id);
  const [status, setStatus] = useState<CandidateStatus>(c?.status ?? "new");
  const [resumeOpen, setResumeOpen] = useState(false);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState(c?.notes ?? []);
  const [localResumeUrl, setLocalResumeUrl] = useState<string>();

  useEffect(() => {
    if (c?.notes) setNotes(c.notes);
  }, [c?.id, c?.notes]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | undefined;

    if (!c?.resumePreviewId) {
      setLocalResumeUrl(undefined);
      return;
    }

    getResumePreviewUrl(c.resumePreviewId).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }

      objectUrl = url;
      setLocalResumeUrl(url);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [c?.resumePreviewId]);

  if (loading)
    return (
      <AppShell>
        <div className="rounded-2xl border border-border p-10 text-center text-sm text-muted-foreground">
          Loading candidate...
        </div>
      </AppShell>
    );

  if (!c)
    return (
      <AppShell>
        <div className="rounded-2xl border border-border p-10 text-center">
          Candidate not found.{" "}
          <Link to="/candidates" className="text-primary">
            Back
          </Link>
        </div>
      </AppShell>
    );

  const setStatusAndPersist = (s: CandidateStatus) => {
    setStatus(s);
    updateCandidateStatus(c, s, jobs.find((job) => job.id === c.jobId)?.title).then(() =>
      toast.success(`Status updated to ${statusLabel(s)}`),
    );
  };

  const addNote = () => {
    if (!note.trim()) return;
    const n = [
      { id: "n" + Date.now(), text: note, author: "Arul Raj", date: new Date().toLocaleString() },
      ...notes,
    ];
    setNotes(n);
    setNote("");
    updateCandidateInFirestore(id, { notes: n }).then(() => toast.success("Note added"));
  };

  const addCompare = () => {
    const cur = storage.get<string[]>(STORAGE_KEYS.compareIds, []);
    if (cur.includes(c.id)) return;
    if (cur.length >= 3) {
      toast.warning("Compare workspace holds up to 3 candidates");
      return;
    }
    storage.set(STORAGE_KEYS.compareIds, [...cur, c.id]);
    toast.success("Added to compare");
  };
  const inlinePreviewUrl = localResumeUrl || c.resumePreviewUrl;
  const resumeHref = c.resumeStorageUrl || inlinePreviewUrl;
  const canInlinePreview =
    !!inlinePreviewUrl &&
    (c.resumeMimeType === "application/pdf" || c.resumeMimeType?.startsWith("text/"));

  return (
    <AppShell breadcrumb={["Candidates", c.name]}>
      <div className="rounded-2xl border border-border bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid place-items-center h-14 w-14 rounded-full bg-primary/10 text-primary font-semibold">
            {c.avatarInitials}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{c.name}</h1>
              <span className="rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 text-xs font-semibold animate-score-pop">
                {c.analysisStatus === "succeeded" ? `${c.matchScore}%` : "No match"}
              </span>
              <span className="rounded-full bg-muted text-foreground text-xs px-2.5 py-0.5">
                {statusLabel(status)}
              </span>
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {c.roleApplied} · {c.email} · {c.phone}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setStatusAndPersist("shortlisted")}>
              <Star className="h-4 w-4 mr-1" />
              Shortlist Candidate
            </Button>
            <Button variant="outline" onClick={() => setStatusAndPersist("reviewing")}>
              Move to Reviewing
            </Button>
            <Button variant="outline" onClick={() => setStatusAndPersist("rejected")}>
              Reject
            </Button>
            <Link to="/compare" onClick={addCompare}>
              <Button variant="outline">
                <GitCompareArrows className="h-4 w-4 mr-1" />
                Compare
              </Button>
            </Link>
            {resumeHref ? (
              <a href={resumeHref} target="_blank" rel="noreferrer">
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-1" />
                  Resume
                </Button>
              </a>
            ) : (
              <Button variant="outline" onClick={() => setResumeOpen(true)}>
                <Download className="h-4 w-4 mr-1" />
                Resume
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost">More</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setStatusAndPersist("hired")}>
                  Mark as Hired
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusAndPersist("new")}>
                  Move to New
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="mt-4 grid lg:grid-cols-[1fr_340px] gap-4">
        <div className="rounded-2xl border border-border bg-white p-6">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="resume">Resume</TabsTrigger>
              <TabsTrigger value="ai">AI Insights</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="mt-6 space-y-6">
              <Card title="AI Summary" icon={<HireLensMark size="sm" className="h-4 w-4" />}>
                <p className="text-sm leading-relaxed">{c.summary}</p>
              </Card>
              <div className="grid sm:grid-cols-2 gap-4">
                <Card title="Strengths">
                  <ul className="space-y-1.5 text-sm">
                    {c.strengths.map((s) => (
                      <li key={s} className="flex gap-2">
                        <span className="text-success">✓</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card title="Skill gaps">
                  <ul className="space-y-1.5 text-sm">
                    {c.gaps.map((s) => (
                      <li key={s} className="flex gap-2">
                        <span className="text-warning">!</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
              <Card title="Skills">
                <div className="flex flex-wrap gap-1.5">
                  {c.skills.map((s) => (
                    <span key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs">
                      {s}
                    </span>
                  ))}
                </div>
              </Card>
              <Card title="Experience">
                <div className="space-y-3">
                  {c.previousCompanies.map((co, i) => (
                    <div key={co} className="flex gap-3">
                      <div className="w-2 pt-2">
                        <div className="h-full w-px bg-border relative">
                          <div className="absolute left-1/2 -translate-x-1/2 top-0 h-2 w-2 rounded-full bg-primary" />
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium">{co}</div>
                        <div className="text-xs text-muted-foreground">
                          {i === 0 ? "Current" : "Previous"} · {2 + i} years
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
              <Card title="Suggested interview questions">
                <ol className="list-decimal list-inside text-sm space-y-1.5 text-muted-foreground">
                  {c.recommendedQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ol>
              </Card>
            </TabsContent>
            <TabsContent value="resume" className="mt-6">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setResumeOpen(true)}>
                    <FileText className="h-4 w-4 mr-1" />
                    Open resume preview
                  </Button>
                  {resumeHref && (
                    <a href={resumeHref} target="_blank" rel="noreferrer">
                      <Button variant="outline">
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Open original
                      </Button>
                    </a>
                  )}
                </div>
                <Card title="Parsed resume facts">
                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Name</dt>
                      <dd className="font-medium">{c.name}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Email</dt>
                      <dd className="font-medium">{c.email}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Phone</dt>
                      <dd className="font-medium">{c.phone}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Experience</dt>
                      <dd className="font-medium">{c.experienceYears} years</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Education</dt>
                      <dd className="font-medium">{c.education}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd className="font-medium">{c.location}</dd>
                    </div>
                  </dl>
                </Card>
                <Card title="Extracted resume text">
                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-4 text-xs leading-relaxed">
                    {c.resumeExtractedText || "No extracted resume text stored for this candidate."}
                  </pre>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="ai" className="mt-6">
              <Card title="AI Recommendation" icon={<HireLensMark size="sm" className="h-4 w-4" />}>
                <p className="text-sm leading-relaxed">{c.recommendation}</p>
              </Card>
            </TabsContent>
            <TabsContent value="notes" className="mt-6 space-y-4">
              <div className="flex gap-2">
                <Textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note about this candidate…"
                />
                <Button onClick={addNote}>Save</Button>
              </div>
              {notes.length === 0 ? (
                <div className="text-sm text-muted-foreground">No notes yet.</div>
              ) : (
                <ul className="space-y-2">
                  {notes.map((n) => (
                    <li key={n.id} className="rounded-lg border border-border p-3">
                      <div className="text-sm">{n.text}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {n.author} · {n.date}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
            <TabsContent value="activity" className="mt-6">
              <ul className="space-y-3">
                {["Analysis completed", "Uploaded to Frontend pipeline", "Score refreshed"].map(
                  (t, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
                      <div>
                        <div>{t}</div>
                        <div className="text-xs text-muted-foreground">2 days ago</div>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="text-sm font-medium">Match breakdown</div>
            <div className="mt-3 space-y-2">
              {[
                ["Experience", c.experienceMatch],
                ["Skills", c.skillsMatch],
                ["Education", c.educationMatch],
                ["Location", c.locationMatch],
              ].map(([l, v]) => (
                <div key={l as string}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{l}</span>
                    <span className="font-medium tabular-nums">{v}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary animate-bar origin-left"
                      style={{ width: `${v}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-transparent bg-foreground p-5 text-white">
            <div className="flex items-center gap-2 text-xs uppercase opacity-80">
              <HireLensMark size="sm" className="h-3.5 w-3.5" /> AI recommendation
            </div>
            <p className="mt-2 text-sm leading-relaxed">{c.recommendation}</p>
          </div>
          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="text-sm font-medium">Details</div>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 text-xs">
              <dt className="text-muted-foreground">Applied</dt>
              <dd>{c.appliedDate}</dd>
              <dt className="text-muted-foreground">Location</dt>
              <dd>{c.location}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate">{c.email}</dd>
              <dt className="text-muted-foreground">Phone</dt>
              <dd>{c.phone}</dd>
              <dt className="text-muted-foreground">Education</dt>
              <dd>{c.education}</dd>
              <dt className="text-muted-foreground">Resume</dt>
              <dd className="truncate">{c.resumeFileName}</dd>
            </dl>
          </div>
        </aside>
      </div>

      <Sheet open={resumeOpen} onOpenChange={setResumeOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{c.resumeFileName}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            {canInlinePreview ? (
              <iframe
                title={c.resumeFileName}
                src={inlinePreviewUrl}
                className="h-[70vh] w-full rounded-lg border border-border bg-white"
              />
            ) : resumeHref ? (
              <a href={resumeHref} target="_blank" rel="noreferrer">
                <Button variant="outline">
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Open original resume
                </Button>
              </a>
            ) : null}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="text-sm font-medium">Extracted resume text</div>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted-foreground">
                {c.resumeExtractedText || "No extracted resume text stored for this candidate."}
              </pre>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground mb-2">
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}
