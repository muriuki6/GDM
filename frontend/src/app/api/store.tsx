import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, getToken, setToken, type ApiUser } from './client';
import type { Product } from '@/app/types';

// ---------------------------------------------------------------- auth
interface AuthCtx {
  user: ApiUser | null;
  ready: boolean;
  requestOtp: (phone: string) => Promise<{ isNewUser: boolean; devCode?: string }>;
  verifyOtp: (p: { phone: string; code: string; name?: string; role?: 'buyer' | 'vendor' }) => Promise<ApiUser>;
  logout: () => void;
  refresh: () => Promise<void>;
  /** Opens the sign-in sheet; resolves true once signed in (or immediately if already signed in). */
  requireAuth: () => Promise<boolean>;
  authOpen: boolean;
  closeAuth: (ok: boolean) => void;
}
const AuthContext = createContext<AuthCtx | null>(null);
export const useAuth = () => { const c = useContext(AuthContext); if (!c) throw new Error('AuthProvider missing'); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const waiter = useRef<((ok: boolean) => void) | null>(null);

  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); return; }
    try { setUser(await api<ApiUser>('GET', '/api/me')); } catch { setUser(null); }
  }, []);
  useEffect(() => { refresh().finally(() => setReady(true)); }, [refresh]);

  const value = useMemo<AuthCtx>(() => ({
    user, ready, refresh, authOpen,
    requestOtp: (phone) => api('POST', '/api/auth/otp/request', { phone }),
    verifyOtp: async (p) => {
      const r = await api<{ token: string; user: ApiUser }>('POST', '/api/auth/verify', p);
      setToken(r.token); setUser(r.user); return r.user;
    },
    logout: () => { setToken(null); setUser(null); },
    requireAuth: () => user ? Promise.resolve(true) : new Promise<boolean>((res) => { waiter.current = res; setAuthOpen(true); }),
    closeAuth: (ok) => { setAuthOpen(false); waiter.current?.(ok); waiter.current = null; },
  }), [user, ready, refresh, authOpen]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------------------------------------------------------------- catalog
interface CatalogCtx { products: Product[]; loading: boolean; error: string | null; reload: () => Promise<void> }
const CatalogContext = createContext<CatalogCtx | null>(null);
export const useCatalog = () => { const c = useContext(CatalogContext); if (!c) throw new Error('CatalogProvider missing'); return c; };

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { setProducts((await api<{ items: Product[] }>('GET', '/api/products?limit=100')).items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return <CatalogContext.Provider value={{ products, loading, error, reload }}>{children}</CatalogContext.Provider>;
}

/** Shared loading/error/empty UI so every screen handles the three states the same way. */
export function CatalogState({ children }: { children: ReactNode }) {
  const { loading, error, products, reload } = useCatalog();
  if (loading && !products.length) return <div className="min-h-[50vh] flex items-center justify-center text-sm text-gray-500">Loading verified items…</div>;
  if (error && !products.length) return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm text-gray-600">{error}</p>
      <button onClick={reload} className="px-4 py-2 rounded-xl bg-primary text-white text-sm">Try again</button>
    </div>
  );
  return <>{children}</>;
}
