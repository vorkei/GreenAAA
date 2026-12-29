import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { repairErrors, skippedTooEarly } from './repair-guard';
import { publicOutput } from './redact';
import type { EvalStatus } from './results';

type Case = {
  id: string;
  kind: 'new' | 'edit' | 'repair';
  locale: 'sk' | 'cs' | 'en';
  baseline: { id: string; description: string; cause?: string } | null;
  checks: { action: string; expect: string; regression: boolean }[];
};
type Fixture = {
  id: string;
  kind: 'edit' | 'repair';
  locale: 'sk' | 'cs' | 'en';
  baseline: { id: string };
  files: { path: string; sha256: string }[];
  referenceFiles?: { path: string; sha256: string }[];
  referenceAltFiles?: { path: string; sha256: string }[];
  brokenFiles?: { path: string; sha256: string }[];
  solutionFiles?: Record<string, { path: string; sha256: string }[]>;
  expected: {
    projectBuild: string;
    referenceBuild: string;
    referenceAltBuild?: string;
    brokenBuild?: string;
    projectFailures?: number[];
    projectRegression?: string;
    projectNew?: string;
    projectBrowser?: string;
    referenceBrowser?: string;
    referenceAltBrowser?: string;
    brokenBrowser?: string;
    modes?: Record<string, { build: string; steps: EvalStatus[] }>;
  };
};
type Finding = { id: string; status: 'PASS' | 'FAIL'; output: string };

const root = resolve(import.meta.dirname, '../..');
const fixturesRoot = join(root, 'tests/fixtures/evals');
const cases = (JSON.parse(readFileSync(join(root, 'server/evals/generation/cases.json'), 'utf8')) as { cases: Case[] }).cases;
const expectedCases = cases.filter(item => item.kind === 'edit' || item.kind === 'repair');
const expectedIds = expectedCases.map(item => item.id).sort();
const requiredFiles = ['package.json', 'index.html', 'tsconfig.json', 'vite.config.ts', 'src/main.tsx', 'src/App.tsx', 'src/types.ts', 'src/data.ts', 'src/usePersistentState.ts', 'src/styles.css'];
const packageVersions = {
  dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
  devDependencies: { '@types/react': '^18.3.12', '@types/react-dom': '^18.3.1', typescript: '~5.6.2', vite: '^6.0.5' },
};

function walk(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function sha(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function checkHashes(fixtureRoot: string, folder: string, expected: { path: string; sha256: string }[]): string[] {
  const errors: string[] = [];
  const directory = join(fixtureRoot, folder);
  const actualPaths = walk(directory).map(path => relative(directory, path).split('\\').join('/')).sort();
  const expectedPaths = expected.map(file => file.path).sort();
  if (JSON.stringify(actualPaths) !== JSON.stringify(expectedPaths)) errors.push(`${folder} file list differs: actual=${actualPaths.join(',')} expected=${expectedPaths.join(',')}`);
  for (const file of expected) {
    const path = join(directory, file.path);
    if (!existsSync(path)) { errors.push(`${folder}/${file.path} is missing`); continue; }
    if (sha(path) !== file.sha256) errors.push(`${folder}/${file.path} SHA-256 differs`);
  }
  return errors;
}

function languageErrors(fixture: Fixture, projectRoot: string, files: string[]): string[] {
  const errors: string[] = [];
  const htmlPath = join(projectRoot, 'index.html');
  if (!existsSync(htmlPath)) return ['index.html is missing'];
  const html = readFileSync(htmlPath, 'utf8');
  if (!html.includes(`<html lang="${fixture.locale}">`)) errors.push(`index.html lang is not ${fixture.locale}`);
  const source = files.map(path => readFileSync(path, 'utf8')).join('\n');
  const visibleText = [...source.matchAll(/>([^<>{}]+)</g)].map(match => match[1]).join(' ') + ' ' + (html.match(/<title>(.*?)<\/title>/)?.[1] ?? '');
  if (fixture.locale !== 'en' && /\b(please|the|and|with|save|delete|open|closed|settings|submit|cancel)\b/i.test(visibleText)) {
    errors.push(`possible English UI text in ${fixture.locale} fixture`);
  }
  if (fixture.locale === 'en' && /\b(Pridať|Odobrať|Zobrazí|Přidej|Uložiť|Objednávka|Rezervácia)\b/.test(visibleText)) {
    errors.push('possible Slovak or Czech UI text in en fixture');
  }
  return errors;
}

function testIdErrors(browserCheck: string, projectPaths: string[]): string[] {
  const source = projectPaths.map(path => readFileSync(path, 'utf8')).join('\n');
  const exact = new Set<string>();
  const prefixes = new Set<string>();
  for (const match of source.matchAll(/data-testid\s*=\s*"([^"]+)"/g)) exact.add(match[1]);
  for (const match of source.matchAll(/data-testid\s*=\s*\{\s*'([^']+)'\s*\}/g)) exact.add(match[1]);
  for (const match of source.matchAll(/data-testid\s*=\s*\{\s*'([^']+)'\s*\+/g)) prefixes.add(match[1]);
  const checkSource = readFileSync(browserCheck, 'utf8');
  const errors: string[] = [];
  for (const match of checkSource.matchAll(/getByTestId\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const testId = match[1];
    const covered = exact.has(testId) || [...prefixes].some(prefix => testId.startsWith(prefix));
    if (!covered) errors.push(`browser-check uses data-testid "${testId}" absent from original project sources`);
  }
  return [...new Set(errors)];
}

function sequenceErrors(fixture: Fixture, caseItem: Case, browserCheck: string): string[] {
  const source = readFileSync(browserCheck, 'utf8');
  if (!/\bsequence\s*:/.test(source)) return [];
  const errors: string[] = [];
  if (/getByTestId|data-testid|app-ready/.test(source)) errors.push('sequence must use user-visible locators, not data-testid/app-ready');
  if (/from ['"]\.\/controls['"]/.test(source)) {
    const controlsPath = join(root, 'tools/evals/browser-checks/controls.ts');
    if (!existsSync(controlsPath)) errors.push('sequence imports the missing shared controls library');
    else if (/getByTestId|data-testid/.test(readFileSync(controlsPath, 'utf8'))) errors.push('shared controls library must not use data-testid');
  }
  const modes = fixture.expected.modes;
  for (const mode of ['project', 'reference', 'reference-alt', 'broken'] as const) {
    if (!modes?.[mode]) errors.push(`sequence is missing expected mode ${mode}`);
  }
  for (const [mode, expectation] of Object.entries(modes ?? {})) {
    if (expectation.build !== 'PASS') errors.push(`${mode} build must be PASS`);
    if (expectation.steps.length !== caseItem.checks.length) errors.push(`${mode} steps length differs from cases.json`);
    if (expectation.steps.some(status => !['PASS', 'FAIL', 'NOT TESTED', 'BLOCKED'].includes(status))) errors.push(`${mode} has an invalid step status`);
    if (mode === 'project' || mode === 'reference' || mode === 'reference-alt' || mode === 'broken' || /^(reference|broken)-/.test(mode)) continue;
    errors.push(`unknown solution mode ${mode}; use reference-* or broken-*`);
  }
  const project = modes?.project?.steps ?? [];
  let firstNew = true;
  let proofFailures = 0;
  caseItem.checks.forEach((check, index) => {
    const actual = project[index];
    if (check.regression) {
      if (actual !== 'PASS') errors.push(`project regression step ${index} must be PASS on a fresh app`);
      return;
    }
    if (firstNew) {
      if (actual !== 'FAIL') errors.push(`first independent project new step ${index} must be FAIL with a reason`);
      else proofFailures += 1;
      firstNew = false;
    } else if (actual === 'FAIL') proofFailures += 1;
    else if (actual !== 'NOT TESTED') errors.push(`dependent project step ${index} must be FAIL or NOT TESTED`);
  });
  if (!proofFailures) errors.push('project needs at least one reasoned FAIL on a new check');
  for (const [mode, expectation] of Object.entries(modes ?? {})) {
    if (mode === 'project' || mode === 'broken' || mode.startsWith('broken-')) continue;
    expectation.steps.forEach((status, index) => { if (status !== 'PASS') errors.push(`${mode} step ${index} must be PASS`); });
  }
  const broken = modes?.broken?.steps ?? [];
  const failures = broken.map((status, index) => ({ status, index })).filter(item => item.status === 'FAIL');
  const failureIndex = failures[0]?.index;
  if (failures.length !== 1 || failureIndex === undefined || !caseItem.checks[failureIndex]?.regression) errors.push('broken must have exactly one FAIL in a regression step');
  broken.forEach((status, index) => { if (status !== 'FAIL' && status !== 'PASS') errors.push(`broken step ${index} has invalid status`); });
  for (const [mode, expectation] of Object.entries(modes ?? {})) {
    if (!mode.startsWith('broken-')) continue;
    if (!expectation.steps.includes('FAIL')) errors.push(`${mode} negative control must declare a FAIL`);
    expectation.steps.forEach((status, index) => {
      if (status === 'BLOCKED') errors.push(`${mode} step ${index} must not be BLOCKED`);
    });
    if (skippedTooEarly(expectation.steps)) errors.push(`${mode} has NOT TESTED without an earlier FAIL`);
  }
  return errors;
}

function checkOne(id: string): Finding {
  const errors: string[] = [];
  const fixtureRoot = join(fixturesRoot, id);
  const caseItem = expectedCases.find(item => item.id === id);
  if (!caseItem) return { id, status: 'FAIL', output: 'ID is not an edit/repair case' };
  if (!existsSync(join(fixtureRoot, 'fixture.json'))) return { id, status: 'FAIL', output: 'fixture.json is missing' };
  let fixture: Fixture;
  try { fixture = JSON.parse(readFileSync(join(fixtureRoot, 'fixture.json'), 'utf8')) as Fixture; }
  catch (error) { return { id, status: 'FAIL', output: `invalid fixture.json: ${String(error)}` }; }
  if (fixture.id !== id || fixture.kind !== caseItem.kind || fixture.locale !== caseItem.locale || fixture.baseline.id !== caseItem.baseline?.id) errors.push('ID, kind, locale or baseline.id differs from cases.json');
  const projectRoot = join(fixtureRoot, 'project');
  const projectPaths = walk(projectRoot);
  const projectFiles = projectPaths.map(path => relative(projectRoot, path).split('\\').join('/'));
  if (projectFiles.length < 6 || projectFiles.length > 15) errors.push(`project has ${projectFiles.length} files, expected 6..15`);
  for (const required of requiredFiles) if (!projectFiles.includes(required)) errors.push(`missing ${required}`);
  if (!projectFiles.some(path => path.startsWith('src/components/') && path.endsWith('.tsx'))) errors.push('missing meaningful components');
  errors.push(...checkHashes(fixtureRoot, 'project', fixture.files));
  const requiredSolutions = fixture.kind === 'repair' ? ['reference'] : ['reference', 'reference-alt', 'broken'];
  const actualSolutions = readdirSync(fixtureRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== 'project')
    .map(entry => entry.name);
  const legacyManifests: Record<string, { path: string; sha256: string }[] | undefined> = {
    reference: fixture.referenceFiles,
    'reference-alt': fixture.referenceAltFiles,
    broken: fixture.brokenFiles,
  };
  const solutionFolders = [...new Set([
    ...requiredSolutions,
    ...actualSolutions,
    ...Object.keys(fixture.solutionFiles ?? {}),
    ...Object.entries(legacyManifests).filter(([, manifest]) => Boolean(manifest?.length)).map(([folder]) => folder),
  ])].sort();
  for (const folder of solutionFolders) {
    const files = walk(join(fixtureRoot, folder));
    const manifest = fixture.solutionFiles?.[folder] ?? legacyManifests[folder] ?? [];
    if (files.length === 0) {
      errors.push(`${fixture.kind} ${folder} is missing or empty`);
      continue;
    }
    errors.push(...checkHashes(fixtureRoot, folder, manifest));
    if (manifest.length === 0) errors.push(`${fixture.kind} ${folder} has no manifest hashes`);
    for (const file of manifest) {
      if (file.path === 'fixture.json' || file.path.startsWith(`${folder}/`) || file.path.includes('..')) errors.push(`invalid ${folder} file ${file.path}`);
    }
  }
  if (fixture.kind === 'repair') {
    errors.push(...repairErrors({ solutionFiles: fixture.solutionFiles, modes: fixture.expected.modes }));
    if (!fixture.expected.projectFailures?.length) errors.push('repair must declare at least one expected project failure');
    if (fixture.expected.referenceBuild !== 'PASS' || fixture.expected.projectBrowser !== 'FAIL' || fixture.expected.referenceBrowser !== 'PASS') errors.push('repair expected states are invalid');
  }
  if (fixture.kind === 'edit' && (fixture.expected.projectBuild !== 'PASS' || fixture.expected.projectRegression !== 'PASS' || fixture.expected.projectNew !== 'FAIL')) errors.push('edit expected states are invalid');
  const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8')) as { dependencies?: unknown; devDependencies?: unknown; scripts?: { build?: string } };
  if (JSON.stringify(pkg.dependencies) !== JSON.stringify(packageVersions.dependencies) || JSON.stringify(pkg.devDependencies) !== JSON.stringify(packageVersions.devDependencies)) errors.push('package versions differ from the common fixture contract');
  if (pkg.scripts?.build !== 'tsc --noEmit && vite build') errors.push('build script differs from shared project config');
  const allFiles = [...projectPaths, ...solutionFolders.flatMap(folder => walk(join(fixtureRoot, folder)))];
  for (const path of allFiles) {
    const content = readFileSync(path, 'utf8');
    const name = relative(fixtureRoot, path).split('\\').join('/');
    if (/data-testid|app-ready/.test(content) && (name.startsWith('project/') || fixture.kind === 'edit')) errors.push(`${name}: model hint or new-solution data-testid is forbidden`);
    if (/\b(window\s*\.\s*)?(confirm|alert|prompt)\s*\(/.test(content)) errors.push(`${name}: native confirm/alert/prompt call`);
    if (content.includes('localStorage') && (!content.includes('try') || !content.includes('catch'))) errors.push(`${name}: localStorage is not guarded`);
    const comments = content.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->/g) ?? [];
    if (comments.some(comment => /\b(cause|bug|fix|repair|TODO)\b/i.test(comment))) errors.push(`${name}: possible cause/fix comment`);
    if (caseItem.baseline?.cause && content.includes(caseItem.baseline.cause)) errors.push(`${name}: baseline.cause leaked`);
  }
  errors.push(...languageErrors(fixture, projectRoot, projectPaths));
  const browserCheck = join(root, 'tools/evals/browser-checks', `${id}.ts`);
  if (!existsSync(browserCheck)) errors.push('browser-checks file is missing');
  else {
    errors.push(...testIdErrors(browserCheck, projectPaths));
    if (fixture.kind === 'edit') errors.push(...sequenceErrors(fixture, caseItem, browserCheck));
  }
  return { id, status: errors.length ? 'FAIL' : 'PASS', output: errors.length ? errors.join('\n') : `${projectFiles.length} files; hashes, locale, structure and static rules OK` };
}

function main() {
  const args = process.argv.slice(2);
  const allowPartial = args.includes('--allow-partial');
  const json = args.includes('--json');
  const actualIds = existsSync(fixturesRoot) ? readdirSync(fixturesRoot).filter(id => statSync(join(fixturesRoot, id)).isDirectory()).sort() : [];
  const ids = allowPartial ? actualIds : expectedIds;
  const findings: Finding[] = [];
  const missing = expectedIds.filter(id => !actualIds.includes(id));
  const extra = actualIds.filter(id => !expectedIds.includes(id));
  if (!allowPartial && missing.length) findings.push({ id: 'dataset', status: 'FAIL', output: `missing IDs: ${missing.join(', ')}` });
  if (extra.length) findings.push({ id: 'dataset', status: 'FAIL', output: `unexpected IDs: ${extra.join(', ')}` });
  for (const id of ids) {
    try { findings.push(checkOne(id)); }
    catch (error) { findings.push({ id, status: 'FAIL', output: error instanceof Error ? error.message : String(error) }); }
  }
  for (const finding of findings) {
    finding.output = publicOutput(finding.output);
    if (json) process.stdout.write(`${JSON.stringify(finding)}\n`);
    else process.stdout.write(`${finding.status} ${finding.id}\n${finding.output}\n`);
  }
  const failed = findings.filter(finding => finding.status === 'FAIL').length;
  process.stdout.write(`SUMMARY fixtures=${ids.length} expected=40 failures=${failed} missing=${missing.length}\n`);
  if (failed || (!allowPartial && missing.length)) process.exitCode = 1;
}

main();
