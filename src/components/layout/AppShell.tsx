import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Star,
  GitCompareArrows,
  BarChart3,
  Activity,
  UsersRound,
  Plug,
  Settings,
  LifeBuoy,
  Zap,
  ChevronsLeft,
  ChevronsRight,
  Bell,
  Search,
  Plus,
  LogOut,
  ChevronDown,
  X,
  MessageSquare,
  Send,
  Menu,
  Loader2,
} from "lucide-react";
import { FlowerBackground } from "@/components/branding/FlowerBackground";
import { HireLensLogo, HireLensMark } from "@/components/branding/HireLensLogo";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { askHireLens } from "@/lib/groq";
import { auth, getClientUserProfile, signOutOfFirebase } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { isOnboardingComplete } from "@/lib/user-profile";
import {
  getCurrentUserToken,
  useAuthProfile,
  useFirestoreCandidates,
  useFirestoreJobs,
} from "@/lib/firestore-data";

const MAIN = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/candidates", label: "Candidates", icon: Users },
  { to: "/shortlist", label: "Shortlist", icon: Star },
  { to: "/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/activity", label: "Activity", icon: Activity },
] as const;

const WORKSPACE = [
  { to: "/team", label: "Team", icon: UsersRound },
  { to: "/integrations", label: "Integrations", icon: Plug },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({
  children,
  title,
  subtitle,
  breadcrumb,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  breadcrumb?: string[];
}) {
  const [hoverExpand, setHoverExpand] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile, loading: loadingProfile } = useAuthProfile();
  const displayName =
    profile?.fullName || user?.displayName || user?.email?.split("@")[0] || "Hiring teammate";
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "HL";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate({ to: "/login", replace: true });
        return;
      }
      const profile = await getClientUserProfile(user.uid).catch(() => null);
      if (!isOnboardingComplete(profile) && pathname !== "/onboarding") {
        navigate({ to: "/onboarding", replace: true });
      }
    });

    return () => unsub();
  }, [navigate, pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const logout = async () => {
    await signOutOfFirebase().catch(() => storage.remove(STORAGE_KEYS.auth));
    toast.success("Signed out", { description: "You've been securely logged out." });
    navigate({ to: "/login" });
  };

  const unread = 0;

  if (loadingProfile && !auth.currentUser) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="relative grid place-items-center">
          <HireLensMark size="lg" className="opacity-90" />
          <Loader2 className="absolute h-12 w-12 animate-spin text-primary/40" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Edge hover trigger — reveals floating sidebar. Thin visible accent line hints at hover zone. */}
      <div
        aria-hidden
        onMouseEnter={() => setHoverExpand(true)}
        className="hidden lg:block fixed inset-y-0 left-0 w-3 z-30 group cursor-pointer"
      >
        <span
          className={cn(
            "absolute left-1 top-1/2 -translate-y-1/2 h-24 w-[3px] rounded-full bg-foreground/20 transition-all duration-300 group-hover:bg-primary group-hover:h-32",
            hoverExpand && "opacity-0",
          )}
        />
      </div>

      {/* Floating sidebar (desktop) */}
      <aside
        onMouseEnter={() => setHoverExpand(true)}
        onMouseLeave={() => {
          if (!profileMenuOpen) setHoverExpand(false);
        }}
        className={cn(
          "hidden lg:flex fixed top-3 bottom-3 left-3 z-40 flex-col w-64 rounded-2xl border border-border bg-white/95 backdrop-blur-xl shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]",
          "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          hoverExpand || profileMenuOpen
            ? "translate-x-0 opacity-100"
            : "-translate-x-[110%] opacity-0 pointer-events-none",
        )}
      >
        <div className="h-14 flex items-center gap-2 px-4 border-b border-border">
          <Link to="/dashboard">
            <HireLensLogo variant="sidebar" />
          </Link>
        </div>
        <NavGroup
          items={MAIN}
          label="Main"
          collapsed={false}
          pathname={pathname}
          onNav={() => setHoverExpand(false)}
        />
        <NavGroup
          items={WORKSPACE}
          label="Workspace"
          collapsed={false}
          pathname={pathname}
          onNav={() => setHoverExpand(false)}
        />

        <div className="mt-auto p-2 border-t border-border">
          <Link
            to="/pricing"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <Zap className="h-4 w-4" />
            <span>Upgrade Plan</span>
          </Link>
          <Link
            to="/resources"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <LifeBuoy className="h-4 w-4" />
            <span>Help Center</span>
          </Link>

          <DropdownMenu open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button className="mt-2 w-full flex items-center gap-3 rounded-md p-2 hover:bg-accent transition-colors">
                <span className="grid place-items-center h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  {initials}
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-sm font-medium truncate">{displayName}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {profile?.organizationName || profile?.role || "Workspace"}
                  </div>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link to="/settings" onClick={() => setProfileMenuOpen(false)}>
                  Profile & settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/team" onClick={() => setProfileMenuOpen(false)}>
                  Team
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/pricing" onClick={() => setProfileMenuOpen(false)}>
                  Upgrade plan
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setProfileMenuOpen(false);
                  logout();
                }}
                className="flex cursor-pointer items-center gap-2"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 animate-fade-in"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="absolute left-0 top-0 bottom-0 w-72 bg-white p-4 flex flex-col animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                <HireLensLogo variant="sidebar" />
              </Link>
              <button aria-label="Close" onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavGroup
              items={MAIN}
              label="Main"
              collapsed={false}
              pathname={pathname}
              onNav={() => setMobileOpen(false)}
            />
            <NavGroup
              items={WORKSPACE}
              label="Workspace"
              collapsed={false}
              pathname={pathname}
              onNav={() => setMobileOpen(false)}
            />
            <button
              onClick={logout}
              className="mt-auto flex items-center gap-2 text-sm text-muted-foreground p-2"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden">
        <FlowerBackground variant="dashboard" />
        {/* Header */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-xl border-b border-border">
          <div className="h-16 px-4 md:px-6 flex items-center gap-3">
            <button
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>

            {breadcrumb && (
              <nav className="hidden md:flex items-center gap-1.5 text-sm text-muted-foreground">
                {breadcrumb.map((c, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <span
                      className={cn(i === breadcrumb.length - 1 && "text-foreground font-medium")}
                    >
                      {c}
                    </span>
                    {i < breadcrumb.length - 1 && <span className="opacity-40">/</span>}
                  </span>
                ))}
              </nav>
            )}

            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setSearchOpen(true)}
                className="hidden md:inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-muted-foreground hover:border-foreground/20 transition-colors"
              >
                <Search className="h-4 w-4" /> Search
                <kbd className="ml-8 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  ⌘K
                </kbd>
              </button>

              <Link
                to="/jobs/new"
                preload="intent"
                className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background hover:bg-foreground/90 transition-colors"
              >
                <Plus className="h-4 w-4" /> Create Job
              </Link>

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5" />
                    {unread > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                    <div className="text-sm font-medium">Notifications</div>
                    <span className="text-xs text-muted-foreground">Realtime only</span>
                  </div>
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No notifications yet.
                  </div>
                </PopoverContent>
              </Popover>

              <button
                onClick={() => setAiOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-sm hover:bg-accent transition-colors"
              >
                <MessageSquare className="h-4 w-4" />{" "}
                <span className="hidden md:inline">Ask AI</span>
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-2 rounded-md p-1 hover:bg-accent">
                    <span className="grid place-items-center h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                      {initials}
                    </span>
                    <ChevronDown className="hidden md:inline h-4 w-4 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link to="/settings">Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/team">Team</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={logout}
                    className="flex cursor-pointer items-center gap-2"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {(title || subtitle) && (
            <div className="px-4 md:px-6 pb-5 pt-1">
              {title && <h1 className="text-2xl md:text-3xl font-semibold">{title}</h1>}
              {subtitle && (
                <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{subtitle}</p>
              )}
            </div>
          )}
        </header>

        <div className="p-4 md:p-6 flex-1">{children}</div>
      </div>

      {/* AI Drawer */}
      <AiDrawer open={aiOpen} onClose={() => setAiOpen(false)} />

      {/* Command palette */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0 gap-0">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidates, jobs, pages…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              Esc
            </kbd>
          </div>
          <div className="max-h-96 overflow-y-auto p-2">
            <SearchResults
              q={search}
              onPick={() => {
                setSearchOpen(false);
                setSearch("");
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NavGroup({
  items,
  label,
  collapsed,
  pathname,
  onNav,
}: {
  items: readonly { to: string; label: string; icon: ComponentType<{ className?: string }> }[];
  label: string;
  collapsed: boolean;
  pathname: string;
  onNav?: () => void;
}) {
  return (
    <div className="px-2 py-3">
      {!collapsed && (
        <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        {items.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || pathname.startsWith(to + "/");
          return (
            <Link
              key={to}
              to={to}
              preload="intent"
              onClick={onNav}
              title={collapsed ? label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SearchResults({ q, onPick }: { q: string; onPick: () => void }) {
  const query = q.trim().toLowerCase();
  const { data: candidates } = useFirestoreCandidates();
  const { data: jobs } = useFirestoreJobs();
  const cands = candidates
    .filter(
      (c) =>
        !query ||
        c.name.toLowerCase().includes(query) ||
        c.roleApplied.toLowerCase().includes(query),
    )
    .slice(0, 5);
  const js = jobs.filter((j) => !query || j.title.toLowerCase().includes(query)).slice(0, 4);
  const allPages: Array<{
    to: "/dashboard" | "/jobs" | "/candidates" | "/shortlist" | "/analytics" | "/settings";
    label: string;
  }> = [
    { to: "/dashboard", label: "Overview" },
    { to: "/jobs", label: "Jobs" },
    { to: "/candidates", label: "Candidates" },
    { to: "/shortlist", label: "Shortlist" },
    { to: "/analytics", label: "Analytics" },
    { to: "/settings", label: "Settings" },
  ];
  const pages = allPages.filter((p) => !query || p.label.toLowerCase().includes(query));

  return (
    <div className="space-y-3 py-1">
      <ResultSection title="Candidates">
        {cands.map((c) => (
          <Link
            key={c.id}
            to="/candidates/$id"
            params={{ id: c.id }}
            onClick={onPick}
            className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-accent"
          >
            <span className="grid place-items-center h-7 w-7 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {c.avatarInitials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{c.name}</div>
              <div className="text-xs text-muted-foreground truncate">{c.roleApplied}</div>
            </div>
            <span className="text-xs font-medium text-primary">{c.matchScore}%</span>
          </Link>
        ))}
      </ResultSection>
      <ResultSection title="Jobs">
        {js.map((j) => (
          <Link
            key={j.id}
            to="/jobs/$id"
            params={{ id: j.id }}
            onClick={onPick}
            className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-accent"
          >
            <Briefcase className="h-4 w-4 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{j.title}</div>
              <div className="text-xs text-muted-foreground">
                {j.department} · {j.location}
              </div>
            </div>
          </Link>
        ))}
      </ResultSection>
      <ResultSection title="Pages">
        {pages.map((p) => (
          <Link
            key={p.to}
            to={p.to}
            onClick={onPick}
            className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-accent"
          >
            <Search className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{p.label}</span>
          </Link>
        ))}
      </ResultSection>
      {cands.length + js.length + pages.length === 0 && (
        <div className="text-sm text-muted-foreground py-8 text-center">No results for "{q}"</div>
      )}
    </div>
  );
}

function ResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : !!children;
  if (!hasChildren) return null;
  return (
    <div>
      <div className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      {children}
    </div>
  );
}

const AI_PROMPTS = [
  "Summarize my current candidate pipeline.",
  "Which candidates need review?",
  "What skills are missing from the selected job?",
  "Compare confirmed candidates for an open role.",
  "Suggest interview questions for a selected candidate.",
];

function AiDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>([
    {
      role: "ai",
      text: "Ask me anything about your real jobs, uploaded candidates, gaps, or interview prep.",
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const send = async (text: string) => {
    if (!text.trim()) return;
    const nextMessages = [...messages, { role: "user" as const, text }];
    setMessages(nextMessages);
    setInput("");
    setThinking(true);
    try {
      const response = await askHireLens({
        data: {
          authToken: await getCurrentUserToken(),
          messages: nextMessages.map((message) => ({
            role: message.role === "ai" ? "assistant" : "user",
            content: message.text,
          })),
        },
      });
      setMessages((m) => [...m, { role: "ai", text: response.text }]);
    } catch (error) {
      setMessages((m) => [
        ...m,
        {
          role: "ai",
          text:
            error instanceof Error
              ? `I could not reach Groq: ${error.message}`
              : "I could not reach Groq right now.",
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={onClose} />
      <aside className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white border-l border-border flex flex-col animate-slide-in-right">
        <div className="h-16 px-4 flex items-center gap-2 border-b border-border">
          <HireLensMark size="md" />
          <div className="text-sm font-medium">HireLens AI Assistant</div>
          <button
            className="ml-auto text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setMessages([{ role: "ai", text: "Cleared. What next?" }])}
          >
            Clear
          </button>
          <button
            aria-label="Close"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                m.role === "ai" ? "bg-accent" : "ml-auto bg-primary text-primary-foreground",
              )}
            >
              {m.text}
            </div>
          ))}
          {thinking && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground animate-fade-in">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              HireLens is thinking…
            </div>
          )}
        </div>
        <div className="border-t border-border p-3">
          <div className="flex flex-wrap gap-1.5 pb-2">
            {AI_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => send(p)}
                className="text-xs px-2 py-1 rounded-full border border-border hover:bg-accent"
              >
                {p}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask HireLens AI…"
              className="flex-1 rounded-md border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={thinking}
              className="inline-flex items-center gap-1 rounded-md bg-foreground text-background px-3 py-2 text-sm disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
