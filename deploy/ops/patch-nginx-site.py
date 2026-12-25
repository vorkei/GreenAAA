#!/usr/bin/env python3
"""Idempotently patch the LOV-DEVIL nginx site, validate it and reload nginx.

- /p/ is public (auth_basic off) and served by the API; /api/share/ needs a login and gets no exception,
- every proxied location appends the real client IP, which the rate limits rely on,
- the app itself may not be framed by other sites,
- the app and the API send HSTS and nosniff; the app also sends a Referrer-Policy.
The original file is restored when `nginx -t` rejects the result.
"""
import re
import subprocess
import sys
from pathlib import Path

XFF = "proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"
FRAME = "add_header X-Frame-Options SAMEORIGIN always;"
SHARED = (
    FRAME,
    'add_header Strict-Transport-Security "max-age=31536000" always;',
    "add_header X-Content-Type-Options nosniff always;",
)
# Not for /p/: shared pages already get a stricter policy from the API.
REFERRER = "add_header Referrer-Policy strict-origin-when-cross-origin always;"
PUBLIC = """    location /p/ {
        auth_basic off;
        proxy_pass http://127.0.0.1:8788;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        %s
    }

""" % XFF
API = re.compile(r"^[ \t]*location /api/ \{", re.M)
# /p/ on some servers was left pointing at the port of another service.
P_UPSTREAM = re.compile(r"(location /p/ \{[^{}]*?proxy_pass )[^;]+;")
# A location body without nested blocks, which is all this site uses.
LOCATION = re.compile(r"(location [^{}]*\{)([^{}]*)(\})")
APP = re.compile(r"(^[ \t]*location / \{)([^{}]*try_files[^{}]*\})", re.M)
SERVER = re.compile(r"^server \{.*?^\}", re.M | re.S)


def add_headers(match: "re.Match[str]") -> str:
    """nginx drops inherited add_header lines in a location that has its own, so both levels get them."""
    block = match.group(0)
    api = API.search(block)
    if not api:
        return block

    def in_app(app: "re.Match[str]") -> str:
        head, body = app.groups()
        missing = [h for h in (*SHARED, REFERRER) if h not in body]
        return head + "".join("\n        " + h for h in missing) + body

    outside = LOCATION.sub("", block)
    missing = [h for h in SHARED if h not in outside]
    if missing and FRAME in outside:
        # Four spaces mark the server level; lines inside a location are indented deeper.
        line = "\n    " + FRAME
        block = block.replace(line, line + "".join("\n    " + h for h in missing), 1)
    elif missing:
        block = block[: api.start()] + "".join("    " + h + "\n" for h in missing) + "\n" + block[api.start():]
    return APP.sub(in_app, block)


def patch(text: str) -> str:
    # Older deploys opened /api/share/ to anonymous visitors.
    text = re.sub(r"^[ \t]*location /api/share/ \{[^{}]*\}\n*", "", text, flags=re.M)
    text = P_UPSTREAM.sub(r"\1http://127.0.0.1:8788;", text)
    first = API.search(text)
    if first and "location /p/ {" not in text:
        text = text[: first.start()] + PUBLIC + text[first.start():]
        first = API.search(text)
    text = SERVER.sub(add_headers, text)

    def add_ip(match: "re.Match[str]") -> str:
        head, body, tail = match.groups()
        if "proxy_pass " not in body or "X-Forwarded-For" in body:
            return match.group(0)
        return head + re.sub(r"([ \t]*)(proxy_pass [^;]+;)", r"\1\2\n\1" + XFF.replace("\\", r"\\"), body, count=1) + tail

    return LOCATION.sub(add_ip, text)


def main() -> int:
    site = Path(sys.argv[1])
    original = site.read_text()
    updated = patch(original)
    if updated == original:
        print("nginx: bez zmeny")
        return 0
    site.write_text(updated)
    if subprocess.run(["nginx", "-t"]).returncode != 0:
        site.write_text(original)
        print("nginx: neplatná konfigurácia, pôvodný súbor obnovený", file=sys.stderr)
        return 1
    return subprocess.run(["systemctl", "reload", "nginx"]).returncode


if __name__ == "__main__":
    sys.exit(main())
