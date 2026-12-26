// @vitest-environment node
/* Kontrola zhody commitu v deploy/vps-redeploy.sh (krok 0/7): pri nezhode runnera alebo workera sa nasadenie zastaví
   a nič nezmení. SSH je nahradené falošným príkazom; skript sa spúšťa skutočne s PARITY_ONLY=1. */
import { describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repo = path.resolve(__dirname, '../..');
const head = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

function runParity(runnerRev: string, workerRev: string, extraEnv: Record<string, string> = {}) {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'parity-ssh-'));
  // Falošný ssh: posledný argument je vzdialený príkaz; podľa neho vráti hodnotu.
  const fake = `#!/bin/sh
cmd="$(printf '%s' "$@")"
case "$cmd" in
  *SANDBOX_WORKER_IMAGE*) echo "lov-devil-sandbox:test" ;;
  *DOCKER_HOST*) echo "${workerRev}" ;;
  *"docker inspect"*) echo "${runnerRev}" ;;
esac
`;
  const ssh = path.join(bin, 'ssh');
  fs.writeFileSync(ssh, fake, { mode: 0o755 });
  const res = spawnSync('bash', [path.join(repo, 'deploy/vps-redeploy.sh'), 'test-host'], {
    cwd: repo, encoding: 'utf8',
    env: { PATH: `${bin}:${process.env.PATH}`, HOME: process.env.HOME ?? '', PARITY_ONLY: '1', ...extraEnv },
  });
  fs.rmSync(bin, { recursive: true, force: true });
  return res;
}

describe('deploy: zhoda commitu API, runnera a workera', () => {
  it('pri rovnakom commite prejde kontrola a nasadenie sa nespustí (PARITY_ONLY)', () => {
    const res = runParity(head, head);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Iba kontrola zhody');
  });

  it('pri nezhode runnera sa nasadenie zastaví s exit 1 a správou STOP', () => {
    const res = runParity('0000000000000000000000000000000000000000', head);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('STOP');
    expect(res.stdout).not.toContain('Iba kontrola zhody');
  });

  it('pri nezhode workera sa nasadenie zastaví', () => {
    const res = runParity(head, '1111111111111111111111111111111111111111');
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('STOP');
  });

  it('kontrola sa nedá vypnúť premennou prostredia', () => {
    const res = runParity('0000000000000000000000000000000000000000', head, { PARITY_SMOKE_SKIP: '1', GITHUB_ACTIONS: 'true', CI: 'true' });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('STOP');
  });

  it('chýbajúca revízia (obraz neexistuje) sa berie ako nezhoda', () => {
    const res = runParity('', head);
    expect(res.status).toBe(1);
  });
});
