import { createRoot } from 'react-dom/client';
import { Gallery } from './demo/Gallery';
import './kit.css';

const query = new URLSearchParams(window.location.search);
createRoot(document.getElementById('root')!).render(
  <div data-style={query.get('style') ?? 'remeselny'} data-theme={query.get('theme') ?? 'light'}><Gallery /></div>,
);
