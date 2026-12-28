import { LANG } from './i18n.ts';
import { useCallback, useEffect, useState } from 'react';
export class ApiError extends Error { status: number; constructor(status: number, m: string) { super(m); this.status = status; } }
export async function api<T>(path: string, opts: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH'; body?: unknown } = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? 'GET' : 'POST');
  const req: RequestInit = { method, headers: { 'X-Lang': LANG, ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }) }, body: method === 'GET' ? undefined : JSON.stringify(opts.body ?? {}) };
  let r: Response; // chỉ lỗi của chính fetch mới là mất mạng
  try { r = await fetch('/api' + path, req); } catch { throw new ApiError(0, 'Mất kết nối mạng. Kiểm tra Wi-Fi rồi thử lại.'); }
  const data = await r.json().catch(() => null);
  if (!r.ok) { if (r.status === 401 && path !== '/login') window.dispatchEvent(new Event('os:logout')); throw new ApiError(r.status, data?.error ?? 'Máy chủ chưa phản hồi. Thử lại sau ít phút.'); }
  return data as T;
}
/** Tải dữ liệu GET. reload() tải lại mà vẫn giữ dữ liệu cũ trên màn hình. */
export function useApi<T>(path: string | null) {
  const [s, set] = useState<{ path: string | null; data?: T; error?: string }>({ path });
  const [n, bump] = useState(0);
  useEffect(() => { if (!path) return; let live = true; api<T>(path).then((data) => live && set({ path, data }), (e) => live && set((o) => ({ path, data: o.path === path ? o.data : undefined, error: e.message }))); return () => { live = false; }; }, [path, n]);
  const cur = s.path === path ? s : {} as typeof s;
  return { data: cur.data, error: cur.error, loading: !!path && cur.data === undefined && !cur.error, reload: useCallback(() => bump((x) => x + 1), []), setData: (data: T) => set({ path, data }) };
}
export const fmtDate = (d: string | null) => d ? new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Chưa có';
