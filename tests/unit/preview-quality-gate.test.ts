import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const quality = vi.hoisted(() => ({ checkGeneratedHtml: vi.fn() }));
vi.mock('../../src/features/workspace/previewQuality', () => quality);

import { useStore } from '../../src/stores/useAppStore';

describe('Instant Draft quality gate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    quality.checkGeneratedHtml.mockReset();
    useStore.getState().newProject();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('preukázaný nález zastaví uloženie aj Hotovo správu', async () => {
    quality.checkGeneratedHtml.mockResolvedValue({
      status: 'issues',
      issues: [{ kind: 'overflow', label: '', widths: [390] }],
    });
    useStore.getState().generate('CRM pre malý tím', 'saas');
    await vi.advanceTimersByTimeAsync(2200);

    expect(quality.checkGeneratedHtml).toHaveBeenCalledOnce();
    expect(useStore.getState().snapshots).toHaveLength(0);
    expect(useStore.getState().generating).toBe(false);
    expect(useStore.getState().messages.at(-1)?.text).toContain('neprešiel');
    expect(useStore.getState().messages.at(-1)?.text).not.toContain('Hotovo');
  });

  it('funkčný náhľad sa uloží až po kontrole', async () => {
    quality.checkGeneratedHtml.mockResolvedValue({ status: 'ok', issues: [] });
    useStore.getState().generate('CRM pre malý tím', 'saas');
    await vi.advanceTimersByTimeAsync(2200);

    expect(quality.checkGeneratedHtml).toHaveBeenCalledOnce();
    expect(useStore.getState().snapshots).toHaveLength(1);
  });

  it('neúspešná kontrola bez nálezu appku neblokuje, ale zaloguje rezervu', async () => {
    quality.checkGeneratedHtml.mockResolvedValue({ status: 'not-tested', reason: 'timeout', issues: [] });
    useStore.getState().generate('CRM pre malý tím', 'saas');
    await vi.advanceTimersByTimeAsync(2200);

    expect(quality.checkGeneratedHtml).toHaveBeenCalledOnce();
    expect(useStore.getState().snapshots).toHaveLength(1);
    expect(useStore.getState().console.some(entry => entry.txt.includes('Kontrola náhľadu neprebehla'))).toBe(true);
  });
});
