import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ArrowLeft, Briefcase, CalendarDays, Plus, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { saveJobToFirestore, useAuthProfile } from "@/lib/firestore-data";

export const Route = createFileRoute("/jobs/new")({
  head: () => ({
    meta: [{ title: "Create job - HireLens AI" }, { name: "robots", content: "noindex" }],
  }),
  component: CreateJobPage,
});

const departments = ["Engineering", "Design", "Data", "AI", "People", "Sales", "Marketing"];
const employmentTypes: Job["employmentType"][] = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
];

function CreateJobPage() {
  const navigate = useNavigate();
  const { profile } = useAuthProfile();
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [description, setDescription] = useState("");
  const [required, setRequired] = useState<string[]>([]);
  const [preferred, setPreferred] = useState<string[]>([]);
  const [reqInput, setReqInput] = useState("");
  const [prefInput, setPrefInput] = useState("");
  const [minExp, setMinExp] = useState("2");
  const [maxExp, setMaxExp] = useState("5");
  const [employmentType, setEmploymentType] = useState<Job["employmentType"]>("Full-time");
  const [location, setLocation] = useState("");
  const [manager, setManager] = useState("");
  const [deadline, setDeadline] = useState("");

  const readiness = useMemo(() => {
    let score = 0;
    if (title.trim()) score += 25;
    if (description.trim().length > 60) score += 25;
    if (required.length >= 2) score += 25;
    if (deadline) score += 25;
    return score;
  }, [deadline, description, required.length, title]);

  const addSkill = (
    list: string[],
    setList: (value: string[]) => void,
    value: string,
    clear: () => void,
  ) => {
    const skill = value.trim();
    if (!skill || list.includes(skill)) return;
    setList([...list, skill]);
    clear();
  };

  const submit = async (status: Job["status"]) => {
    if (!title.trim()) {
      toast.error("Job title is required");
      return;
    }

    if (!description.trim()) {
      toast.error("Add a short job description");
      return;
    }

    const id = "";
    const newJob: Job = {
      id,
      title: title.trim(),
      department,
      location,
      employmentType,
      experienceLevel: `${minExp}-${maxExp} yrs`,
      status,
      applicants: 0,
      shortlisted: 0,
      averageMatchScore: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      deadline:
        deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      requiredSkills: required,
      preferredSkills: preferred,
      description,
      hiringManager: manager || profile?.fullName || "",
    };

    try {
      const jobId = await saveJobToFirestore(newJob);
      toast.success(status === "Draft" ? "Draft saved" : "Job published");
      navigate({ to: "/jobs/$id", params: { id: jobId } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save job.");
    }
  };

  return (
    <AppShell
      breadcrumb={["Workspace", "Jobs", "Create"]}
      title="Create job"
      subtitle="Build a role profile HireLens can use for resume matching."
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="rounded-2xl border border-border bg-white p-5 md:p-6">
          <button
            onClick={() => navigate({ to: "/jobs" })}
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Jobs
          </button>

          <div className="grid gap-5">
            <Field label="Job title">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Senior Frontend Engineer"
              />
            </Field>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Department">
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Employment type">
                <Select
                  value={employmentType}
                  onValueChange={(value) => setEmploymentType(value as Job["employmentType"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employmentTypes.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Description">
              <Textarea
                rows={7}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the role, responsibilities, team context, and what strong candidates should have shipped."
              />
            </Field>

            <SkillEditor
              label="Required skills"
              list={required}
              input={reqInput}
              setInput={setReqInput}
              onAdd={() => addSkill(required, setRequired, reqInput, () => setReqInput(""))}
              onRemove={(skill) => setRequired(required.filter((item) => item !== skill))}
            />

            <SkillEditor
              label="Preferred skills"
              list={preferred}
              input={prefInput}
              setInput={setPrefInput}
              onAdd={() => addSkill(preferred, setPreferred, prefInput, () => setPrefInput(""))}
              onRemove={(skill) => setPreferred(preferred.filter((item) => item !== skill))}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Experience range">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={minExp}
                    onChange={(event) => setMinExp(event.target.value)}
                    type="number"
                    min="0"
                  />
                  <Input
                    value={maxExp}
                    onChange={(event) => setMaxExp(event.target.value)}
                    type="number"
                    min="0"
                  />
                </div>
              </Field>
              <Field label="Location">
                <Input value={location} onChange={(event) => setLocation(event.target.value)} />
              </Field>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Hiring manager">
                <Input value={manager} onChange={(event) => setManager(event.target.value)} />
              </Field>
              <Field label="Deadline">
                <Input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                />
              </Field>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Briefcase className="h-4 w-4 text-primary" />
              Role readiness
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${readiness}%` }}
              />
            </div>
            <div className="mt-2 text-xs text-muted-foreground">{readiness}% complete</div>
            <div className="mt-5 space-y-2 text-sm">
              {[
                ["Title", !!title.trim()],
                ["Detailed description", description.trim().length > 60],
                ["Required skills", required.length >= 2],
                ["Deadline", !!deadline],
              ].map(([label, done]) => (
                <div key={String(label)} className="flex items-center justify-between">
                  <span>{label}</span>
                  <span className={cn("text-xs", done ? "text-success" : "text-muted-foreground")}>
                    {done ? "Ready" : "Needed"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-transparent bg-foreground p-5 text-white">
            <div className="flex items-center gap-2 text-xs uppercase opacity-80">
              <Sparkles className="h-4 w-4" />
              Matching context
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Required skills and the description are used by upload analysis to score resumes and
              surface gaps.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CalendarDays className="h-4 w-4 text-primary" />
              Publish controls
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="outline" onClick={() => submit("Draft")}>
                Save draft
              </Button>
              <Button onClick={() => submit("Open")}>Publish job</Button>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function SkillEditor({
  label,
  list,
  input,
  setInput,
  onAdd,
  onRemove,
}: {
  label: string;
  list: string[];
  input: string;
  setInput: (value: string) => void;
  onAdd: () => void;
  onRemove: (skill: string) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          placeholder="Type and press Enter"
        />
        <Button type="button" variant="outline" onClick={onAdd} aria-label={`Add ${label}`}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {list.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {list.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs"
            >
              {skill}
              <button onClick={() => onRemove(skill)} aria-label={`Remove ${skill}`}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
