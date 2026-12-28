// Nạp từ điển trước, rồi mới nạp app: nhiều câu chữ được tính ngay lúc nạp tệp.
import { loadLang } from './lib/i18n.ts';
await loadLang(); await import('./start.tsx');
