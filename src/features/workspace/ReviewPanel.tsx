import { useEffect, useRef, useState } from 'react';
import { useStore, matchesReviewBase, resolveStagedRun } from '../../stores/useAppStore';
import { describeIssue, repairPrompt, type PreviewIssue } from './previewCheck';
import { checkGeneratedFiles } from './previewQuality';

const MAX_SHOWN = 3;
const MAX_PROMPT = 4000;

/** The visible counterpart to the existing compare-and-apply safety gate. */
export function ReviewPanel() {
  const review = useStore(state => state.pendingReview);
  const current = useStore(state => state.pendingReview ? matchesReviewBase(state, state.pendingReview.base) : true);
  const showDiff = useStore(state => state.setTab);
  const showCanvas = useStore(state => state.setMview);
  const approve = useStore(state => state.approveStagedRun);
  const reject = useStore(state => state.rejectStagedRun);
  const [checking, setChecking] = useState(false);
  const [issues, setIssues] = useState<PreviewIssue[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    setChecking(false);
    setIssues([]);
  }, [review?.runId]);

  if (!review) return null;
  const template = review.source === 'template';

  const apply = async () => {
    if (checking) return;
    const state = useStore.getState();
    const active = state.pendingReview;
    if (!active || active.runId !== review.runId) return;
    if (!matchesReviewBase(state, active.base)) {
      approve();
      return;
    }
    const resolved = resolveStagedRun(state, active);
    if (!resolved) {
      approve();
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    setChecking(true);
    setIssues([]);
    const started = performance.now();
    const outcome = await checkGeneratedFiles(resolved.nextFiles, state.projectId, { signal: controller.signal }).catch(() => ({
      status: 'not-tested' as const,
      reason: 'invalid-report' as const,
      issues: [],
    }));
    window.clearTimeout(timer);
    if (abortRef.current === controller) abortRef.current = null;
    if (!mountedRef.current || useStore.getState().pendingReview?.runId !== review.runId) return;
    setChecking(false);
    const duration = Math.round(performance.now() - started);
    const log = useStore.getState().log;
    if (outcome.status === 'not-tested') log(`Kontrola kandidáta neprebehla (${outcome.reason ?? 'neznámy dôvod'}; ${duration} ms).`, 'info');
    else log(`Kontrola kandidáta: ${outcome.status} (${duration} ms).`, outcome.status === 'issues' ? 'warn' : 'info');
    if (outcome.status === 'issues') {
      setIssues(outcome.issues);
      for (const issue of outcome.issues) log(`Kontrola kandidáta: ${describeIssue(issue)}`, 'warn');
      useStore.getState().toast('Náhľad neprešiel kontrolou. Zmeny sa nepoužili.', 'warn');
      return;
    }
    if (approve()) {
      const next = useStore.getState();
      void next.runSandbox();
      next.setTab('preview');
      next.setMview('canvas');
    }
  };

  const repair = () => {
    const correction = repairPrompt(issues);
    const next = [useStore.getState().promptDraft.trim(), correction].filter(Boolean).join('\n\n');
    if (next.length > MAX_PROMPT) {
      useStore.getState().toast('Oprava sa do správy nezmestí. Najprv ju skráť alebo odošli.', 'warn');
      return;
    }
    reject();
    useStore.getState().setPromptDraft(next);
    setIssues([]);
    window.requestAnimationFrame(() => document.getElementById('promptInput')?.focus());
  };

  return <section className="review-panel" aria-labelledby="review-title">
    <span className="section-eyebrow">Pripravené na tvoju kontrolu</span>
    <h3 id="review-title">{template ? review.title : 'Navrhované zmeny'}</h3>
    <p>{template ? 'Šablóna je pripravená bez AI volania.' : 'Agent pripravil súbory.'} Použi ich až po kontrole. Predchádzajúca verzia zostane v histórii.</p>
    {review.summary && <p>{review.summary}</p>}
    {!current && <p role="alert">Projekt sa od návrhu zmenil. Odmietni tento návrh a spusti novú úlohu.</p>}
    <button onClick={() => { showDiff('diff'); showCanvas('canvas'); }}>Skontrolovať rozdiel</button>
    <div className="review-files">{review.files.map(file => <details key={file.path}><summary><span className={'file-action ' + file.action}>{file.action === 'delete' ? '−' : file.action === 'modify' ? '~' : '+'}</span>{file.path}</summary>
      <small>{file.action === 'delete' ? 'Odstráni sa v novej verzii' : 'Navrhovaný obsah'}</small>
      {file.action !== 'delete' && <pre>{file.content}</pre>}</details>)}</div>
    {issues.length > 0 && <div className="preview-notice" id="previewQualityIssues" role="alert">
      <ul>{issues.slice(0, MAX_SHOWN).map((issue, index) => <li key={index}>{describeIssue(issue)}</li>)}</ul>
      <button type="button" onClick={repair}>Opraviť</button>
      <button type="button" onClick={() => setIssues([])} aria-label="Zavrieť nálezy kontroly" title="Zavrieť nálezy kontroly">✕</button>
    </div>}
    <div className="review-actions"><button onClick={reject}>Odmietnuť</button><button disabled={!current || checking} onClick={() => void apply()}>{checking ? 'Kontrolujem náhľad…' : 'Použiť zmeny'}</button></div>
  </section>;
}
