import type { EvalStatus } from './results';

export type { EvalStatus } from './results';

export type AttemptRecord = {
  caseId: string;
  kind: 'edit' | 'repair';
  attempt: number;
  status: EvalStatus;
  regressionStatus?: EvalStatus;
  newFeatureStatus?: EvalStatus;
  durationMs?: number;
  mode: 'mock' | 'recorded';
};

/** The only fields that may reach a report file. Raw tool or model output can hold keys, personal data or the solution. */
export function publicAttempt({ caseId, kind, attempt, status, regressionStatus, newFeatureStatus, durationMs, mode }: AttemptRecord): AttemptRecord {
  return { caseId, kind, attempt, status, regressionStatus, newFeatureStatus, durationMs, mode };
}

export type MetricValue = { pass: number; total: number; rate: number | null };
export type EvalMetrics = {
  totalCases: number;
  firstPass: MetricValue;
  afterRepair: MetricValue;
  editWithoutRegression: MetricValue;
  failedCases: number;
  notTestedCases: number;
  blockedCases: number;
  timedAttempts: number;
  averageMs: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
};

function metric(pass: number, total: number): MetricValue {
  return { pass, total, rate: total === 0 ? null : pass / total };
}

function percentile(values: number[], fraction: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(fraction * sorted.length) - 1))];
}

export function summarizeAttempts(attempts: AttemptRecord[]): EvalMetrics {
  const caseIds = [...new Set(attempts.map(attempt => attempt.caseId))].sort();
  const firstPass = caseIds.filter(id => {
    const first = attempts.filter(attempt => attempt.caseId === id).sort((a, b) => a.attempt - b.attempt)[0];
    return first?.status === 'PASS';
  }).length;
  const afterRepair = caseIds.filter(id => attempts.some(attempt => attempt.caseId === id && attempt.attempt > 1 && attempt.status === 'PASS')).length;
  const editIds = caseIds.filter(id => attempts.some(attempt => attempt.caseId === id && attempt.kind === 'edit'));
  const editWithoutRegression = editIds.filter(id => attempts.some(attempt => attempt.caseId === id && attempt.kind === 'edit' && attempt.newFeatureStatus === 'PASS' && attempt.regressionStatus === 'PASS')).length;

  let failedCases = 0;
  let notTestedCases = 0;
  let blockedCases = 0;
  for (const id of caseIds) {
    const records = attempts.filter(attempt => attempt.caseId === id);
    if (records.some(attempt => attempt.status === 'PASS')) continue;
    if (records.some(attempt => attempt.status === 'FAIL')) failedCases += 1;
    else if (records.some(attempt => attempt.status === 'BLOCKED')) blockedCases += 1;
    else if (records.some(attempt => attempt.status === 'NOT TESTED')) notTestedCases += 1;
  }

  const times = attempts.map(attempt => attempt.durationMs).filter((value): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0);
  return {
    totalCases: caseIds.length,
    firstPass: metric(firstPass, caseIds.length),
    afterRepair: metric(afterRepair, caseIds.length),
    editWithoutRegression: metric(editWithoutRegression, editIds.length),
    failedCases,
    notTestedCases,
    blockedCases,
    timedAttempts: times.length,
    averageMs: times.length ? times.reduce((sum, value) => sum + value, 0) / times.length : null,
    p50Ms: percentile(times, 0.5),
    p95Ms: percentile(times, 0.95),
  };
}
