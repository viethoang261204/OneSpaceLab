import { fill } from '../../i18n/fill.ts';
import type { Lang } from '../../shared/types.ts';
export type { Lang };
/** Ngôn ngữ nằm trong cookie để máy chủ cũng biết mà gửi đúng bài học và thông báo. */
export const LANG: Lang = /(?:^|;\s*)os_lang=en(?:;|$)/.test(document.cookie) ? 'en' : 'vi';
export function setLang(l: Lang) { document.cookie = `os_lang=${l}; path=/; max-age=31536000; samesite=lax`; location.reload(); }
let dict: Record<string, string> = {};
export async function loadLang() { document.documentElement.lang = LANG; if (LANG === 'en') dict = (await import('../../i18n/en.json')).default; }
/** Không gọi tay: vite.config.ts tự gắn vào mọi câu tiếng Việt lúc build. Câu tiếng Việt chính là khoá của từ điển. */
export function tr(key: string, ...args: unknown[]) { return args.length ? fill(dict[key] ?? key, args) : dict[key] ?? key; }
