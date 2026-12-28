// Hợp đồng dữ liệu dùng chung cho server, giao diện và nội dung bài học.
export type Role = 'student' | 'teacher' | 'admin';

export const GAME_IDS = ['meteor', 'memory', 'assemble', 'navigator', 'bughunt', 'gates', 'typing', 'boss'] as const;
export type GameId = (typeof GAME_IDS)[number];

/* ---------- Câu hỏi ôn tập ---------- */
interface QBase {
  id: string; // duy nhất trong bài, vd "q01"
  part: 1 | 2; // Ôn tập phần 1 / phần 2
  prompt: string;
  code?: string; // đoạn code minh hoạ (Python)
  explain: string; // giải thích sau khi trả lời
}
export type Question =
  | (QBase & { kind: 'choice'; options: string[]; answer: number })
  | (QBase & { kind: 'bool'; answer: boolean })
  | (QBase & { kind: 'output'; code: string; answer: string }) // học sinh gõ đúng những gì máy in ra
  | (QBase & { kind: 'blank'; code: string; answers: string[][] }) // code chứa ___ ; mỗi chỗ trống có danh sách đáp án chấp nhận
  | (QBase & { kind: 'order'; lines: string[] }) // lines theo thứ tự ĐÚNG, giữ nguyên thụt lề
  | (QBase & { kind: 'match'; pairs: [string, string][] });

/** Bản gửi cho học sinh: không có đáp án. */
export interface PublicQuestion {
  id: string; part: 1 | 2; kind: Question['kind']; prompt: string; code?: string;
  options?: string[]; // choice
  blanks?: number; // blank
  lines?: string[]; // order: đã xáo trộn
  left?: string[]; right?: string[]; // match: right đã xáo trộn
}
/** choice: number · bool: boolean · output: string · blank: string[] · order: string[] (các dòng theo thứ tự) · match: string[] (vế phải theo thứ tự left) */
export type AnswerValue = number | boolean | string | string[];
export interface AnswerResult { correct: boolean; explain: string; solution: AnswerValue; alreadyAnswered: boolean }

/* ---------- Dữ liệu trò chơi ---------- */
export interface ShotItem { q: string; correct: string; wrong: string[] } // wrong: đúng 3 đáp án, mỗi đáp án <= 22 ký tự
export interface GateItem { statement: string; truth: boolean; why: string }
export interface PairItem { a: string; b: string } // mỗi vế <= 26 ký tự
export interface PuzzleItem { title: string; goal: string; lines: string[]; distractors: string[] } // lines: 3-7 dòng đúng thứ tự
export interface BugItem { title: string; code: string[]; bugLine: number; error: string; fixes: string[]; answer: number; why: string } // bugLine đếm từ 0
export interface GameData {
  shots: ShotItem[]; // >= 14, dùng cho meteor + boss
  gates: GateItem[]; // >= 14
  pairs: PairItem[]; // >= 10
  puzzles: PuzzleItem[]; // >= 5
  bugs: BugItem[]; // >= 6
  snippets: string[]; // >= 10 dòng code ngắn 8-46 ký tự để luyện gõ
}

/* ---------- Thực hành ---------- */
export interface PyTest {
  name: string; // vd "Chào đúng tên người dùng"
  inputs: string[]; // lần lượt trả cho input()
  expect: string[]; // các đoạn phải xuất hiện trong phần in ra, theo thứ tự
  absent?: string[]; // các đoạn KHÔNG được xuất hiện trong phần in ra
  mustUse?: string[]; // regex phải có trong code
  forbid?: string[]; // regex không được có trong code
}
export interface PromptCheck { name: string; pattern: string; must: boolean; hint: string } // regex cờ iu; must=false: không được khớp
interface TaskBase { id: 1 | 2; title: string; story: string; steps: string[]; hints: string[]; starter: string }
export type PracticeTask =
  | (TaskBase & { kind: 'python'; tests: PyTest[]; sample: { inputs: string[]; output: string }; solution: string })
  | (TaskBase & { kind: 'prompt'; checks: PromptCheck[]; solution: string });

export interface Flashcard { front: string; back: string; code?: string }
export interface LessonContent {
  id: number; title: string;
  course?: number; // khóa chứa bài này, mặc định Khóa 1
  tagline: string; // một câu ngắn cho học sinh
  objectives: string[];
  cards: Flashcard[]; // 8-10
  questions: Question[]; // 14: 7 câu phần 1, 7 câu phần 2
  practice: [PracticeTask, PracticeTask];
  games: GameId[]; // 4 trò, luôn kết thúc bằng 'boss'
  gameData: GameData;
}

/* ---------- API ---------- */
export interface Me {
  id: number; username: string; name: string; role: Role;
  className: string | null; stars: number; coins: number; streak: number;
  skin: string; // màu Rô trong trò chơi, theo tên lửa đang dùng
  look: Look; owned: string[]; // owned: mã món đã mua, không kể món có sẵn
  mustChangePassword: boolean;
}
export type Slot = 'do' | 'tau' | 'lua' | 'vong' | 'ban' | 'canh';
/** Nhân vật của em: trang phục, tên lửa, đuôi lửa, đồ bay quanh tàu, bạn đồng hành, bối cảnh. gender null = chưa chọn. */
export interface Look { gender: 'nam' | 'nu' | null; do: string; tau: string; lua: string; vong: string | null; ban: string | null; canh: string }
/** Số liệu để xét điều kiện mua món hiếm. */
export type Feats = Record<'lessons' | 'courses' | 'boss' | 'perfect', number>;
/** Một khóa học, tính riêng cho người đang xem. */
export interface CourseSummary { id: number; subject: string; name: string; blurb: string; open: boolean; lessons: number; openLessons: number; done: number; score: number | null }
/** Luật mở khóa. Ưu tiên: học sinh > lớp > mặc định (chỉ Khóa 1 mở sẵn). */
export interface CourseRule { scope: 'class' | 'student'; scopeId: number; courseId: number; open: boolean }
/** Bảng điều khiển khóa học của một lớp, cho giảng viên. */
export interface CourseBoard { classId: number; courses: { id: number; name: string; lessons: number; byDefault: boolean }[]; students: { id: number; name: string; username: string; active: boolean }[]; rules: CourseRule[] }
/** Một phần việc là ôn tập, thực hành 1 hoặc thực hành 2 của một bài. Tiến độ = số phần đã xong / tổng số phần của khóa. */
export interface CourseProgress { id: number; name: string; done: number; total: number; percent: number; lessonsDone: number; lessons: number; score: number | null; week: number; /** % tích luỹ ở cuối 8 tuần gần nhất, tuần cuối kết thúc hôm nay */ weeks: number[] }
export interface LessonProgress { id: number; course: number; title: string; quizFirst: number | null; quiz: number | null; th1: number | null; th2: number | null }
export interface StudentProgress { id: number; name: string; username: string; lastActive: string | null; daysWeek: number; /** điểm ôn tập tăng trung bình ở những bài đã làm lại */ gain: number | null; courses: CourseProgress[]; lessons: LessonProgress[] }
export interface LessonSummary {
  id: number; course: number; title: string; tagline: string; open: boolean; opensAt: string | null;
  quizScore: number | null; th1: number | null; th2: number | null;
  score: number | null; // trung bình các phần đã làm
  gameStars: number; // tổng sao game trong bài
  quizGoing: boolean; // đang ôn tập dở: đã trả lời vài câu, chưa nộp
  done: boolean; // xong ôn tập và cả 2 bài thực hành đạt hết kiểm tra
}
export interface GameProgress { gameId: GameId; best: number; stars: number; plays: number }
export type Lang = 'vi' | 'en';
export interface SubmissionInfo {
  lang: Lang; // đề em làm là tiếng Việt hay tiếng Anh, để chấm lại bằng đúng bộ kiểm tra
  id: number; task: 1 | 2; code: string; passed: number; total: number;
  score: number; // máy chấm: % kiểm tra đạt
  tries: number; // số lần đã nộp bài này
  at: string;
}
export interface LessonDetail extends LessonSummary {
  objectives: string[]; cards: Flashcard[];
  quizTotal: number; quizAnswered: number;
  practice: (PracticeTask & { solution?: undefined })[];
  games: { id: GameId; enabled: boolean; best: number; stars: number; plays: number }[];
  gameData: GameData;
  submissions: SubmissionInfo[]; // lần nộp điểm cao nhất của mỗi task
}
export interface QuizState {
  attemptId: number; questions: PublicQuestion[];
  answered: Record<string, { value: AnswerValue; result: AnswerResult }>;
  finished: boolean; score: number | null;
}
export interface Reward { stars: number; coins: number; newBadges: string[] } // mã huy hiệu, như "boss:3"

export interface FeedbackMessage { author: string; role: Role; text: string; at: string }
export interface FeedbackTicket {
  id: number; userId: number; author: string; className: string | null;
  topic: 'bai-hoc' | 'cham-diem' | 'loi-ky-thuat' | 'gop-y'; title: string;
  status: 'moi' | 'dang-xu-ly' | 'da-xong'; createdAt: string; messages: FeedbackMessage[];
}
export interface ClassInfo { id: number; name: string; teacherId: number | null; teacherName: string | null; students: number; waiting: number /* dự án chờ duyệt */ }
export interface GradebookCell { score: number | null; quiz: number | null; th1: number | null; th2: number | null }
export interface GradebookRow { id: number; name: string; username: string; stars: number; lastActive: string | null; lessons: Record<number, GradebookCell> }

export interface AdminUser {
  id: number; username: string; name: string; role: Role; classId: number | null; className: string | null;
  active: boolean; stars: number; lastActive: string | null;
}
export type AccessScope = 'all' | 'class' | 'student';
export interface AccessRule { scope: AccessScope; scopeId: number; lessonId: number; open: boolean; opensAt: string | null } // scopeId = 0 khi scope = 'all'
export interface AdminOverview {
  students: number; teachers: number; classes: number; openLessons: number; activeToday: number;
  submissionsWeek: number; openTickets: number; waitingProjects: number;
  daily: { day: string; active: number }[]; // 14 ngày
}

/* ---------- Dự án cuối khóa và chứng nhận ---------- */
export type ProjectStatus = 'nhap' | 'cho-duyet' | 'can-sua' | 'dat';
export interface ProjectInfo { title: string; summary: string; code: string; link: string; status: ProjectStatus; note: string; reviewer: string | null; reviewedAt: string | null; submittedAt: string | null; updatedAt: string }
export interface Certificate { id: number; no: string; courseId: number; courseName: string; student: string; project: string; giver: string | null; at: string }
/** Dự án của một khóa, cho học sinh. open: được làm và gửi. byTeacher: thầy cô đang khoá phần này với cả lớp. */
export interface ProjectSlot { courseId: number; courseName: string; open: boolean; byTeacher: boolean; lessons: number; lessonsDone: number; project: ProjectInfo | null; certificate: Certificate | null }
/** Dự án một khóa của cả lớp, cho giảng viên. rule: null = tự mở khi từng em học xong khóa. */
export interface ProjectBoard {
  classId: number; course: number; courses: { id: number; name: string; waiting: number }[]; lessons: number; rule: boolean | null;
  rows: { id: number; name: string; username: string; open: boolean; courseOpen: boolean; lessonsDone: number; project: { title: string; status: ProjectStatus; submittedAt: string | null } | null; certificate: number | null }[];
}
export interface ProjectReview { student: { id: number; name: string; classId: number; className: string }; course: { id: number; name: string }; lessons: number; lessonsDone: number; project: ProjectInfo; certificate: Certificate | null }
