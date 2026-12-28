import { useState } from 'react';
import { useStore } from '../stores/useAppStore';
import { QRCodeSvg } from './QRCodeSvg';
import { QrIcon } from './QrIcon';

export function ShareModal() {
  const shareModalOpen = useStore(s => s.shareModalOpen);
  const lastShareUrl = useStore(s => s.lastShareUrl);
  const setShareModalOpen = useStore(s => s.setShareModalOpen);
  const toast = useStore(s => s.toast);
  const revokeShareLink = useStore(s => s.revokeShareLink);

  const [copied, setCopied] = useState(false);

  if (!shareModalOpen || !lastShareUrl) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lastShareUrl);
      setCopied(true);
      toast('Odkaz je skopírovaný.', 'ok');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Odkaz sa nepodarilo skopírovať. Označ ho a skopíruj ručne.', 'err');
    }
  };

  return (
    <div
      className="share-modal-backdrop"
      id="shareModalBackdrop"
      onClick={e => {
        if (e.target === e.currentTarget) setShareModalOpen(false);
      }}
    >
      <div className="share-modal-card" id="shareModalCard" role="dialog" aria-modal="true" aria-labelledby="shareModalTitle">
        <div className="sm-header">
          <div className="sm-title-box">
            <span className="sm-icon"><QrIcon size={20} /></span>
            <div>
              <h3 id="shareModalTitle">Zdieľať cez QR kód</h3>
              <p className="sm-subtitle">Appku otvorí každý, kto má tento odkaz.</p>
            </div>
          </div>
          <button
            type="button"
            className="sm-close-btn"
            id="closeShareModalBtn"
            onClick={() => setShareModalOpen(false)}
            aria-label="Zavrieť"
          >
            ✕
          </button>
        </div>

        <div className="sm-badge-row">
          <span className="sm-badge-pill">
            <span className="sm-pulse" /> Verejný odkaz
          </span>
          <span className="sm-badge-info">Bez účtu a hesla, platí 30 dní</span>
        </div>

        <div className="sm-url-box">
          <input
            type="text"
            className="sm-url-input"
            aria-label="Verejný odkaz"
            id="shareUrlInput"
            value={lastShareUrl}
            readOnly
            onClick={e => (e.target as HTMLInputElement).select()}
          />
          <button
            type="button"
            className={`sm-copy-btn ${copied ? 'copied' : ''}`}
            id="copyShareUrlBtn"
            onClick={() => void handleCopy()}
          >
            {copied ? '✓ Skopírované' : 'Kopírovať'}
          </button>
        </div>

        <div className="sm-qr-section">
          <div className="sm-qr-wrapper">
            <QRCodeSvg value={lastShareUrl} size={150} />
          </div>
          <div className="sm-qr-hint">
            <strong>Otvor appku v mobile</strong>
            <p>Namier fotoaparát mobilu na QR kód a ťukni na odkaz, ktorý sa ukáže.</p>
            <a
              href={lastShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm-open-link"
              id="openShareUrlLink"
            >
              Otvoriť v novom okne ↗
            </a>
          </div>
        </div>

        <div className="sm-footer">
          <span className="sm-footer-brand">
            Vytvorené vo <strong>VORKEI</strong>
          </span>
          <button type="button" className="btn-ghost" id="revokeShareBtn" onClick={() => void revokeShareLink()}>
            Zrušiť odkaz
          </button>
          <button
            type="button"
            className="btn-ghost sm-done-btn"
            onClick={() => setShareModalOpen(false)}
          >
            Hotovo
          </button>
        </div>
      </div>
    </div>
  );
}
