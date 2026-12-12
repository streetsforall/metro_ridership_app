import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/overpass-mono';
import './index.css';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary message="We couldn't display the dashboard.">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
