import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = path.resolve(__dirname, '../../deploy/ops/patch-nginx-site.py');
const RUN = `import importlib.util, sys
spec = importlib.util.spec_from_file_location('p', sys.argv[1])
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
sys.stdout.write(m.patch(sys.stdin.read()))`;
const patch = (site: string) =>
  execFileSync('python3', ['-B', '-c', RUN, SCRIPT], { input: site, encoding: 'utf8' });

const server = (name: string) => `server {
    server_name ${name};
    location /p/ {
        auth_basic off;
        proxy_pass http://127.0.0.1:8790;
        proxy_set_header Host $host;
    }

    location /api/share/ {
        auth_basic off;
        proxy_pass http://127.0.0.1:8790;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8788;
    }

    location / {
        try_files $uri /index.html;
    }
}
`;

describe('patch-nginx-site.py', () => {
  it('nasmeruje /p/ na API vo všetkých server blokoch a odstráni verejný /api/share/', () => {
    const out = patch(server('a.example') + server('b.example'));
    expect(out).not.toContain('8790');
    expect(out).not.toContain('location /api/share/');
    expect(out.match(/proxy_pass http:\/\/127\.0\.0\.1:8788;/g)).toHaveLength(4);
    expect(out.match(/X-Forwarded-For \$proxy_add_x_forwarded_for;/g)).toHaveLength(4);
  });

  it('je idempotentný a nemení upstream iných ciest', () => {
    const other = `server {
    location /ine/ {
        proxy_pass http://127.0.0.1:8790;
    }
${server('x').split('\n').slice(1).join('\n')}`;
    const once = patch(other);
    expect(once).toMatch(/location \/ine\/ \{\s*proxy_pass http:\/\/127\.0\.0\.1:8790;/);
    expect(patch(once)).toBe(once);
  });
});
