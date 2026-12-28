import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, Lock, LockOpen, Search, TriangleAlert, Undo2, X } from 'lucide-react';
import type { AccessRule, AccessScope, AdminUser, ClassInfo } from '../../../shared/types.ts';
import { COURSES, GAMES, noOf } from '../../../shared/catalog.ts';
import { useApi } from '../../lib/api.ts';
import { ErrorBox, Loading, Port } from '../../ui/kit.tsx';
import { Planet } from '../../ui/Planet.tsx';
import { applyChange, courseOpen, effectOfRule, resolve, ruleOf, shortTime, toLocalInput, useAccess } from './access.ts';
import type { AccessChange, Effect } from './access.ts';
import { plain } from './people.ts';

const STATE = { open: 'Đang mở', soon: 'Hẹn mở', locked: 'Đang khoá' } as const;
const stateText = (e: Effect) => e.state === 'soon' ? `Mở lúc ${shortTime(e.at!)}` : STATE[e.state];

export function AccessTab() {
  const access = useAccess(); const { data } = access;
  const users = useApi<AdminUser[]>('/admin/users'), classes = useApi<ClassInfo[]>('/admin/classes');
  const [params, setParams] = useSearchParams();
  const [now, setNow] = useState(Date.now);
  const [ask, setAsk] = useState<Ask | null>(null), [course, setCourse] = useState(COURSES[0].id);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(t); }, []);

  if (!data) return access.error ? <ErrorBox message={access.error} onRetry={access.reload} /> : <Loading label="Đang tải trạng thái bài học" />;
  const scope: AccessScope = params.has('hs') ? 'student' : params.has('lop') ? 'class' : 'all';
  const scopeId = scope === 'all' ? 0 : Number(params.get(scope === 'student' ? 'hs' : 'lop')) || 0;
  const go = (s: AccessScope, id?: number) => setParams(s === 'all' ? { tab: 'mo-bai' } : { tab: 'mo-bai', [s === 'student' ? 'hs' : 'lop']: id ? String(id) : '' }, { replace: true });

  const students = (users.data ?? []).filter((u) => u.role === 'student');
  const student = scope === 'student' ? students.find((s) => s.id === scopeId) : undefined;
  const klass = scope === 'class' ? classes.data?.find((c) => c.id === scopeId) : undefined;
  const ready = scope === 'all' || !!student || !!klass;
  const who = scope === 'all' ? 'tất cả học sinh' : klass ? `lớp ${klass.name}` : student?.name ?? '';
  // Chỉ đếm tài khoản đang hoạt động: tài khoản khoá không vào được bài nào.
  const group = students.filter((s) => s.active && (scope === 'all' || (scope === 'class' ? s.classId === scopeId : s.id === scopeId)));
  const target = scope === 'student' ? { studentId: scopeId, classId: student?.classId } : scope === 'class' ? { classId: scopeId } : {};

  /** Bài mở thật với em này: khóa phải mở và bài phải mở. */
  const enters = (rules: AccessRule[], s: AdminUser, id: number) => courseOpen(data.courseRules, s.id, s.classId, data.lessons.find((l) => l.id === id)?.course ?? 1) && resolve(rules, { studentId: s.id, classId: s.classId }, id, now).state === 'open';
  // Mở, khoá theo từng khóa: "Mở tất cả" chỉ tác động lên khóa đang chọn.
  const cid = COURSES.some((c) => c.id === course) ? course : COURSES[0].id, courseName = COURSES.find((c) => c.id === cid)!.name;
  const ids = data.lessons.filter((l) => l.course === cid).map((l) => l.id).sort((a, b) => a - b), have = ids;
  const openCount = have.filter((id) => resolve(data.rules, target, id, now).state === 'open').length;
  const send = (lessonIds: number[], open: boolean | null, more: Partial<AccessChange> = {}, done?: string) => access.change({ scope, scopeId, lessonIds, open, ...more }, done);
  const overridesOf = (lessonId: number): Override[] => scope === 'student' ? [] : data.rules.flatMap((r) => {
    if (r.lessonId !== lessonId || r.scope === 'all' || (scope === 'class' && r.scope === 'class')) return [];
    const s = r.scope === 'student' ? students.find((x) => x.id === r.scopeId) : undefined;
    const name = r.scope === 'class' ? classes.data?.find((c) => c.id === r.scopeId)?.name : s?.name;
    if (!name || (scope === 'class' && s?.classId !== scopeId)) return [];
    return [{ scope: r.scope, id: r.scopeId, name: r.scope === 'class' ? 'Lớp ' + name : name, effect: effectOfRule(r, now) }];
  });

  return <>
    <section className="qt-console on-deep" aria-label="Chọn phạm vi và mở nhanh">
      <div className="qt-scope">
        <div className="qt-seg" role="group" aria-label="Mở bài cho ai">
          {([['all', 'Tất cả học sinh'], ['class', 'Một lớp'], ['student', 'Một học sinh']] as const).map(([s, label]) => <button key={s} aria-pressed={scope === s} onClick={() => scope !== s && go(s, s === 'class' ? classes.data?.[0]?.id : undefined)}>{label}</button>)}
        </div>
        {scope === 'class' && (classes.error ? <p>{classes.error}</p> : <select className="input qt-pick" aria-label="Chọn lớp" value={klass ? scopeId : ''} onChange={(e) => go('class', Number(e.target.value))}>
          {!klass && <option value="">{classes.data?.length === 0 ? 'Chưa có lớp nào' : 'Chọn lớp'}</option>}{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.students} học sinh)</option>)}</select>)}
        {scope === 'student' && (users.error ? <p>{users.error}</p> : <StudentPicker students={students} value={student} onPick={(id) => go('student', id)} />)}
      </div>
      {ready ? <div className="qt-launch">
        <div><p className="qt-count"><strong>{openCount}</strong><span>/{have.length} bài đang mở<br />{courseName}, cho {who}</span></p>
          <p className="qt-save" role="status">{access.saving ? 'Đang lưu' : ''}</p></div>
        <div className="qt-actions">
          <button className="btn" disabled={!have.length} onClick={() => setAsk({ open: true, ids: have })}><LockOpen size={20} aria-hidden />{scope === 'all' ? 'Mở cả khóa cho mọi học sinh' : 'Mở cả khóa'}</button>
          <button className="btn quiet" disabled={!have.length} onClick={() => setAsk({ open: false, ids: have })}><Lock size={18} aria-hidden />Khoá cả khóa</button>
        </div>
      </div> : <p className="qt-hint">{scope === 'class' ? 'Chọn một lớp để xem và mở bài riêng cho lớp đó.' : 'Gõ tên hoặc tên đăng nhập để tìm học sinh.'}</p>}
    </section>
    {access.error && <ErrorBox message={'Chưa cập nhật được danh sách. ' + access.error} onRetry={access.reload} />}
    {users.error && scope !== 'student' && <ErrorBox message={'Chưa tải được danh sách học sinh nên không đếm được số em vào được bài. ' + users.error} onRetry={users.reload} />}

    {ready && <section className="qt-list" aria-label={`Danh sách bài cho ${who}`}>
      {!have.length && <p className="qt-note">{courseName} chưa có bài học.</p>}
      <div className="qt-course">{COURSES.length > 1 ? <label className="gv-pick"><span className="sr">Khóa học</span><select className="input" value={cid} onChange={(e) => setCourse(Number(e.target.value))}>{COURSES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label> : <h2>{courseName}</h2>}<p><Link to={'/giang-vien?muc=khoa-hoc' + (klass ? `&lop=${klass.id}` : '')}>Mở khóa cho lớp</Link></p></div>
      <ul>{ids.map((id) => {
        const own = ruleOf(data.rules, scope, scopeId, id), eff = resolve(data.rules, target, id, now);
        const without = resolve(data.rules.filter((r) => r !== own), target, id, now);
        return <LessonRow key={`${scope}${scopeId}-${id}`} id={id} title={data.lessons.find((l) => l.id === id)?.title} scope={scope} own={!!own} effect={eff} without={without} now={now}
          reach={scope === 'student' || !users.data ? null : { n: group.filter((s) => enters(data.rules, s, id)).length, of: group.length }}
          overrides={overridesOf(id)} onVisit={go}
          onToggle={(open) => !open && scope === 'all' ? setAsk({ open: false, ids: [id] }) : send([id], open)}
          onSchedule={(at) => send([id], true, { opensAt: at }, `Đã hẹn mở bài ${noOf(id)} lúc ${shortTime(at)}.`)}
          onInherit={() => send([id], null)}
          onClear={() => send([id], own ? own.open : null, { opensAt: own?.opensAt, clearOverrides: true }, `Đã xoá luật riêng của bài ${noOf(id)}.`)} />;
      })}</ul>
    </section>}

    <section className="qt-games"><div><h2>Trò chơi</h2></div>
      <ul>{data.games.map((g) => <li key={g.id}><label><span><b>{GAMES[g.id].name}</b><small>{GAMES[g.id].skill}</small></span><input type="checkbox" role="switch" className="switch" checked={g.enabled} onChange={(e) => access.setGame(g.id, e.target.checked)} /></label></li>)}</ul>
    </section>

    {ask && <ConfirmPort ask={ask} scope={scope} who={who} onClose={() => setAsk(null)}
      overrides={scope === 'all' ? data.rules.filter((r) => r.scope !== 'all' && ask.ids.includes(r.lessonId)).length : 0}
      outcome={(clear) => { if (!users.data) return null; const rules = applyChange(data.rules, { scope, scopeId, lessonIds: ask.ids, open: ask.open, clearOverrides: clear });
        const opened = (s: AdminUser) => ask.ids.filter((id) => enters(rules, s, id)).length;
        return { n: group.filter((s) => ask.open ? opened(s) === ask.ids.length : opened(s) === 0).length, of: group.length }; }}
      onConfirm={(clear) => { send(ask.ids, ask.open, scope === 'all' ? { clearOverrides: clear } : {}, `Đã ${ask.open ? 'mở' : 'khoá'} ${ask.ids.length === 1 ? 'bài ' + noOf(ask.ids[0]) : ask.ids.length + ' bài'} cho ${who}.`); setAsk(null); }} />}
  </>;
}

interface Ask { open: boolean; ids: number[] }
function ConfirmPort({ ask, scope, who, overrides, outcome, onClose, onConfirm }: { ask: Ask; scope: AccessScope; who: string; overrides: number; outcome: (clear: boolean) => { n: number; of: number } | null; onClose: () => void; onConfirm: (clear: boolean) => void }) {
  const [clear, setClear] = useState(false);
  const what = ask.ids.length === 1 ? `bài ${noOf(ask.ids[0])}` : `${ask.ids.length} bài`, verb = ask.open ? 'Mở' : 'Khoá', r = outcome(clear);
  return <Port title={`${verb} ${what} cho ${who}?`} onClose={onClose} width={560}>
    <p>{ask.open ? 'Các bài mở ngay. Giờ hẹn cũ của những bài này sẽ bị bỏ.' : 'Học sinh sẽ không vào được cho tới khi mở lại. Điểm và bài đã nộp vẫn còn.'}</p>
    {overrides > 0 && <label className="qt-check"><input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} /><span><b>Xoá luật riêng của lớp và học sinh</b><small>Đang có {overrides} luật riêng ở {ask.ids.length === 1 ? 'bài này' : 'các bài này'}. Luật riêng luôn thắng luật chung, nên không xoá thì chúng vẫn giữ nguyên.</small></span></label>}
    {r && r.of > 0 && scope !== 'student' && <p className={'qt-outcome ' + (r.n === r.of ? 'ok' : 'warn')} role="status">Sau khi {verb.toLowerCase()}: <b>{r.n}/{r.of} học sinh</b> {ask.open ? (ask.ids.length === 1 ? 'vào được bài này' : `vào được cả ${ask.ids.length} bài`) : ask.ids.length === 1 ? 'không vào được bài này' : 'không vào được bài nào'}.</p>}
    <div className="qt-foot"><button className="btn quiet" onClick={onClose}>Huỷ</button><button className={'btn ' + (ask.open ? '' : 'danger')} onClick={() => onConfirm(clear)}>{verb} {what}</button></div>
  </Port>;
}

interface Override { scope: 'class' | 'student'; id: number; name: string; effect: Effect }
function LessonRow({ id, title, scope, own, effect, without, reach, overrides, now, onVisit, onToggle, onSchedule, onInherit, onClear }: {
  id: number; title?: string; scope: AccessScope; own: boolean; effect: Effect; without: Effect; reach: { n: number; of: number } | null; overrides: Override[]; now: number;
  onVisit: (s: AccessScope, id: number) => void; onToggle: (open: boolean) => void; onSchedule: (iso: string) => void; onInherit: () => void; onClear: () => void;
}) {
  const [edit, setEdit] = useState(false);
  const missing = title === undefined, open = effect.state === 'open' && !missing;
  const against = overrides.filter((o) => o.effect.state !== effect.state || o.effect.at !== effect.at);
  const parent = without.from === 'class' ? 'luật của lớp' : 'luật chung';
  const source = scope === 'all' ? null : own ? (scope === 'class' ? 'Luật riêng của lớp' : 'Luật riêng của em') : effect.from === 'class' ? 'Theo lớp' : 'Theo chung';
  const share = missing ? 0 : reach?.of ? reach.n / reach.of : open ? 1 : 0;
  return <li className={`qt-row ${missing ? 'missing' : effect.state}`}>
    <div className="qt-port" aria-hidden><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><circle className="on" cx="32" cy="32" r="29" pathLength={100} strokeDasharray={`${share * 100} 100`} /></svg><Planet id={id} size={44} locked={!open} /></div>
    <div className="qt-info">
      <h3>Bài {noOf(id)}{title && <span>{title}</span>}</h3>
      {missing ? <p>Chưa có nội dung</p> : <p><b className={'qt-state ' + effect.state}>{effect.state === 'open' ? <LockOpen size={16} aria-hidden /> : effect.state === 'soon' ? <Clock size={16} aria-hidden /> : <Lock size={16} aria-hidden />}{stateText(effect)}</b>
        {source && <span className={'tag ' + (own ? 'warn' : '')}>{source}</span>}
        {reach && reach.of > 0 && <span>{reach.n}/{reach.of} em vào được</span>}</p>}
    </div>
    {!missing && <div className="qt-ctl">
      {own && scope !== 'all' && <button className="btn quiet small" title={`Bài sẽ thành: ${stateText(without)}`} onClick={onInherit}><Undo2 size={17} aria-hidden />Dùng {parent}</button>}
      {effect.state === 'soon' && (own || scope === 'all') && <button className="btn quiet small" onClick={() => onToggle(false)}>Bỏ hẹn</button>}
      <button className="btn quiet small" aria-expanded={edit} onClick={() => setEdit(!edit)}><Clock size={17} aria-hidden />{effect.state === 'soon' ? 'Đổi giờ' : 'Hẹn giờ'}</button></div>}
    {!missing && <label className="qt-switch"><input type="checkbox" role="switch" className="switch" aria-label={`Mở bài ${noOf(id)}`} checked={open} onChange={(e) => onToggle(e.target.checked)} /></label>}
    {edit && !missing && <Schedule id={id} at={effect.at} wasOpen={open} now={now} onClose={() => setEdit(false)} onSave={(at) => { onSchedule(at); setEdit(false); }} />}
    {!missing && overrides.length > 0 && <div className={'qt-over ' + (against.length ? 'warn' : '')}>
      {against.length > 0 && <TriangleAlert size={18} aria-hidden />}
      <p>{against.length ? (scope === 'all' ? 'Luật chung đang bị đè: ' : 'Luật của lớp đang bị đè: ') : (scope === 'all' ? 'Có luật riêng, hiện giống luật chung: ' : 'Có luật riêng, hiện giống luật của lớp: ')}
        {(against.length ? against : overrides).slice(0, 4).map((o, i) => <span key={o.scope + o.id}>{i > 0 && ', '}<button className="qt-link" onClick={() => onVisit(o.scope, o.id)}>{o.name}</button> ({stateText(o.effect).toLowerCase()})</span>)}
        {(against.length || overrides.length) > 4 && ` và ${(against.length || overrides.length) - 4} luật nữa`}</p>
      {scope === 'all' && <button className="btn quiet small" onClick={onClear}>Xoá luật riêng</button>}
    </div>}
  </li>;
}

function Schedule({ id, at, wasOpen, now, onSave, onClose }: { id: number; at: string | null; wasOpen: boolean; now: number; onSave: (iso: string) => void; onClose: () => void }) {
  const [v, setV] = useState(() => { if (at) return toLocalInput(new Date(at)); const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); return toLocalInput(d); });
  const [err, setErr] = useState('');
  return <form className="qt-schedule" noValidate onSubmit={(e) => { e.preventDefault(); const d = new Date(v);
    if (!v || isNaN(+d)) return setErr('Chọn đủ ngày và giờ.'); if (+d <= Date.now()) return setErr('Giờ này đã qua. Chọn giờ khác, hoặc gạt công tắc để mở ngay.'); onSave(d.toISOString()); }}>
    <label className="field"><span>Bài {noOf(id)} tự mở lúc</span><input autoFocus type="datetime-local" className="input" value={v} min={toLocalInput(new Date(now))} max="2099-12-31T23:59" aria-describedby={`sch${id}`} aria-invalid={!!err} onChange={(e) => { setV(e.target.value); setErr(''); }} /></label>
    <button className="btn ring small">Lưu giờ mở</button><button type="button" className="btn quiet small" onClick={onClose}>Huỷ</button>
    <p id={`sch${id}`} className={err ? 'bad' : ''} role={err ? 'alert' : undefined}>{err || (wasOpen ? 'Bài đang mở sẽ khoá lại cho tới giờ hẹn.' : 'Tính theo giờ trên máy này.')}</p>
  </form>;
}

function StudentPicker({ students, value, onPick }: { students: AdminUser[]; value?: AdminUser; onPick: (id?: number) => void }) {
  const [q, setQ] = useState(''); const [at, setAt] = useState(0); const list = useId();
  if (value) return <div className="qt-chosen"><span><b>{value.name}</b> {value.className ?? 'Chưa có lớp'}{!value.active && ', tài khoản đang khoá'}</span><button className="icon-btn" aria-label="Chọn học sinh khác" onClick={() => { setQ(''); onPick(); }}><X size={20} /></button></div>;
  const key = plain(q); const found = students.filter((s) => plain(`${s.name} ${s.username} ${s.className ?? ''}`).includes(key)).slice(0, 8);
  return <div className="qt-search"><Search size={19} aria-hidden />
    <input autoFocus className="input" role="combobox" aria-expanded aria-controls={list} aria-activedescendant={found[at] && `${list}-${found[at].id}`} aria-label="Tìm học sinh" placeholder="Tên, tên đăng nhập hoặc lớp" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }}
      onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(0, Math.min(found.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))); } if (e.key === 'Enter' && found[at]) onPick(found[at].id); }} />
    <ul id={list} role="listbox" aria-label="Học sinh">{found.map((s, i) => <li key={s.id} id={`${list}-${s.id}`} role="option" aria-selected={i === at} onClick={() => onPick(s.id)}><b>{s.name}</b><span>{s.username} · {s.className ?? 'Chưa có lớp'}</span></li>)}{!found.length && <li className="none" role="presentation">Không tìm thấy học sinh nào.</li>}</ul>
  </div>;
}
