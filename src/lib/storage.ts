const PREFIX = "hirelens:";

export const storage = {
  get<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // localStorage can be unavailable in private windows or restricted browser contexts.
    }
  },
  remove(key: string) {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(PREFIX + key);
  },
  clearAll() {
    if (typeof window === "undefined") return;
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => window.localStorage.removeItem(k));
  },
};

export const STORAGE_KEYS = {
  auth: "auth",
  onboarding: "onboarding",
  candidates: "candidates",
  jobs: "jobs",
  shortlist: "shortlist",
  compareIds: "compareIds",
  notes: "notes",
  integrations: "integrations",
  settings: "settings",
  notifications: "notifications",
  uploadComplete: "uploadComplete",
  pendingResumeReviews: "pendingResumeReviews",
} as const;
