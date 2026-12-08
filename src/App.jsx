import React, { Suspense, lazy } from 'react';
import AppUI from './components/AppUI';

const TracenPreviewPage = import.meta.env.DEV
  ? lazy(() => import('./components/ui/TracenPreviewPage'))
  : null;

function isTracenPreviewRoute() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === 'tracen';
}

export default function App() {
  if (TracenPreviewPage && isTracenPreviewRoute()) {
    return (
      <Suspense fallback={null}>
        <TracenPreviewPage />
      </Suspense>
    );
  }
  return <AppUI />;
}