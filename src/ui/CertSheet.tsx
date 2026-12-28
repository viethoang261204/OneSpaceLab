import '@fontsource/plus-jakarta-sans/500.css';
import { COURSES, SUBJECTS } from '../../shared/catalog.ts';
import type { Certificate } from '../../shared/types.ts';
import { certName, certText } from '../lib/cert-text.ts';
import type { Lang } from '../lib/i18n.ts';
import '../styles/certificate.css';

/** Tên môn kèm số khóa, ví dụ "Python 1", để chứng nhận của các khóa cùng môn không giống hệt nhau. */
const subjectOf = (c: Certificate) => { const k = COURSES.find((x) => x.id === c.courseId), s = k && SUBJECTS[k.subject]; return s ? [s, c.courseName.match(/\d+/)?.[0]].filter(Boolean).join(' ') : c.courseName; };

/** Tờ chứng nhận theo mẫu chuẩn. Vẽ bằng SVG nên cỡ nào cũng giống nhau và in ra nét. */
export function CertSheet({ c, lang }: { c: Certificate; lang: Lang }) {
  const { name, lines } = certText(lang, subjectOf(c), c.at), who = certName(c.student, lang), size = Math.min(name.size, 1150 / who.length), half = Math.max(181.5, who.length * size * .27 + 10);
  return <svg className="cn-sheet" viewBox="0 0 841.89 595.28" preserveAspectRatio="none" lang={lang} textAnchor="middle">
    <image href={import.meta.env.BASE_URL + 'art/chung-nhan-nen.webp'} width="841.89" height="595.28" preserveAspectRatio="none" />
    <text className="cn-name" x="420.9" y={name.y} fontSize={size}>{who}</text><path d={`M${420.9 - half} ${name.line}H${420.9 + half}`} stroke="#37adc7" strokeWidth=".75" />
    {lines.map((l) => <text key={l.y} x="420.9" y={l.y} fontSize={l.size} fill={l.soft ? '#717171' : '#000'}>{l.text}</text>)}
  </svg>;
}
