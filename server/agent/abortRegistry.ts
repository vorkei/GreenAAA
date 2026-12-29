/** Live abort controllers for running jobs. Single backend instance only — the
 * sandbox runner/queue has the same single-writer assumption. Kept apart from the
 * jobs router so the usage ledger can see which runs are still in progress. */
export const agentRunAbort = new Map<string, AbortController>();
