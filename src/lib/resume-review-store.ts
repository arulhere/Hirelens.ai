import type { UploadResult } from "@/lib/resume-processing";
import { STORAGE_KEYS, storage } from "@/lib/storage";

export type PendingResumeReview = UploadResult & {
  jobId: string;
  resumeFileName: string;
  resumeMimeType?: string;
  resumePreviewId?: string;
};

export function getPendingReviews(): PendingResumeReview[] {
  return storage.get<PendingResumeReview[]>(STORAGE_KEYS.pendingResumeReviews, []);
}

export function savePendingReview(review: PendingResumeReview) {
  const current = getPendingReviews().filter((item) => item.candidateId !== review.candidateId);
  storage.set(STORAGE_KEYS.pendingResumeReviews, [review, ...current]);
}

export function getPendingReview(candidateId: string) {
  return getPendingReviews().find((item) => item.candidateId === candidateId) ?? null;
}

export function removePendingReview(candidateId: string) {
  storage.set(
    STORAGE_KEYS.pendingResumeReviews,
    getPendingReviews().filter((item) => item.candidateId !== candidateId),
  );
}
