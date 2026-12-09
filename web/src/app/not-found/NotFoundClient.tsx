'use client';

import dynamic from 'next/dynamic';

// SankApp reads location/screen at module scope (sizing the tank to the
// viewport before React even mounts), which only exists in the browser —
// load it only on the client, after hydration.
const SankApp = dynamic(() => import('@/lost-at-sea/notfound/SankApp').then((m) => m.SankApp), { ssr: false });

export function NotFoundClient() {
  return <SankApp />;
}
