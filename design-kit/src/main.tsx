import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { Clinic } from './demo/Clinic';
import { Club } from './demo/Club';
import { Craft } from './demo/Craft';
import { Gallery } from './demo/Gallery';
import { Ledger } from './demo/Ledger';
import { Magazine } from './demo/Magazine';
import { Operations } from './demo/Operations';
import './kit.css';

const pages: Record<string, ComponentType> = { remeselny: Craft, uctovny: Ledger, zdravie: Clinic, editorial: Magazine, technicky: Operations, komunitny: Club };
const query = new URLSearchParams(window.location.search);
const style = query.get('style') ?? '';
const known = style in pages ? style : 'remeselny';
const Page = query.get('view') === 'components' ? Gallery : pages[known];
createRoot(document.getElementById('root')!).render(
  <StrictMode><div data-style={known} data-theme={query.get('theme') === 'dark' ? 'dark' : 'light'}><Page /></div></StrictMode>,
);
