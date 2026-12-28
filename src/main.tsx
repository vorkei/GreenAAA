import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppShell } from './app/AppShell';
import { ErrorBoundary } from './app/ErrorBoundary';
import { GitHubCallbackPage } from './components/GitHubCallbackPage';
import './styles/forge.css';
import './styles/dot-background.css';
import { registerServiceWorker } from './pwa/registerServiceWorker';

/* Bridge OAuth callback beží na samostatnej stránke /github/callback. */
const isGitHubCallback = window.location.pathname === '/github/callback';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>{isGitHubCallback ? <GitHubCallbackPage /> : <AppShell />}</ErrorBoundary>
  </React.StrictMode>,
);

registerServiceWorker();
