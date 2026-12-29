import { apiUrl } from '../../lib/api';
import { apiHeaders } from '../../lib/csrf';
import { uid } from '../../lib/utils';
import { filesToHtml, type VfsFile } from '../../lib/vfs/filesFor';
import { persistenceScope } from '../../services/persistence/db';
import { checkPreview, PREVIEW_CHECK_WIDTHS, type PreviewCheckOptions, type PreviewCheckResult } from './previewCheck';
import { injectPreviewStorage, previewStorageKey, readPreviewStorage } from './previewStorage';

export async function checkGeneratedHtml(html: string, projectId: string, options: PreviewCheckOptions = {}): Promise<PreviewCheckResult> {
  const scope = persistenceScope().databaseName;
  const copy = injectPreviewStorage(html, {
    token: uid() + uid(),
    entries: scope === null ? [] : readPreviewStorage(previewStorageKey(scope, projectId)),
    parentOrigin: window.location.origin,
  });
  return checkPreview(copy, options);
}

export async function checkGeneratedFiles(files: VfsFile[], projectId: string, options: PreviewCheckOptions = {}): Promise<PreviewCheckResult> {
  if (!files.some(file => file.name === 'src/main.tsx')) {
    return checkGeneratedHtml(filesToHtml(files), projectId, options);
  }
  const buildFiles = files
    .filter(file => /^(src\/|public\/)/.test(file.name) || /^(package\.json|index\.html|tsconfig\.json|vite\.config\.ts|README\.md)$/.test(file.name))
    .map(file => ({ path: file.name, content: file.content }));
  try {
    const aiBase = (import.meta.env?.VITE_AI_API_BASE ?? '').trim().replace(/\/+$/, '');
    const buildUrl = aiBase ? `${aiBase}/api/sandbox/build` : apiUrl('/api/sandbox/build');
    const response = await fetch(buildUrl, {
      method: 'POST',
      headers: apiHeaders(),
      body: JSON.stringify({ files: buildFiles }),
      signal: options.signal,
      credentials: 'include',
    });
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok || !value || typeof value !== 'object') {
      return { status: 'not-tested', reason: 'invalid-report', issues: [] };
    }
    const result = value as { ok?: unknown; html?: unknown };
    if (result.ok === false) {
      return {
        status: 'issues',
        issues: [{ kind: 'load', label: '', widths: [...(options.widths ?? PREVIEW_CHECK_WIDTHS)] }],
      };
    }
    if (result.ok !== true || typeof result.html !== 'string' || !result.html) {
      return { status: 'not-tested', reason: 'invalid-report', issues: [] };
    }
    return checkGeneratedHtml(result.html, projectId, options);
  } catch {
    return { status: 'not-tested', reason: options.signal?.aborted ? 'cancelled' : 'network', issues: [] };
  }
}
