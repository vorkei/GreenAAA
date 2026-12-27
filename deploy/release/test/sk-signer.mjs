import { Buffer } from 'node:buffer';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';

/* Softvérová náhrada hardvérového kľúča, iba pre testy. Podpis skladá podľa OpenSSH
   (PROTOCOL.sshsig, PROTOCOL.u2f), preto vie vyrobiť aj podpis bez dotyku alebo bez PIN. */
export const TOUCH = 0x01;
export const PIN = 0x04;
const SK = 'sk-ssh-ed25519@openssh.com';

const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const str = (v) => { const b = Buffer.from(v); return Buffer.concat([u32(b.length), b]); };
const sha = (alg, v) => createHash(alg).update(v).digest();

export class SkKey {
  constructor(hardware = true) {
    const pair = generateKeyPairSync('ed25519');
    const raw = pair.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
    this.hardware = hardware;
    this.key = pair.privateKey;
    this.blob = hardware ? Buffer.concat([str(SK), str(raw), str('ssh:')]) : Buffer.concat([str('ssh-ed25519'), str(raw)]);
    this.publicKey = `${hardware ? SK : 'ssh-ed25519'} ${this.blob.toString('base64')}`;
  }

  /** signedFlags sú príznaky pod podpisom, flags tie v súbore; líšia sa iba pri skúške falšovania. */
  sign(message, namespace, flags = TOUCH | PIN, signedFlags = flags) {
    const signed = Buffer.concat([Buffer.from('SSHSIG'), str(namespace), str(''), str('sha512'), str(sha('sha512', message))]);
    let signature;
    if (this.hardware) {
      const tail = (f) => Buffer.concat([Buffer.from([f]), u32(1)]);
      const raw = sign(null, Buffer.concat([sha('sha256', 'ssh:'), tail(signedFlags), sha('sha256', signed)]), this.key);
      signature = Buffer.concat([str(SK), str(raw), tail(flags)]);
    } else signature = Buffer.concat([str('ssh-ed25519'), str(sign(null, signed, this.key))]);
    const body = Buffer.concat([Buffer.from('SSHSIG'), u32(1), str(this.blob), str(namespace), str(''), str('sha512'), str(signature)]);
    return `-----BEGIN SSH SIGNATURE-----\n${body.toString('base64').match(/.{1,70}/g).join('\n')}\n-----END SSH SIGNATURE-----\n`;
  }
}
