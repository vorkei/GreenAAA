#!/usr/bin/env python3
"""PROTOTYP. Vydanie VORKEI: manifest z CI a brána, ktorá pustí iba vydanie podpísané vlastníkom.

  manifest  CI: z troch OCI archívov a výsledkov kontrol vytvorí release.json
  init      server: založí prázdny stav (iba raz)
  begin     server: overí podpis a obsah, spotrebuje schválenie a vypíše, čo sa má spustiť
  finish    server: uzavrie nasadenie (ok | failed)
  audit     server: skontroluje, že záznamy na seba nadväzujú

Nástroj sám nič nespúšťa, nesťahuje a nepozná Docker. Nepoužíva sa v produkcii.
"""
import argparse
import base64
import datetime
import fcntl
import hashlib
import io
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile

NAMESPACE = "vorkei-release-v1"
ROLES = ("api", "runner", "worker")
REVISION = "org.opencontainers.image.revision"
SK_KEYS = ("sk-ssh-ed25519@openssh.com", "sk-ecdsa-sha2-nistp256@openssh.com")
TOUCH, PIN = 0x01, 0x04
MAX_JSON = 1 << 20
MAX_ARCHIVE = 2 << 30
CLOCK_SKEW = 120
SHA1, SHA256 = r"[0-9a-f]{40}", r"[0-9a-f]{64}"


class Deny(Exception):
    pass


def need(condition, reason):
    if not condition:
        raise Deny(reason)


def matches(pattern, value):
    return isinstance(value, str) and re.fullmatch(pattern, value) is not None


def positive(value):
    return type(value) is int and value > 0


# --- čítanie bez dôvery ---

def open_file(path, name):
    """Iba obyčajný súbor; odkaz ani rúra neprejdú."""
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError as error:
        raise Deny(f"{name} sa nedá otvoriť ({error.strerror})")
    if not stat.S_ISREG(os.fstat(fd).st_mode):
        os.close(fd)
        raise Deny(f"{name} nie je obyčajný súbor")
    return os.fdopen(fd, "rb")


def read_small(path, name):
    with open_file(path, name) as handle:
        data = handle.read(MAX_JSON + 1)
    need(len(data) <= MAX_JSON, f"{name} je príliš veľký")
    return data


def parse(data, name, keys=None):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            need(key not in result, f"{name}: kľúč {key!r} je uvedený dvakrát")
            result[key] = value
        return result
    try:
        value = json.loads(data, object_pairs_hook=unique)
    except (ValueError, RecursionError):
        raise Deny(f"{name} nie je platný JSON")
    need(isinstance(value, dict), f"{name} nie je objekt")
    if keys is not None:
        need(set(value) == set(keys), f"{name}: nečakané alebo chýbajúce polia {sorted(set(value) ^ set(keys))}")
    return value


# --- OCI archív ---

def inspect_archive(path, role):
    """Prepočíta každý blob a vráti digesty, revíziu a SBOM. Názvom ani značkám neverí."""
    blobs, small, index, legacy = set(), {}, None, None
    try:
        with tarfile.open(path, "r:") as tar:
            for member in tar:
                if member.isdir():
                    continue
                need(member.isreg(), f"{role}: archív obsahuje odkaz alebo zariadenie")
                blob = re.fullmatch(rf"blobs/sha256/({SHA256})", member.name)
                if not blob:
                    if member.name == "index.json":
                        need(index is None and member.size <= MAX_JSON, f"{role}: neplatný index.json")
                        index = tar.extractfile(member).read()
                    elif member.name == "manifest.json":
                        need(legacy is None and member.size <= MAX_JSON, f"{role}: neplatný manifest.json")
                        legacy = tar.extractfile(member).read()
                    else:
                        need(member.name == "oci-layout", f"{role}: nečakaný súbor {member.name!r} v archíve")
                    continue
                need(blob[1] not in blobs, f"{role}: blob je v archíve dvakrát")
                digest, kept = hashlib.sha256(), []
                source = tar.extractfile(member)
                for chunk in iter(lambda: source.read(1 << 20), b""):
                    digest.update(chunk)
                    if member.size <= MAX_JSON:
                        kept.append(chunk)
                need(digest.hexdigest() == blob[1], f"{role}: obsah nesedí s digestom {blob[1][:12]}")
                blobs.add(blob[1])
                if kept:
                    small[blob[1]] = b"".join(kept)
    except (tarfile.TarError, EOFError, OSError):
        raise Deny(f"{role}: archív sa nedá prečítať")
    need(index is not None, f"{role}: chýba index.json")

    def load(descriptor, what):
        digest = descriptor.get("digest") if isinstance(descriptor, dict) else None
        need(matches(f"sha256:{SHA256}", digest) and digest[7:] in small, f"{role}: chýba {what}")
        return parse(small[digest[7:]], f"{role}: {what}")

    try:
        top = parse(index, f"{role}: index.json")["manifests"]
        need(len(top) == 1, f"{role}: archív má mať jeden obraz")
        entries = load(top[0], "index obrazu")["manifests"]
        attached = [e for e in entries if (e.get("annotations") or {}).get("vnd.docker.reference.type") == "attestation-manifest"]
        images = [e for e in entries if e not in attached]
        need(len(images) == 1, f"{role}: archív má mať jednu platformu")
        manifest = load(images[0], "manifest")
        config = load(manifest["config"], "konfigurácia")
        for layer in manifest["layers"]:
            need(layer["digest"][7:] in blobs, f"{role}: chýba vrstva")
        sbom = [
            layer["digest"] for entry in attached
            if entry["annotations"].get("vnd.docker.reference.digest") == images[0]["digest"]
            for layer in load(entry, "príloha")["layers"]
            if (layer.get("annotations") or {}).get("in-toto.io/predicate-type") == "https://spdx.dev/Document"
        ]
        need(len(sbom) == 1 and sbom[0][7:] in blobs, f"{role}: chýba SBOM")
        # Klasické úložisko Dockera číta manifest.json, nie index. Musí preto ukazovať na ten istý obraz.
        expected = legacy_manifest(manifest)
        need(legacy in (None, expected), f"{role}: manifest.json nesedí s overeným obrazom")
        return {
            "legacy": legacy, "expected_legacy": expected,
            "index_digest": top[0]["digest"], "manifest_digest": images[0]["digest"],
            "config_digest": manifest["config"]["digest"], "sbom_digest": sbom[0],
            "platform": f"{config['os']}/{config['architecture']}",
            "revision": ((config.get("config") or {}).get("Labels") or {}).get(REVISION),
        }
    except (KeyError, TypeError, AttributeError):
        raise Deny(f"{role}: archív nemá platnú štruktúru")


def legacy_manifest(manifest):
    def blob(digest):
        return "blobs/sha256/" + digest[7:]
    entry = {"Config": blob(manifest["config"]["digest"]), "RepoTags": None, "Layers": [blob(layer["digest"]) for layer in manifest["layers"]]}
    return json.dumps([entry], separators=(",", ":")).encode()


def add_legacy_manifest(path, role):
    """Iba v CI, pred výpočtom súčtu a podpisom."""
    found = inspect_archive(path, role)
    if found["legacy"] is None:
        info = tarfile.TarInfo("manifest.json")
        info.size, info.mode = len(found["expected_legacy"]), 0o644
        with tarfile.open(path, "a:") as tar:
            tar.addfile(info, io.BytesIO(found["expected_legacy"]))


def describe(path, role, commit):
    found = inspect_archive(path, role)
    need(found.pop("legacy") == found.pop("expected_legacy"), f"{role}: chýba manifest.json")
    need(found.pop("revision") == commit, f"{role}: obraz nie je z commitu {commit[:12]}")
    need(found["platform"] == "linux/amd64", f"{role}: nesprávna platforma {found['platform']}")
    return found


def hash_file(handle, target=None):
    digest, size = hashlib.sha256(), 0
    for chunk in iter(lambda: handle.read(1 << 20), b""):
        size += len(chunk)
        need(size <= MAX_ARCHIVE, "archív je príliš veľký")
        digest.update(chunk)
        if target:
            target.write(chunk)
    return digest.hexdigest()


def check_manifest(manifest, required):
    need(type(manifest["schema"]) is int and manifest["schema"] == 1, "release.json: neznáma schéma")
    need(matches(SHA1, manifest["commit"]), "release.json: neplatný commit")
    need(positive(manifest["run_id"]) and positive(manifest["run_attempt"]), "release.json: neplatný beh")
    for group in ("checks", "images"):
        need(isinstance(manifest[group], dict), f"release.json: neplatné pole {group}")
    for job in required:
        need(manifest["checks"].get(job) == "success", f"kontrola {job} neprešla")
    need(all(value == "success" for value in manifest["checks"].values()), "niektorá kontrola neprešla")
    need(set(manifest["images"]) == set(ROLES), "release.json: musia byť presne tri obrazy")


MANIFEST_KEYS = ("schema", "commit", "run_id", "run_attempt", "checks", "images")


def command_manifest(args):
    checks = parse(read_small(args.checks, "kontroly"), "kontroly")
    images = {}
    need(matches(SHA1, args.commit), "neplatný commit")
    for role in ROLES:
        path = os.path.join(args.dir, f"{role}.tar")
        add_legacy_manifest(path, role)
        with open_file(path, f"{role}.tar") as handle:
            images[role] = {"archive_sha256": hash_file(handle)}
        images[role].update(describe(path, role, args.commit))
    manifest = {"schema": 1, "commit": args.commit, "run_id": args.run_id, "run_attempt": args.run_attempt, "checks": checks, "images": images}
    check_manifest(manifest, args.required.split(","))
    write_atomic(os.path.join(args.dir, "release.json"), json.dumps(manifest, indent=1, sort_keys=True) + "\n")


# --- pravidlá a stav na serveri ---

POLICY_KEYS = ("environment", "server_id", "principal", "allowed_signers", "revoked_keys", "state_dir", "max_ttl_seconds", "required_checks", "ssh_keygen")


def trusted(path, name):
    """Súbor aj jeho priečinok smie meniť iba root (v teste používateľ, ktorý bránu spustil)."""
    for target in (path, os.path.dirname(os.path.abspath(path))):
        try:
            info = os.lstat(target)
        except OSError:
            raise Deny(f"{name} chýba")
        need(not stat.S_ISLNK(info.st_mode), f"{name}: odkaz nie je povolený")
        need(info.st_uid in (0, os.geteuid()) and not info.st_mode & 0o022, f"{name}: nesprávne práva alebo vlastník")


def load_policy(path):
    trusted(path, "pravidlá")
    policy = parse(read_small(path, "pravidlá"), "pravidlá", POLICY_KEYS)
    for key in ("allowed_signers", "revoked_keys"):
        trusted(policy[key], key)
    need(positive(policy["max_ttl_seconds"]) and policy["max_ttl_seconds"] <= 86400, "pravidlá: platnosť najviac 24 h")
    need(isinstance(policy["required_checks"], list) and policy["required_checks"], "pravidlá: chýbajú povinné kontroly")
    return policy


def write_atomic(path, text):
    fd, temporary = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)))
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        handle.write(text)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)
    sync_dir(os.path.dirname(os.path.abspath(path)))


def sync_dir(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


class State:
    def __init__(self, policy):
        self.dir = policy["state_dir"]
        self.file, self.log = os.path.join(self.dir, "state.json"), os.path.join(self.dir, "audit.log")
        self.nonces, self.releases = os.path.join(self.dir, "nonces"), os.path.join(self.dir, "releases")

    def create(self):
        os.makedirs(self.dir, mode=0o700, exist_ok=True)
        need(not os.listdir(self.dir), "stav už existuje, init ho neprepíše")
        os.mkdir(self.nonces, 0o700)
        os.mkdir(self.releases, 0o700)
        self.data = {"current": None, "pending": None, "history": []}
        self.audit("init")
        self.save()

    def lock(self):
        trusted(self.dir, "stav")
        self.handle = os.open(self.dir, os.O_RDONLY)
        fcntl.flock(self.handle, fcntl.LOCK_EX)
        self.data = parse(read_small(self.file, "stav"), "stav", ("current", "pending", "history"))
        for path in (self.nonces, self.releases):
            need(os.path.isdir(path), "stav nie je úplný")

    def save(self):
        write_atomic(self.file, json.dumps(self.data, sort_keys=True))

    def lines(self):
        try:
            with open(self.log, "rb") as handle:
                return handle.read().splitlines()
        except FileNotFoundError:
            return []

    def audit(self, event, **details):
        lines = self.lines()
        record = {"at": now().isoformat(), "event": event, "previous": hashlib.sha256(lines[-1]).hexdigest() if lines else None, **details}
        with open(self.log, "ab") as handle:
            handle.write(json.dumps(record, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode() + b"\n")
            handle.flush()
            os.fsync(handle.fileno())


def now():
    return datetime.datetime.now(datetime.timezone.utc)


def moment(value, name):
    need(matches(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", value), f"schválenie: neplatný čas {name}")
    try:
        return datetime.datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
    except ValueError:
        raise Deny(f"schválenie: neplatný čas {name}")


# --- podpis ---

def signature_flags(armored):
    """Typ kľúča a príznaky z podpisu. Volá sa až po overení, príznaky sú pod podpisom."""
    body = re.fullmatch(rb"-----BEGIN SSH SIGNATURE-----\s+([A-Za-z0-9+/=\s]+)-----END SSH SIGNATURE-----\s*", armored)
    need(body, "podpis nemá platný formát")
    try:
        data = base64.b64decode(b"".join(body[1].split()), validate=True)
    except ValueError:
        raise Deny("podpis nemá platný formát")

    def field(source, offset):
        need(offset + 4 <= len(source), "podpis je neúplný")
        end = offset + 4 + int.from_bytes(source[offset:offset + 4], "big")
        need(end <= len(source), "podpis je neúplný")
        return source[offset + 4:end], end

    need(data[:10] == b"SSHSIG\x00\x00\x00\x01", "podpis má neznámu verziu")
    offset, fields = 10, []
    for _ in range(5):
        value, offset = field(data, offset)
        fields.append(value)
    need(offset == len(data), "podpis má údaje navyše")
    kind, _ = field(fields[0], 0)
    inner, position = field(fields[4], 0)
    need(kind == inner and kind.decode("ascii", "replace") in SK_KEYS, "podpis nie je z hardvérového kľúča")
    _, position = field(fields[4], position)
    need(len(fields[4]) == position + 5, "podpis je neúplný")
    return fields[4][position]


def verify_signature(policy, message, signature):
    with tempfile.TemporaryDirectory() as directory:
        path = os.path.join(directory, "sig")
        with open(path, "wb") as handle:
            handle.write(signature)
        try:
            result = subprocess.run(
                [policy["ssh_keygen"], "-Y", "verify", "-f", policy["allowed_signers"], "-I", policy["principal"],
                 "-n", NAMESPACE, "-s", path, "-r", policy["revoked_keys"]],
                input=message, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={"PATH": "/usr/bin:/bin"}, timeout=30)
        except (OSError, subprocess.TimeoutExpired):
            raise Deny("podpis sa nedá overiť")
    need(result.returncode == 0, "podpis nie je platný alebo kľúč nie je povolený")
    flags = signature_flags(signature)
    need(flags & TOUCH, "podpis vznikol bez dotyku")
    need(flags & PIN, "podpis vznikol bez PIN")


# --- brána ---

APPROVAL_KEYS = ("schema", "purpose", "action", "environment", "server_id", "commit", "release_sha256", "previous_release_sha256", "issued_at", "expires_at", "nonce")


def check_approval(approval, policy, state, manifest, release_sha256):
    need(type(approval["schema"]) is int and approval["schema"] == 1, "schválenie: neznáma schéma")
    need(approval["purpose"] == "vorkei-release", "schválenie: iný účel")
    need(approval["environment"] == policy["environment"], "schválenie: iné prostredie")
    need(approval["server_id"] == policy["server_id"], "schválenie: iný server")
    need(approval["release_sha256"] == release_sha256, "schválenie nepatrí k tomuto release.json")
    need(approval["commit"] == manifest["commit"], "schválenie: iný commit")
    need(matches(SHA256, approval["nonce"]), "schválenie: neplatný nonce")
    issued, expires, present = moment(approval["issued_at"], "vydania"), moment(approval["expires_at"], "konca"), now()
    need(issued <= present + datetime.timedelta(seconds=CLOCK_SKEW), "schválenie je z budúcnosti")
    need(issued < expires and expires - issued <= datetime.timedelta(seconds=policy["max_ttl_seconds"]), "schválenie: nedovolená platnosť")
    need(present < expires, "schválenie už neplatí")
    need(not os.path.lexists(os.path.join(state.nonces, approval["nonce"])), "schválenie už bolo použité")
    current = state.data["current"]
    need(approval["previous_release_sha256"] == (current["release_sha256"] if current else None), "schválenie: na serveri beží iná verzia")
    newer = not current or (manifest["run_id"], manifest["run_attempt"]) > (current["run_id"], current["run_attempt"])
    if approval["action"] == "deploy":
        need(newer, "vydanie nie je novšie než bežiace; treba podpísaný návrat")
    else:
        need(approval["action"] == "rollback", "schválenie: neznáma akcia")
        need(current and release_sha256 != current["release_sha256"] and release_sha256 in state.data["history"], "návrat: toto vydanie tu nebežalo")


def begin(policy, state, source):
    need(state.data["pending"] is None, "predošlé nasadenie je nedokončené")
    approval_bytes = read_small(os.path.join(source, "approval.json"), "approval.json")
    signature = read_small(os.path.join(source, "approval.json.sig"), "approval.json.sig")
    verify_signature(policy, approval_bytes, signature)
    approval = parse(approval_bytes, "schválenie", APPROVAL_KEYS)
    release_bytes = read_small(os.path.join(source, "release.json"), "release.json")
    release_sha256 = hashlib.sha256(release_bytes).hexdigest()
    need(approval["release_sha256"] == release_sha256, "schválenie nepatrí k tomuto release.json")
    manifest = parse(release_bytes, "release.json", MANIFEST_KEYS)
    check_manifest(manifest, policy["required_checks"])
    check_approval(approval, policy, state, manifest, release_sha256)

    # Najprv vlastná kópia, potom kontrola kópie. Zmena zdroja po kontrole už nič neovplyvní.
    work = tempfile.mkdtemp(dir=state.releases, prefix="work-")
    try:
        for role in ROLES:
            target = os.path.join(work, f"{role}.tar")
            with open_file(os.path.join(source, f"{role}.tar"), f"{role}.tar") as handle, open(target, "wb") as copy:
                actual = hash_file(handle, copy)
                copy.flush()
                os.fsync(copy.fileno())
            entry = manifest["images"][role]
            need(isinstance(entry, dict) and entry.get("archive_sha256") == actual, f"{role}: archív nesedí s manifestom")
            need({"archive_sha256": actual, **describe(target, role, manifest["commit"])} == entry, f"{role}: obsah archívu nesedí s manifestom")
        for name, data in (("release.json", release_bytes), ("approval.json", approval_bytes), ("approval.json.sig", signature)):
            with open(os.path.join(work, name), "wb") as handle:
                handle.write(data)
        final = os.path.join(state.releases, release_sha256)
        # Schválenie sa spotrebuje pred akoukoľvek zmenou; po výpadku treba nový podpis.
        try:
            os.close(os.open(os.path.join(state.nonces, approval["nonce"]), os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
        except FileExistsError:
            raise Deny("schválenie už bolo použité")
        sync_dir(state.nonces)
        shutil.rmtree(final, ignore_errors=True)
        os.rename(work, final)
    except BaseException:
        shutil.rmtree(work, ignore_errors=True)
        raise
    entry = {"release_sha256": release_sha256, "commit": manifest["commit"], "run_id": manifest["run_id"], "run_attempt": manifest["run_attempt"]}
    state.data["pending"] = {**entry, "action": approval["action"]}
    state.audit("begin", action=approval["action"], nonce=approval["nonce"], signature_sha256=hashlib.sha256(signature).hexdigest(), **entry)
    state.save()
    return {**entry, "action": approval["action"], "images": {
        role: {**manifest["images"][role], "archive": os.path.join(final, f"{role}.tar")} for role in ROLES}}


def finish(state, result):
    pending = state.data["pending"]
    need(pending, "žiadne nasadenie neprebieha")
    if result == "ok":
        entry = {key: pending[key] for key in ("release_sha256", "commit", "run_id", "run_attempt")}
        history = [item for item in state.data["history"] if item != entry["release_sha256"]]
        # Zostáva bežiace a jedno predošlé vydanie.
        state.data.update(current=entry, history=(history + [entry["release_sha256"]])[-2:])
    state.data["pending"] = None
    state.audit("finish", result=result, release_sha256=pending["release_sha256"], commit=pending["commit"])
    state.save()
    for name in os.listdir(state.releases):
        if name not in state.data["history"]:
            shutil.rmtree(os.path.join(state.releases, name))


def check_audit(state):
    previous = None
    lines = state.lines()
    need(lines, "audit je prázdny")
    for number, line in enumerate(lines, 1):
        need(parse(line, f"audit, riadok {number}").get("previous") == previous, f"audit, riadok {number}: nenadväzuje")
        previous = hashlib.sha256(line).hexdigest()
    return {"records": len(lines), "head": previous}


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("manifest")
    make.add_argument("--dir", required=True)
    make.add_argument("--commit", required=True)
    make.add_argument("--run-id", type=int, required=True)
    make.add_argument("--run-attempt", type=int, required=True)
    make.add_argument("--checks", required=True)
    make.add_argument("--required", default="secrets,test,postgres,sandbox-docker,deploy-rehearsal,production-images")
    for name in ("init", "begin", "finish", "audit"):
        commands.add_parser(name).add_argument("--policy", required=True)
    commands.choices["begin"].add_argument("--dir", required=True)
    commands.choices["finish"].add_argument("--result", choices=("ok", "failed"), required=True)
    args = parser.parse_args()

    state = None
    try:
        if args.command == "manifest":
            return command_manifest(args)
        policy = load_policy(args.policy)
        candidate = State(policy)
        if args.command == "init":
            return candidate.create()
        candidate.lock()
        state = candidate
        if args.command == "audit":
            print(json.dumps(check_audit(state)))
        elif args.command == "begin":
            print(json.dumps(begin(policy, state, args.dir), sort_keys=True))
        else:
            finish(state, args.result)
    except Deny as reason:
        if state and args.command in ("begin", "finish"):
            state.audit("denied", command=args.command, reason=str(reason))
        print(f"STOP: {reason}. Nič sa nenasadilo.", file=sys.stderr)
        sys.exit(3)


if __name__ == "__main__":
    main()
