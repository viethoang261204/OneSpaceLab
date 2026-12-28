// Dự án cuối khóa và chứng nhận. Học sinh tự làm sản phẩm, gửi thầy cô duyệt; duyệt xong và học đủ bài thì thầy cô trao chứng nhận.
import type { Request, Router } from 'express';
import type { Db, Q, Row } from './db.ts';
import { HttpError, need } from './auth.ts';
import { courseOpen, loadCourseRules } from './access.ts';
import { bool, int, iso, oneOf, str } from './check.ts';
import { courseOf, lessons } from './content.ts';
import { marksFor } from './progress.ts';
import { COURSES } from '../shared/catalog.ts';
import type { Certificate, ClassInfo, ProjectBoard, ProjectInfo, ProjectSlot } from '../shared/types.ts';

const CODE_MAX = 60000;
const courseLessons = (id: number) => [...lessons.values()].filter((l) => courseOf(l) === id);
const courseArg = (v: unknown) => { const id = int(v, 'Khóa học'), c = COURSES.find((x) => x.id === id); if (!c) throw new HttpError(404, 'Không có khóa này.'); return c; };
const info = (p: Row): ProjectInfo => ({ title: p.title, summary: p.summary, code: p.code, link: p.link, status: p.status, note: p.note, reviewer: p.reviewer ?? null, reviewedAt: iso(p.reviewed_at), submittedAt: iso(p.submitted_at), updatedAt: iso(p.updated_at)! });
const cert = (c: Row): Certificate => ({ id: c.id, no: `OSL-${new Date(c.at).getFullYear()}-${String(c.id).padStart(4, '0')}`, courseId: c.course_id, courseName: COURSES.find((x) => x.id === c.course_id)?.name ?? 'Khóa ' + c.course_id, student: c.student, project: c.project ?? '', giver: c.giver ?? null, at: iso(c.at)! });
const PROJECT = 'select p.*, r.name reviewer from projects p left join users r on r.id=p.reviewed_by';
const CERT = 'select c.*, s.name student, s.class_id, k.teacher_id, g.name giver, p.title project from certificates c join users s on s.id=c.user_id left join classes k on k.id=s.class_id left join users g on g.id=c.given_by left join projects p on p.user_id=c.user_id and p.course_id=c.course_id';

/** Đường dẫn sản phẩm: chỉ nhận http(s), để thầy cô bấm vào không chạy mã lạ. */
const linkOf = (v: unknown) => {
  if (v === undefined || v === '') return ''; const s = str(v, 'Đường dẫn', 500, 0); if (!s) return '';
  let u: URL; try { u = new URL(s); } catch { throw new HttpError(400, 'Đường dẫn chưa đúng. Em chép cả phần https:// nhé.'); }
  if (!/^https?:$/.test(u.protocol)) throw new HttpError(400, 'Đường dẫn phải bắt đầu bằng https://'); return u.href;
};

export function projectRoutes(api: Router, db: Db, h: { classList: (u: Row) => Promise<ClassInfo[]>; myStudent: (q: Request, id: number) => Promise<Row> }) {
  const loadRules = () => db.query('select * from project_rules');
  /** Học xong mấy bài của khóa, và phần dự án đã mở chưa. Thầy cô chưa đặt gì cho lớp thì tự mở khi em học xong mọi bài. */
  const stateFor = async (users: Row[]) => {
    const marks = await marksFor(db, users.map((u) => u.id)), rules = await loadRules(), access = await loadCourseRules(db);
    return (u: Row, course: number) => {
      const ls = courseLessons(course), done = ls.filter((l) => { const m = marks.get(u.id + ':' + l.id); return m?.quiz != null && m.th1 === 100 && m.th2 === 100; }).length;
      const rule = rules.find((r) => r.class_id === u.class_id && r.course_id === course)?.open as boolean | undefined;
      return { lessons: ls.length, lessonsDone: done, course: courseOpen(access, u as any, course), open: courseOpen(access, u as any, course) && (rule ?? (ls.length > 0 && done === ls.length)), byTeacher: rule === false };
    };
  };
  const projectOf = async (q: Q, uid: number, course: number, lock = false) => (await q.query(`${PROJECT} where p.user_id=$1 and p.course_id=$2${lock ? ' for update of p' : ''}`, [uid, course]))[0] as Row | undefined;
  const certOf = async (q: Q, uid: number, course: number) => (await q.query(`${CERT} where c.user_id=$1 and c.course_id=$2`, [uid, course]))[0] as Row | undefined;

  /* ---------- Học sinh ---------- */
  const slots = async (u: Row): Promise<ProjectSlot[]> => {
    const at = await stateFor([u]), ps = await db.query(`${PROJECT} where p.user_id=$1`, [u.id]), cs = await db.query(`${CERT} where c.user_id=$1`, [u.id]);
    return COURSES.flatMap((c) => {
      const s = at(u, c.id), p = ps.find((x) => x.course_id === c.id), k = cs.find((x) => x.course_id === c.id);
      if (!p && !k && !(s.course && (s.lessons || s.open))) return []; // khóa em chưa học tới thì chưa cần hiện
      return [{ courseId: c.id, courseName: c.name, open: s.open, byTeacher: s.byTeacher, lessons: s.lessons, lessonsDone: s.lessonsDone, project: p ? info(p) : null, certificate: k ? cert(k) : null }];
    });
  };
  api.get('/projects', need('student'), async (q, r) => { r.json(await slots(q.user)); });
  const slot = async (u: Row, course: number) => (await slots(u)).find((s) => s.courseId === course);
  const mustOpen = async (u: Row, course: number) => { if (!(await stateFor([u]))(u, course).open) throw new HttpError(403, 'Phần dự án của khóa này chưa mở.'); };
  /** Lưu nháp. submit = true thì gửi luôn cho thầy cô. */
  const save = async (q: Request, submit: boolean) => {
    const c = courseArg(q.params.course), b = q.body ?? {}; await mustOpen(q.user, c.id);
    const title = str(b.title, 'Tên dự án', 80, 0), summary = str(b.summary, 'Phần giới thiệu', 1500, 0), link = submit ? linkOf(b.link) : str(b.link ?? '', 'Đường dẫn', 500, 0);
    if (typeof b.code !== 'string') throw new HttpError(400, 'Thiếu code.'); const code = b.code.normalize('NFC'); if (code.length > CODE_MAX) throw new HttpError(400, 'Code dài quá 60.000 ký tự.');
    if (submit) {
      if (q.user.class_id == null) throw new HttpError(400, 'Em chưa được xếp lớp nên chưa có thầy cô duyệt. Em báo trung tâm nhé.');
      if (!title) throw new HttpError(400, 'Em đặt tên cho dự án đã nhé.');
      if (!code.trim() && !link) throw new HttpError(400, 'Em cần có code hoặc đường dẫn tới sản phẩm.');
    }
    await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [q.user.id]);
      const p = await projectOf(t, q.user.id, c.id, true);
      if (p?.status === 'cho-duyet') throw new HttpError(409, 'Dự án đang chờ thầy cô duyệt. Muốn sửa thì em rút lại trước.'); if (p?.status === 'dat') throw new HttpError(409, 'Dự án đã được duyệt nên không sửa được nữa.');
      await t.query(`insert into projects(user_id,course_id,title,summary,code,link,status,submitted_at) values($1,$2,$3,$4,$5,$6,$7,$8)
        on conflict (user_id,course_id) do update set title=excluded.title, summary=excluded.summary, code=excluded.code, link=excluded.link, status=excluded.status, submitted_at=coalesce(excluded.submitted_at, projects.submitted_at), updated_at=now()`,
      [q.user.id, c.id, title, summary, code, link, submit ? 'cho-duyet' : p?.status ?? 'nhap', submit ? new Date().toISOString() : null]);
    }); return slot(q.user, c.id);
  };
  api.put('/projects/:course', need('student'), async (q, r) => { r.json(await save(q, false)); });
  api.post('/projects/:course/submit', need('student'), async (q, r) => { r.json(await save(q, true)); });
  api.post('/projects/:course/withdraw', need('student'), async (q, r) => {
    const c = courseArg(q.params.course);
    if (!(await db.query("update projects set status=case when note='' then 'nhap' else 'can-sua' end, updated_at=now() where user_id=$1 and course_id=$2 and status='cho-duyet' returning id", [q.user.id, c.id])).length) throw new HttpError(409, 'Dự án không còn ở trạng thái chờ duyệt.');
    r.json(await slot(q.user, c.id));
  });
  api.get('/certificates/:id', need(), async (q, r) => {
    const [c] = await db.query(`${CERT} where c.id=$1`, [int(q.params.id)]), u = q.user;
    if (!c || !(u.role === 'admin' || c.user_id === u.id || (u.role === 'teacher' && c.teacher_id === u.id))) throw new HttpError(404, 'Không có chứng nhận này.'); r.json(cert(c));
  });

  /* ---------- Giảng viên (lớp mình) và admin (mọi lớp) ---------- */
  const staff = need('teacher', 'admin');
  const board = async (q: Request): Promise<ProjectBoard> => {
    const c = (await h.classList(q.user)).find((x) => x.id === int(q.params.id)); if (!c) throw new HttpError(404, 'Không có lớp này.');
    const ss = await db.query("select * from users where class_id=$1 and role='student' order by name", [c.id]), ids = ss.map((s) => s.id), at = await stateFor(ss);
    const ps = await db.query('select user_id, course_id, title, status, submitted_at from projects where user_id=any($1::int[])', [ids]), cs = await db.query('select id, user_id, course_id from certificates where user_id=any($1::int[])', [ids]);
    const wait = (id: number) => ps.filter((p) => p.course_id === id && p.status === 'cho-duyet').length;
    // Không chọn khóa thì mở khóa đang có dự án chờ duyệt.
    const pick = q.query.khoa === undefined ? COURSES.find((k) => wait(k.id)) ?? COURSES.findLast((k) => ps.some((p) => p.course_id === k.id)) ?? COURSES[0] : courseArg(q.query.khoa);
    return { classId: c.id, course: pick.id, courses: COURSES.map((k) => ({ id: k.id, name: k.name, waiting: wait(k.id) })), lessons: courseLessons(pick.id).length,
      rule: (await loadRules()).find((x) => x.class_id === c.id && x.course_id === pick.id)?.open ?? null,
      rows: ss.map((s) => { const p = ps.find((x) => x.user_id === s.id && x.course_id === pick.id), k = at(s, pick.id); return { id: s.id, name: s.name, username: s.username, open: k.open, courseOpen: k.course, lessonsDone: k.lessonsDone, project: p ? { title: p.title, status: p.status, submittedAt: iso(p.submitted_at) } : null, certificate: cs.find((x) => x.user_id === s.id && x.course_id === pick.id)?.id ?? null }; }) };
  };
  api.get('/teacher/classes/:id/projects', staff, async (q, r) => { r.json(await board(q)); });
  /** body: { open: true | false | null }, null = tự mở khi từng em học xong khóa. Khóa chọn bằng ?khoa= */
  api.put('/teacher/classes/:id/projects', staff, async (q, r) => {
    const b = await board(q), open = q.body?.open === null ? null : bool(q.body?.open, 'Trạng thái');
    if (open === null) await db.query('delete from project_rules where class_id=$1 and course_id=$2', [b.classId, b.course]);
    else await db.query('insert into project_rules(class_id,course_id,open) values($1,$2,$3) on conflict (class_id,course_id) do update set open=excluded.open', [b.classId, b.course, open]);
    r.json(await board(q));
  });
  const detail = async (s: Row, course: { id: number; name: string }) => {
    const p = await projectOf(db, s.id, course.id), c = await certOf(db, s.id, course.id), k = (await stateFor([s]))(s, course.id);
    if (!p || p.status === 'nhap') throw new HttpError(404, 'Em này chưa gửi dự án của khóa này.'); // bản nháp là của riêng em, gửi rồi thầy cô mới xem
    return { student: { id: s.id, name: s.name, classId: s.class_id, className: s.class_name }, course: { id: course.id, name: course.name }, lessons: k.lessons, lessonsDone: k.lessonsDone, project: info(p), certificate: c ? cert(c) : null };
  };
  const target = async (q: Request) => [await h.myStudent(q, int(q.params.id)), courseArg(q.params.course)] as const;
  api.get('/teacher/students/:id/projects/:course', staff, async (q, r) => { r.json(await detail(...await target(q))); });
  /** body: { status: 'dat' | 'can-sua', note, submittedAt }. submittedAt là bản thầy cô đang xem: em vừa rút hay gửi bản mới thì không duyệt nhầm. */
  api.post('/teacher/students/:id/projects/:course/review', staff, async (q, r) => {
    const [s, c] = await target(q), b = q.body ?? {}, status = oneOf(b.status, ['dat', 'can-sua'], 'Kết quả'), note = str(b.note ?? '', 'Lời nhắn', 1000, 0);
    if (status === 'can-sua' && !note) throw new HttpError(400, 'Ghi cho em biết cần sửa gì.');
    await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [s.id]);
      const p = await projectOf(t, s.id, c.id, true); if (!p || p.status === 'nhap') throw new HttpError(404, 'Em này chưa gửi dự án của khóa này.');
      if (iso(p.submitted_at) !== b.submittedAt || p.status === 'can-sua') throw new HttpError(409, 'Dự án vừa thay đổi. Tải lại trang để xem bản mới nhất.');
      if (status === 'can-sua' && await certOf(t, s.id, c.id)) throw new HttpError(409, 'Em đã có chứng nhận. Thu hồi chứng nhận trước rồi mới yêu cầu sửa.');
      await t.query('update projects set status=$2, note=$3, reviewed_by=$4, reviewed_at=now() where id=$1', [p.id, status, note, q.user.id]);
    }); r.json(await detail(s, c));
  });
  /** body: { give: true | false }: trao hoặc thu hồi. */
  api.post('/teacher/students/:id/projects/:course/certificate', staff, async (q, r) => {
    const [s, c] = await target(q), give = bool(q.body?.give, 'Yêu cầu');
    await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [s.id]);
      if (!give) return void await t.query('delete from certificates where user_id=$1 and course_id=$2', [s.id, c.id]);
      if ((await projectOf(t, s.id, c.id))?.status !== 'dat') throw new HttpError(409, 'Duyệt dự án trước rồi mới trao chứng nhận.');
      const m = await marksFor(t, [s.id]), left = courseLessons(c.id).filter((l) => { const x = m.get(s.id + ':' + l.id); return !(x?.quiz != null && x.th1 === 100 && x.th2 === 100); }).length;
      if (left) throw new HttpError(409, `Em còn ${left} bài chưa xong nên chưa hoàn thành khóa học.`);
      await t.query('insert into certificates(user_id,course_id,given_by) values($1,$2,$3) on conflict (user_id,course_id) do nothing', [s.id, c.id, q.user.id]);
    }); r.json(await detail(s, c));
  });
}
