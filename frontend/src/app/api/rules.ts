import { useEffect, useState } from 'react';
import { api } from './client';

export interface Rule { key: string; value: any; approved: boolean; source: 'spec' | 'assumption'; note: string; spec: string }
let cache: Record<string, Rule> | null = null;
let inflight: Promise<void> | null = null;

/** Business rules come from the API (never hardcoded in screens). `provisional(key)` is true for unconfirmed assumptions. */
export function useRules() {
  const [rules, setRules] = useState<Record<string, Rule> | null>(cache);
  useEffect(() => {
    if (cache) return;
    inflight ??= api<Rule[]>('GET', '/api/rules').then((r) => { cache = Object.fromEntries(r.map((x) => [x.key, x])); }).catch(() => {}).finally(() => { inflight = null; });
    inflight.then(() => setRules(cache));
  }, []);
  return { rules, value: (k: string) => rules?.[k]?.value, provisional: (k: string) => (rules ? !rules[k]?.approved : false) };
}
