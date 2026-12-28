import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Posledná záchrana: chyba pri vykresľovaní ukáže hlásenie namiesto prázdnej stránky.
 *  Uložené dáta nemení; detail chyby ide iba do konzoly. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[vorkei] pád rozhrania', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="auth-gate" aria-label="Chyba aplikácie"><div className="auth-card">
      <b className="auth-brand">VORKEI<i>.</i></b>
      <div role="alert"><h1>Niečo sa pokazilo.</h1><p>Zobrazenie sa nepodarilo vykresliť. Uložené projekty zostali bez zmeny.</p></div>
      <button type="button" className="btn-primary" onClick={() => this.setState({ failed: false })}>Skúsiť znova</button>
      <button type="button" className="btn-ghost" onClick={() => window.location.reload()}>Obnoviť stránku</button>
    </div></main>;
  }
}
