import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Printer } from 'lucide-react';
import type { Certificate as Data } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { LANG } from '../lib/i18n.ts';
import { useMe } from '../lib/session.tsx';
import { CertSheet } from '../ui/CertSheet.tsx';
import { Confetti, ErrorBox, Loading } from '../ui/kit.tsx';

/** Chứng nhận khóa học, khổ A4 ngang, app đang để tiếng nào thì hiện bản tiếng đó. */
export default function Certificate() {
  const { id } = useParams(), me = useMe(), go = useNavigate(), { data: c, error, reload } = useApi<Data>('/certificates/' + id);
  return <div className="cn on-deep"><nav><button className="btn quiet" onClick={() => history.state?.idx > 0 ? go(-1) : go('/')}><ChevronLeft size={20} aria-hidden />Quay lại</button>
      {c && <button className="btn sun" onClick={() => print()}><Printer size={20} aria-hidden />In hoặc lưu PDF</button>}</nav>
    {!c ? error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải chứng nhận" /> : <><CertSheet c={c} lang={LANG} />{me.role === 'student' && <Confetti />}</>}
  </div>;
}
