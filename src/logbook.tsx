import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, type Case, type Settings } from './model';
import { store } from './platform/store';

type Logbook = { cases: Case[]; settings: Settings; loading: boolean; confirmed: boolean; error: string | null };
const Ctx = createContext<Logbook>({ cases: [], settings: DEFAULT_SETTINGS, loading: true, confirmed: false, error: null });
export const useLogbook = () => useContext(Ctx);

export function LogbookProvider({ children }: { children: ReactNode }) {
  const [state, set] = useState<Logbook>({ cases: [], settings: DEFAULT_SETTINGS, loading: true, confirmed: false, error: null });
  useEffect(() => store.open(
    (d) => set((old) => ({
      cases: [...d.cases].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
      settings: d.settings, confirmed: d.confirmed, loading: false, error: d.confirmed ? null : old.error,
    })),
    (error) => set((old) => ({ ...old, error, loading: false })),
  ), []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
export const messageOf = (e: unknown) => (e instanceof Error && e.constructor.name !== 'TypeError' && e.message.length < 200 ? e.message : 'Something went wrong. Try again.');
