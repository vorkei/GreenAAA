/** Exact replacements keep every solution a small, reviewable difference from the original app. */
export function patch(source: string, ...changes: [from: string, to: string][]): string {
  return changes.reduce((current, [from, to]) => {
    const parts = current.split(from);
    if (parts.length !== 2) throw new Error(`Patch target found ${parts.length - 1} times: ${JSON.stringify(from.slice(0, 80))}`);
    return parts.join(to);
  }, source);
}
