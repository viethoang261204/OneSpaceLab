// Mỗi bài 6 màn. Sửa màn xong nhớ chạy: node src/games/navigator/check.ts
import type { Op } from './engine.ts';
export interface Level {
  name: string; goal: string; hint: string;
  maps: string[][]; // nhiều bản đồ: cùng một chương trình phải bay được tất cả
  tools: Op[]; max: number;
  start?: string; // chương trình cho sẵn (đang sai) để học sinh sửa
  solution: string;
}
const MOVE: Op[] = ['T', 'L', 'R'], FOR: Op[] = [...MOVE, 'for'], WHILE: Op[] = [...FOR, 'while'], IF: Op[] = [...WHILE, 'if'], ELSE: Op[] = [...IF, 'else'];

const order: Level[] = [
  { name: 'Cất cánh', goal: 'Bay thẳng, gom sao rồi đáp xuống hành tinh. Mỗi tien() bay đúng 1 ô.', hint: 'Đếm số ô từ tàu tới hành tinh, mỗi ô là một tien().', tools: MOVE, max: 6,
    maps: [['.#...', '>.*.P', '...#.']], solution: 'T T T T' },
  { name: 'Khúc cua đầu tiên', goal: 'Lệnh rẽ chỉ quay mũi tàu, chưa bay đi. Rẽ xong phải tien() tiếp.', hint: 'Bay tới dưới ngôi sao, rẽ về phía nó, rồi bay tiếp.', tools: MOVE, max: 7,
    maps: [['.#P.', '..*#', '>...', '#..#']], solution: 'T T L T T' },
  { name: 'Đường gấp khúc', goal: 'Máy chạy từng dòng từ trên xuống. Viết lệnh theo đúng thứ tự tàu cần bay.', hint: 'Đường này rẽ hai lần, hai lần rẽ ngược hướng nhau.', tools: MOVE, max: 9,
    maps: [['..#..', '.*.P.', '#.#.#', '>.#..']], solution: 'T L T T R T T' },
  { name: 'Lệnh bị xáo trộn', goal: 'Các lệnh đã đủ nhưng sai thứ tự. Đổi chỗ các khối để tàu vòng qua đá.', hint: 'Bay hết đoạn thẳng đầu tiên rồi mới tới lệnh rẽ. Giữ tay nắm của khối để kéo.', tools: MOVE, max: 7,
    maps: [['..*.', '.#P#', '^#..']], start: 'T R T T T R T', solution: 'T T R T T R T' },
  { name: 'Ngôi sao trong hẻm', goal: 'Rẽ vào lấy ngôi sao rồi mới bay tới hành tinh.', hint: 'Muốn quay đầu, rẽ cùng một phía hai lần liền.', tools: MOVE, max: 11,
    maps: [['..#..', '.#*#.', '>...P', '.#.#.']], solution: 'T T L T L L T L T T' },
  { name: 'Mê cung sao', goal: 'Đường dài nhất hôm nay. Chạy thử từng đoạn, sửa rồi viết tiếp cũng được.', hint: 'Lần theo đường trống: xuống đáy chữ U rồi lên lấy ngôi sao cuối.', tools: MOVE, max: 16,
    maps: [['>.#*.', '#.#.P', '#.*.#', '.#.#.']], solution: 'T R T T L T T L T T R T R T' },
];
const loops: Level[] = [
  { name: 'Đường thẳng dài', goal: 'Chỉ được 2 khối mà phải bay 6 ô. Đặt tien() vào trong vòng lặp for.', hint: 'Số trong range() là số lượt lặp. Đếm số ô cần bay.', tools: FOR, max: 2,
    maps: [['.#...#.', '>.*.*.P', '..#....']], solution: 'for6 .T' },
  { name: 'Hai đoạn đường', goal: 'Hai đoạn thẳng dài khác nhau: mỗi đoạn một vòng lặp, rẽ ở giữa.', hint: 'Lệnh rẽ nằm giữa hai vòng lặp và không thụt vào.', tools: FOR, max: 5,
    maps: [['.#...P', '...#.*', '.#....', '..#..*', '>.*...']], solution: 'for5 .T L for4 .T' },
  { name: 'Bậc thang', goal: 'Tìm đoạn đường giống hệt nhau được lặp lại, rồi đặt cả đoạn vào vòng lặp.', hint: 'Một bậc gồm: tiến, rẽ, tiến, rẽ ngược lại. Có mấy bậc?', tools: FOR, max: 5,
    maps: [['..#P', '.#*.', '#*.#', '>.#.']], solution: 'for3 .T .L .T .R' },
  { name: 'Thụt lề sai chỗ', goal: 'Chương trình cho sẵn bay thẳng mãi vì lệnh rẽ nằm ngoài vòng lặp. Em sửa giúp nhé.', hint: 'Bấm vào lệnh rẽ rồi bấm nút thụt vào.', tools: FOR, max: 4,
    maps: [['.#..#', '#P.*.', '..#..', '.>.*#', '#....']], start: 'for3 .T .T L', solution: 'for3 .T .T .L' },
  { name: 'Trước và sau vòng lặp', goal: 'Có lệnh chỉ làm một lần: đặt trước hoặc sau vòng lặp, không thụt vào.', hint: 'Quay mũi tàu trước, lặp các bậc thang, rồi tiến thêm một ô cuối.', tools: FOR, max: 7,
    maps: [['.##P.', '.#.*.', '#.*#.', '.*#..', '>.#..']], solution: 'L for3 .T .R .T .L T' },
  { name: 'Vòng lặp trong vòng lặp', goal: 'Bay quanh ba cạnh, mỗi cạnh 4 ô, chỉ với 4 khối. Đặt một for vào trong for khác.', hint: 'Vòng trong bay hết một cạnh. Vòng ngoài lặp lại: một cạnh rồi rẽ.', tools: FOR, max: 4,
    maps: [['P...*', '.#.#.', '..#.*', '.#.#.', '>.*..']], solution: 'for3 .for4 ..T .L' },
];
const until: Level[] = [
  { name: 'Bay tới khi tới', goal: 'Một chương trình cho hai chuyến bay, xa gần khác nhau. for hay while đây?', hint: 'while not toi_dich(): lặp khi chưa tới đích, nên xa hay gần đều đúng.', tools: WHILE, max: 2,
    maps: [['..#....', '>*.P#..', '.#...#.'], ['.#...#.', '>..*..P', '...#...']], solution: 'while .T' },
  { name: 'Rẽ rồi mới lặp', goal: 'Đoạn đầu của hai chuyến giống nhau, đoạn cuối dài ngắn khác nhau.', hint: 'Phần giống nhau viết trước vòng lặp, không thụt vào.', tools: WHILE, max: 4,
    maps: [['.#..', '.#.#', '.P..', '#*#.', '>.#.'], ['#P..', '..#.', '.*.#', '#.#.', '>...']], solution: 'T L while .T' },
  { name: 'Bậc thang bí ẩn', goal: 'Số bậc thang mỗi chuyến một khác. Lặp từng bậc cho tới khi điều kiện sai.', hint: 'Một bậc gồm bốn lệnh. Đặt cả bốn vào trong while.', tools: WHILE, max: 5,
    maps: [['.#...', '...#.', '.#P#.', '#*.#.', '>.#..'], ['..#.P', '.#.*.', '#.*.#', '.*.#.', '>.#..']], solution: 'while .T .L .T .R' },
  { name: 'Gặp đá thì rẽ', goal: 'Khúc cua ở chỗ khác nhau. Dùng if co_da(): để chỉ rẽ khi có đá ngay trước mũi tàu.', hint: 'Trong while: nếu có đá thì rẽ, sau đó luôn tiến một ô. Lệnh rẽ thụt vào if.', tools: IF, max: 4,
    maps: [['......', '.#P#..', '.#.#..', '..*.#.', '>..#..', '.#....'], ['...##.', '.P.*.#', '.#.#.#', '#..#*#', '>*...#', '..#.#.']], solution: 'while .if ..L .T' },
  { name: 'Ngõ cụt', goal: 'Lấy sao trong ngõ cụt rồi quay ra. Mép bản đồ cũng được co_da() coi là đá.', hint: 'Mỗi lượt chỉ làm một việc: có đá thì rẽ, còn không (else) thì tiến.', tools: ELSE, max: 5,
    maps: [['..#...', '.#.##.', 'P..>*#', '.#.##.', '...#..'], ['.#..#.', '...#..', '.#..#.', '.>..*#', '*..P#.']], solution: 'while .if ..L .else ..T' },
  { name: 'Hành trình cuối', goal: 'Những bậc thang khổng lồ, mỗi cạnh 3 ô. Kết hợp for và while nhé.', hint: 'Trong while đặt hai vòng for, mỗi vòng bay một cạnh, sau mỗi vòng là một lệnh rẽ.', tools: ELSE, max: 7,
    maps: [['.#....#', '...#...', '.#...#.', '.#.P...', '#..*#..', '.#..#.#', '>.*.#..'], ['.#...#P', '...#..*', '.#...#.', '.#.*..*', '#..*##.', '.#..#.#', '>.*.#..']], solution: 'while .for3 ..T .L .for3 ..T .R' },
];
export const SETS: Record<1 | 5 | 6, Level[]> = { 1: order, 5: loops, 6: until };
/** Bài không có bộ riêng dùng bộ gần nhất đã học (bài 4 chưa học lặp nên vẫn là bộ 1). */
export const levelsFor = (lesson: number) => SETS[lesson >= 6 ? 6 : lesson >= 5 ? 5 : 1];
