const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/dist-IueNRYNd.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/chunk-7UUTIDJI-BcbYtx23.js","assets/preload-helper-N8yn6Lce.js"])))=>i.map(i=>d[i]);
import{i}from"./node-DcS5qG5s.js";import{t}from"./preload-helper-N8yn6Lce.js";async function n(n={}){if(n.url){i.types.setTypeParser(20,Number),i.types.setTypeParser(1700,Number);let t=new i.Pool({connectionString:n.url,max:8});t.on(`error`,i=>console.error(`Kết nối database bị ngắt:`,i.message));let r=i=>({query:async(t,n)=>(await i.query(t,n)).rows});return{...r(t),exec:async i=>{await t.query(i)},tx:async i=>{let n=await t.connect();try{await n.query(`begin`);let t=await i(r(n));return await n.query(`commit`),t}catch(i){throw await n.query(`rollback`).catch(()=>{}),i}finally{n.release()}},close:()=>t.end()}}let{PGlite:r}=await t(async()=>{let{PGlite:i}=await import(`./dist-IueNRYNd.js`);return{PGlite:i}},__vite__mapDeps([0,1,2,3]));n.dir&&n.dir;let e={20:Number,1700:Number},a=n.dir?new r(n.dir,{parsers:e}):new r({parsers:e});return await a.waitReady,{query:async(i,t)=>(await a.query(i,t)).rows,exec:async i=>{await a.exec(i)},tx:i=>a.transaction(t=>i({query:async(i,n)=>(await t.query(i,n)).rows})),close:()=>a.close()}}var r=`
create table if not exists classes (id serial primary key, name text not null unique, teacher_id int);
create table if not exists users (
  id serial primary key, username text not null unique, name text not null, role text not null check (role in ('student','teacher','admin')),
  pass text not null, class_id int references classes(id) on delete set null, active boolean not null default true,
  must_change boolean not null default false, stars int not null default 0, coins int not null default 0,
  streak int not null default 0, streak_day date, look jsonb not null default '{}', owned jsonb not null default '[]',
  last_active timestamptz, created_at timestamptz not null default now());
alter table users add column if not exists look jsonb not null default '{}';
alter table users add column if not exists owned jsonb not null default '[]';
-- Bản cũ bán màu sơn: trả lại đủ tiền cho em nào đã mua rồi mới bỏ cột.
do $$ begin if exists (select from information_schema.columns where table_schema=current_schema() and table_name='users' and column_name='owned_skins') then
  update users set coins = coins + (select coalesce(sum(case s when 'mint' then 60 when 'sun' then 90 when 'ice' then 120 when 'berry' then 160 when 'night' then 220 when 'gold' then 400 else 0 end), 0) from jsonb_array_elements_text(owned_skins) s);
  alter table users drop column owned_skins, drop column skin; end if; end $$;
create table if not exists sessions (token text primary key, user_id int not null references users(id) on delete cascade, expires_at timestamptz not null);
create table if not exists access_rules (
  scope text not null check (scope in ('all','class','student')), scope_id int not null default 0, lesson_id int not null,
  open boolean not null, opens_at timestamptz, primary key (scope, scope_id, lesson_id));
create table if not exists course_rules (
  scope text not null check (scope in ('class','student')), scope_id int not null, course_id int not null, open boolean not null, primary key (scope, scope_id, course_id));
create table if not exists game_rules (game_id text primary key, enabled boolean not null);
create table if not exists quiz_attempts (
  id serial primary key, user_id int not null references users(id) on delete cascade, lesson_id int not null,
  answers jsonb not null default '{}', score int, created_at timestamptz not null default now(), finished_at timestamptz);
create index if not exists quiz_user on quiz_attempts(user_id, lesson_id);
-- teacher_score, comment, graded_by, graded_at: từ hồi thầy cô còn chấm tay. App không dùng nữa, giữ cột để không mất dữ liệu cũ.
create table if not exists submissions (
  id serial primary key, user_id int not null references users(id) on delete cascade, lesson_id int not null, task int not null,
  code text not null, passed int not null, total int not null, auto_score int not null, teacher_score int, comment text,
  graded_by int references users(id) on delete set null, graded_at timestamptz, created_at timestamptz not null default now());
-- Đề em làm bằng tiếng nào thì sau này chấm lại bằng bộ kiểm tra tiếng đó.
alter table submissions add column if not exists lang text not null default 'vi';
create index if not exists sub_user on submissions(user_id, lesson_id, task, id desc);
create table if not exists game_scores (
  user_id int not null references users(id) on delete cascade, lesson_id int not null, game_id text not null,
  best int not null, stars int not null, plays int not null default 1, updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id, game_id));
create table if not exists badges (user_id int not null references users(id) on delete cascade, badge text not null, at timestamptz not null default now(), primary key (user_id, badge));
create table if not exists activity (user_id int not null references users(id) on delete cascade, day date not null, stars int not null default 0, primary key (user_id, day));
alter table activity add column if not exists stars int not null default 0;
create table if not exists feedback (
  id serial primary key, user_id int not null references users(id) on delete cascade, topic text not null, title text not null,
  status text not null default 'moi', created_at timestamptz not null default now());
create table if not exists feedback_messages (
  id serial primary key, feedback_id int not null references feedback(id) on delete cascade, user_id int references users(id) on delete set null,
  body text not null, at timestamptz not null default now());
-- Dự án cuối khóa: mỗi em một dự án cho mỗi khóa. note: lời nhắn của thầy cô ở lần duyệt gần nhất.
create table if not exists projects (
  id serial primary key, user_id int not null references users(id) on delete cascade, course_id int not null,
  title text not null default '', summary text not null default '', code text not null default '', link text not null default '',
  status text not null default 'nhap' check (status in ('nhap','cho-duyet','can-sua','dat')), note text not null default '',
  reviewed_by int references users(id) on delete set null, reviewed_at timestamptz, submitted_at timestamptz,
  updated_at timestamptz not null default now(), created_at timestamptz not null default now(), unique (user_id, course_id));
-- Không có dòng nào cho lớp = tự mở khi em học xong mọi bài của khóa.
create table if not exists project_rules (class_id int not null references classes(id) on delete cascade, course_id int not null, open boolean not null, primary key (class_id, course_id));
create table if not exists certificates (
  id serial primary key, user_id int not null references users(id) on delete cascade, course_id int not null,
  given_by int references users(id) on delete set null, at timestamptz not null default now(), unique (user_id, course_id));
`;export{r as SCHEMA,n as openDb};