// Nháp nằm trong trình duyệt, tách theo tài khoản + bài + task + ngôn ngữ của đề.
import { LANG } from '../../lib/i18n.ts';
export const draftKey = (user: number, lesson: number, task: number) => `os-nhap:${user}:${lesson}:${task}${LANG === 'en' ? ':en' : ''}`;
export function load(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
/** null = xoá. Trả về false khi trình duyệt không cho lưu. */
export function save(key: string, v: string | null): boolean { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v); return true; } catch { return false; } }
