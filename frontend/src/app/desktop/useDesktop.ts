import { useEffect, useState } from 'react';
/** True on laptop/desktop widths (>= 1024px). Phones and tablets keep the original mobile-first design. */
export function useIsDesktop(): boolean {
  const q = '(min-width: 1024px)';
  const [d, setD] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setD(m.matches); m.addEventListener('change', f); f(); return () => m.removeEventListener('change', f); }, []);
  return d;
}
