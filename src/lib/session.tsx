import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Me } from '../../shared/types.ts';
import { api } from './api.ts';
interface S { me: Me | null | undefined; setMe: (m: Me | null) => void; refresh: () => Promise<void>; logout: () => Promise<void>; error: string }
const Ctx = createContext<S>(null!); export const useSession = () => useContext(Ctx);
/** Dùng trong trang đã đăng nhập. */
export const useMe = () => useContext(Ctx).me!;
export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined); const [error, setError] = useState('');
  const refresh = useCallback(async () => { try { setMe(await api<Me | null>('/me')); setError(''); } catch (e) { setError((e as Error).message); } }, []);
  useEffect(() => { void refresh(); const f = () => setMe(null); addEventListener('os:logout', f); return () => removeEventListener('os:logout', f); }, [refresh]);
  return <Ctx.Provider value={{ me, setMe, refresh, error, logout: async () => { await api('/logout', { body: {} }); setMe(null); } }}>{children}</Ctx.Provider>;
}
