# HireLens AI

**Screen smarter. Hire faster.** An AI-powered resume screening and candidate intelligence platform.

Full frontend experience — marketing site, authentication, onboarding, recruiter dashboard, candidate & job management, AI matching, comparison, shortlist workflow, analytics, team/workspace settings — built as a demo-ready product.

## Tech stack

- **TanStack Start** v1 (React 19 + Vite 7) with file-based routing
- **TypeScript** strict
- **Tailwind CSS v4** (CSS-first tokens in `src/styles.css`)
- **shadcn/ui** primitives on top of Radix
- **Recharts** for analytics
- **Sonner** for toasts
- **Lucide** icons
- **localStorage** for lightweight demo persistence
- CSS + tw-animate for motion (respects `prefers-reduced-motion`)

> The user request mentioned Next.js App Router. This template is TanStack Start (equivalent file-based routing). All product surfaces, routes, and behaviours match the brief.

## Folder structure

```
src/
  routes/                  file-based routes (marketing, auth, app)
    index.tsx              /
    product.tsx, how-it-works.tsx, pricing.tsx, security.tsx, resources.tsx, demo.tsx
    login.tsx, signup.tsx, forgot-password.tsx, reset-password.tsx
    onboarding.tsx
    dashboard.tsx, jobs.tsx, jobs.$id.tsx
    candidates.tsx, candidates.$id.tsx
    shortlist.tsx, compare.tsx, analytics.tsx, activity.tsx
    team.tsx, integrations.tsx, settings.tsx
  components/
    layout/                MarketingLayout, AppShell, AuthLayout
    modals/                CreateJobModal, UploadResumeModal, ConfirmDialog
    ui/                    shadcn primitives
  data/                    typed mock datasets (candidates, jobs, misc)
  lib/                     types, storage, mock-api, constants, utils
  styles.css               design tokens + utilities + animations
```

## Demo login

```
Email:    arul@hirelens.ai
Password: demo123
```

Signup accepts any details and lands you in onboarding.

## localStorage keys

All keys are prefixed with `hirelens:` and managed via `src/lib/storage.ts`.

| Key             | Purpose                                          |
| --------------- | ------------------------------------------------ |
| `auth`          | Signed-in user record                            |
| `onboarding`    | Onboarding completion + captured fields          |
| `candidates`    | Candidate list (falls back to seed data)         |
| `jobs`          | Job list (falls back to seed data)               |
| `shortlist`     | Shortlist state (via candidate status)           |
| `compareIds`    | Selected candidate IDs for `/compare`            |
| `notes`         | Per-candidate notes                              |
| `integrations`  | Connected integrations                           |
| `settings`      | Profile/workspace/security/notification settings |
| `notifications` | Notification read state                          |

## Mock data location

- `src/data/candidates.ts` — 20 realistic candidates with full match breakdowns
- `src/data/jobs.ts` — 8 open/paused jobs
- `src/data/misc.ts` — team, activity log, notifications, pricing, resources, testimonials, integrations, analytics series

## Replacing mock data with a backend

`src/lib/mock-api.ts` centralises all reads/writes. To wire a backend:

1. Replace `getCandidates`, `saveCandidates`, `getJobs`, `saveJobs` with `fetch`/RPC calls.
2. Move `simulateAnalysis` to hit a real AI endpoint (Lovable Cloud, Supabase Edge Function, or your own API).
3. In TanStack Start, prefer server functions (`createServerFn`) or server routes under `src/routes/api/`.

Auth today writes a mock session to `hirelens:auth`. Swap `login.tsx` and `signup.tsx` for real auth calls (Lovable Cloud / Supabase / Auth0).

## Connecting real AI resume parsing

- The upload modal (`src/components/modals/UploadResumeModal.tsx`) currently simulates progress + a 5-step analysis. Replace `simulateAnalysis` with a call to your parsing service (OpenAI, Gemini, or a dedicated resume-parsing API) and stream progress via SSE or polling.
- Match scoring lives in the seed data. In production, generate `matchScore`, `experienceMatch`, `skillsMatch`, `educationMatch`, `locationMatch`, `strengths`, `gaps`, and `recommendedQuestions` from your model output.

## Development

```
bun install
bun run dev       # start dev server on :8080
bun run build     # production build
```

## Deploy on Vercel

The Vite output is a standard TanStack Start app. Push to a Git repo and import the project in Vercel — it detects Vite automatically. No environment variables are required for the frontend demo.

## Accessibility & motion

- Semantic HTML with proper landmarks
- Keyboard-navigable menus and modals (Radix under the hood)
- `aria-label` on icon-only controls
- `prefers-reduced-motion` disables large transitions

---

Made for recruiters who care about quality.
