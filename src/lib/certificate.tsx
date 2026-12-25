import { CERTS } from '../../shared/catalog.ts';
import type { Certificate } from '../../shared/types.ts';
import { art } from '../ui/Hero.tsx';

/* Một bố cục dùng cho cả hình trên màn (SVG) và hình tải về (canvas), nên hai bản luôn giống nhau. */
const W = 1536, H = 1024, DISPLAY = "'Josefin Sans Variable', 'Be Vietnam Pro', sans-serif", BODY = "'Be Vietnam Pro', sans-serif";
/** Chỗ trống giữa huy chương trong từng khung: x, y. */
const MEDAL = { 'cat-canh': [1372, 787], 'nua-chang': [1378, 841], 've-dich': [1359, 794] } as const;
const INK = { 'cat-canh': '#B4472E', 'nua-chang': '#0B6E80', 've-dich': '#7A5200' };
interface Line { x: number; y: number; size: number; weight: number; font: string; fill: string; text: string }
function lines(c: Certificate, name: string): Line[] {
  const x = W / 2, t = (y: number, size: number, text: string, fill = '#0A1A3C', weight = 500, font = BODY): Line => ({ x, y, size, weight, font, fill, text }), d = new Date(c.at!);
  const [mx, my] = MEDAL[c.kind];
  return [
    t(232, 40, 'OneSpace Lab', '#48597F', 600), t(338, 92, `Chứng nhận ${CERTS[c.kind].name}`, '#0A1A3C', 700, DISPLAY), t(420, 34, 'trao cho', '#48597F'),
    t(530, Math.min(100, Math.floor(1750 / name.length)), name, INK[c.kind], 700, DISPLAY),
    t(620, 36, c.kind === 've-dich' ? `đã học xong cả ${c.need} bài của ${c.courseName}` : `đã học xong ${c.need} bài đầu tiên của ${c.courseName}`),
    ...(c.score == null ? [] : [t(682, 34, `Điểm trung bình ${c.score}`, '#0A1A3C', 600)]), t(780, 30, `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`, '#48597F'),
    { ...t(my + 30, 84, String(c.need), '#0A1A3C', 700, DISPLAY), x: mx },
  ];
}
export function CertArt({ c, name }: { c: Certificate; name: string }) {
  return <svg className="cert" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Chứng nhận ${CERTS[c.kind].name} trao cho ${name}`}><image href={art('khung-' + c.kind)} width={W} height={H} />
    {lines(c, name).map((l, i) => <text key={i} x={l.x} y={l.y} textAnchor="middle" fill={l.fill} style={{ font: `${l.weight} ${l.size}px ${l.font}` }}>{l.text}</text>)}</svg>;
}
async function png(c: Certificate, name: string): Promise<Blob> {
  const ls = lines(c, name), img = new Image(); img.src = art('khung-' + c.kind);
  await Promise.all([img.decode(), ...ls.map((l) => document.fonts.load(`${l.weight} ${l.size}px ${l.font}`, l.text))]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!; g.drawImage(img, 0, 0, W, H); g.textAlign = 'center';
  for (const l of ls) { g.font = `${l.weight} ${l.size}px ${l.font}`; g.fillStyle = l.fill; g.fillText(l.text, l.x, l.y); }
  return new Promise((ok, no) => cv.toBlob((b) => b ? ok(b) : no(new Error('png')), 'image/png'));
}
export async function savePng(c: Certificate, name: string) {
  const url = URL.createObjectURL(await png(c, name)), a = document.createElement('a'); a.href = url; a.download = `chung-nhan-khoa-${c.course}-${c.kind}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function printPng(c: Certificate, name: string) {
  const url = URL.createObjectURL(await png(c, name)), f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(f);
  const d = f.contentDocument!, s = d.createElement('style'), img = d.createElement('img'); s.textContent = '@page{size:A4 landscape;margin:0}body{margin:0}img{display:block;width:100vw;height:100vh;object-fit:contain}'; d.head.append(s); img.src = url; d.body.append(img);
  await img.decode(); f.contentWindow!.onafterprint = () => { f.remove(); URL.revokeObjectURL(url); }; f.contentWindow!.focus(); f.contentWindow!.print();
}
