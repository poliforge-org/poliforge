import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

const root = document.getElementById('root');
if (!root) {
  throw new Error('PoliForge: the page has no #root element to render into.');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
