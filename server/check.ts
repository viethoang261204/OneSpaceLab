// Kiểm tra dữ liệu gửi lên. Sai thì báo lỗi 400 kèm câu dễ hiểu.
import { HttpError } from './auth.ts';
export const iso = (d: any) => d ? new Date(d).toISOString() : null;
export const int = (v: unknown, name = 'Mã') => { const n = typeof v === 'number' || (typeof v === 'string' && /^\d{1,10}$/.test(v)) ? Number(v) : NaN; if (!Number.isInteger(n) || n < 0 || n > 2147483647) throw new HttpError(400, `${name} không hợp lệ.`); return n; };
export const str = (v: unknown, name: string, max: number, min = 1) => {
  if (typeof v !== 'string') throw new HttpError(400, `Thiếu ${name}.`);
  const s = v.normalize('NFC').trim(); if (s.length < min) throw new HttpError(400, min > 1 ? `${name} cần ít nhất ${min} ký tự.` : `Thiếu ${name}.`);
  if (s.length > max) throw new HttpError(400, `${name} dài quá ${max} ký tự.`); return s;
};
export const bool = (v: unknown, name: string) => { if (typeof v !== 'boolean') throw new HttpError(400, `${name} không hợp lệ.`); return v; };
export const oneOf = <T extends string>(v: unknown, xs: readonly T[], name: string): T => { if (!xs.includes(v as T)) throw new HttpError(400, `${name} không hợp lệ.`); return v as T; };
