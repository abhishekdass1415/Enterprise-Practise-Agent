const millisecondsPerDay = 86_400_000;

export type EvidenceRetentionPolicy = {
  days: number | null;
  hold: boolean;
};

export type EvidenceRetentionAssessment = {
  status: 'preserve' | 'review-eligible';
  reason: 'hold' | 'unresolved' | 'default-preservation' | 'within-retention' | 'retention-elapsed';
  reviewAt: string | null;
};

/** Compute eligibility for review without opening, changing or removing evidence. */
export function assessEvidenceRetention(
  policy: EvidenceRetentionPolicy,
  record: { lastObservedAt: string | null; unresolved: boolean },
  now: Date = new Date(),
): EvidenceRetentionAssessment {
  const { days, hold } = policy;
  const current = now.getTime();
  if (typeof hold !== 'boolean' || !Number.isFinite(current)
      || (days !== null && (!Number.isSafeInteger(days) || days < 1 || days > 36_500))) {
    throw new Error('Invalid evidence retention policy or assessment clock');
  }
  if (hold) return { status: 'preserve', reason: 'hold', reviewAt: null };
  const observed = record.lastObservedAt === null ? NaN : Date.parse(record.lastObservedAt);
  if (record.unresolved || !Number.isFinite(observed) || observed > current
      || new Date(observed).toISOString() !== record.lastObservedAt) {
    return { status: 'preserve', reason: 'unresolved', reviewAt: null };
  }
  if (days === null) return { status: 'preserve', reason: 'default-preservation', reviewAt: null };
  const cutoff = observed + days * millisecondsPerDay;
  const reviewDate = new Date(cutoff);
  if (!Number.isFinite(reviewDate.getTime())) return { status: 'preserve', reason: 'unresolved', reviewAt: null };
  const reviewAt = reviewDate.toISOString();
  return current < cutoff
    ? { status: 'preserve', reason: 'within-retention', reviewAt }
    : { status: 'review-eligible', reason: 'retention-elapsed', reviewAt };
}
