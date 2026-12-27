type Hash = { path: string; sha256: string };
export type RepairFixture = {
  solutionFiles?: Record<string, Hash[]>;
  modes?: Record<string, { build: string; steps: string[] }>;
};

/** A dependent step may be skipped only after an earlier step of the same run failed. */
export function skippedTooEarly(steps: string[]): boolean {
  return steps.some((status, index) => status === 'NOT TESTED' && !steps.slice(0, index).includes('FAIL'));
}

export function repairErrors({ solutionFiles = {}, modes = {} }: RepairFixture): string[] {
  const errors: string[] = [];
  for (const mode of ['reference', 'reference-alt', 'broken']) if (!solutionFiles[mode]?.length) errors.push(`repair ${mode} is missing`);
  if (solutionFiles.reference && JSON.stringify(solutionFiles.reference) === JSON.stringify(solutionFiles['reference-alt'])) {
    errors.push('repair reference and reference-alt are identical');
  }
  if (!modes.project?.steps.includes('FAIL')) errors.push('repair project must FAIL, otherwise the fault is not shown');
  for (const [mode, { steps }] of Object.entries(modes)) {
    if (skippedTooEarly(steps)) errors.push(`${mode} has NOT TESTED without an earlier FAIL`);
    if (mode.startsWith('reference')) steps.forEach((status, index) => { if (status !== 'PASS') errors.push(`${mode} step ${index} must be PASS`); });
    if (mode.startsWith('broken') && !steps.includes('FAIL')) errors.push(`${mode} must declare a FAIL`);
  }
  return errors;
}
