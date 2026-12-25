import type { LessonContent, PromptCheck } from '../shared/types.ts';

/* ---------- Mẫu regex chấm prompt (chạy với cờ iu) ----------
   \b không hiểu chữ có dấu nên dùng (?<!\p{L}) và (?!\p{L}). */
const R = String.raw;
const word = (s: string) => R`(?<!\p{L})(?:${s})(?!\p{L})`;

const NUM = R`(?:\d+|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)`;
const GOAL = word(R`giải\s+thích|giải\s+nghĩa|giảng|liệt\s+kê|so\s+sánh|phân\s+biệt|phân\s+tích|tóm\s+tắt|mô\s+tả|miêu\s+tả|tả|nêu|trình\s+bày|hướng\s+dẫn|giới\s+thiệu|gợi\s+ý|viết|soạn|tạo|đặt|dịch|đưa\s+ra|chỉ\s+ra|chỉ\s+cách|ra\s+đề|ra\s+${NUM}|kể\s+tên|kể\s+ra|kể\s+${NUM}|tìm|lập|đố|cho\s+(?:(?:em|mình|tớ|tôi)\s+)?(?:xin\s+)?(?:biết|ví\s+dụ|các\s+ví\s+dụ|${NUM})`);
const LENGTH = R`(?<!(?:lớp|hỏi)\s*)(?<![\p{L}\d])(?:${NUM}|mươi|trăm)\s*(?:câu|dòng|từ|chữ|ý|đoạn|ví\s+dụ|bước|gạch\s+đầu\s+dòng|điều|điểm|cách|loại|loài|lý\s+do|lí\s+do|bài|phần|mục|nguồn|cặp|giai\s+đoạn)(?!\p{L})`;
const READER = R`(?:${word(R`học\s+sinh|hs|học\s+trò|trẻ\s+em|trẻ\s+con|trẻ\s+nhỏ|em\s+nhỏ|em\s+bé|bạn\s+nhỏ|thiếu\s+nhi|tiểu\s+học|người\s+mới|người\s+chưa\s+biết`)}|(?<!\p{L})(?:lớp|khối)\s*(?:\d|một|hai|ba|bốn|năm|sáu|bảy|tám|chín)|\d\s*tuổi)`;

const ME = R`(?:em|mình|tớ|tôi)`;
const PHONE = R`(?<![\d.,])(?:0|\(0|\(?\+84\)?[\s.\-]?0?)[235789](?:[\s.\-()]{0,2}\d){8,9}(?!\d)`;
const EMAIL = R`[\p{L}\d._%+\-]{1,64}\s?@\s?[\p{L}\d\-]{1,64}\.[\p{L}\d]`;
const PLACE = R`(?:(?:nhà\s+)?số|số\s+nhà|ngõ|ngách|hẻm|đường|phố|phường|xã|quận|huyện|thôn|ấp|chung\s+cư|khu|toà|tòa|thành\s+phố|tp|tỉnh|\d)`;
const ADDRESS = [
  R`(?<!\p{L})địa\s*chỉ(?:\s+nhà)?(?:\s+của)?(?:\s+(?:${ME}|nhà))?\s*(?::|=|(?:là|ở)\s+${PLACE})`,
  R`(?<!\p{L})địa\s*chỉ(?:\s+nhà)?(?:\s+của)?\s+${ME}\s+(?:là(?!\s+gì)|ở(?!\s+đâu))`,
  R`(?<!\p{L})nhà\s+${ME}\s+(?:ở|tại)(?!\s+(?:gần|xa|cạnh|đâu|trên|trong|dưới|vùng|quê)(?!\p{L}))(?=\s+\p{L}|\s+\d)`,
  R`(?<!\p{L})${ME}\s+(?:đang\s+)?(?:sống|ở|sinh\s+sống|trú)\s+(?:(?:ở|tại|trên|trong)\s+)?${PLACE}`,
  R`(?<!\p{L})(?:số\s+nhà|nhà\s+số|ngõ|ngách|hẻm)(?:\s+${ME})?(?:\s+là)?\s*\d`,
  R`(?<!\p{L})số\s*\d+[\p{L}\d/]*,?\s+(?:đường|phố|ngõ|ngách|hẻm)(?!\p{L})`,
  R`\d\s+(?:đường|phố)\s[^.\n]{2,40},\s*(?:phường|quận|xã|huyện|thành\s+phố|tp)(?!\p{L})`,
].join('|');
const SURNAME = R`(?:nguyễn|trần|lê|phạm|hoàng|huỳnh|phan|vũ|võ|đặng|bùi|đỗ|hồ|ngô|dương|lý)`;
const NAME = [
  R`(?<!\p{L})${ME}\s+tên(?:\s+là)?(?!\s+(?:là|gì)(?!\p{L}))\s+\p{L}`,
  R`(?<!\p{L})tên(?:\s+thật)?(?:\s+của)?\s+${ME}\s*(?::|là(?!\s+gì))`,
  R`(?<!\p{L})họ\s+(?:và\s+)?tên(?:\s+thật)?(?:\s+của)?(?:\s+${ME})?\s*(?::|là(?!\s+gì))\s*\p{L}`,
  R`(?<!\p{L})${ME}\s+là\s+${SURNAME}\s+\p{L}`,
  R`(?<!\p{L})${ME}\s+(?:đang\s+)?(?:là\s+học\s+sinh|học)\s+(?:lớp\s*\d+\s*\p{L}?\d*,?\s+)?(?:ở\s+|tại\s+)?trường\s+(?:tiểu\s+học|thcs|th|trung\s+học|cấp\s+\d)\s+\p{L}`,
  R`(?<!\p{L})trường(?:\s+của)?\s+${ME}\s+(?:là|tên)(?!\s+gì)(?!\p{L})`,
].join('|');
const PASSWORD = [
  R`(?<!\p{L})(?:mật\s*khẩu|password|pass)(?:\s+\p{L}+){0,4}\s+${ME}\s*(?::|=|là(?!\s*(?:gì|như|một|bí|sao)(?!\p{L})))\s*\S`,
  R`(?<!\p{L})(?:mật\s*khẩu|password|pass|mk)(?:\s+\p{L}+){0,4}\s*(?::|=|\s)\s*(?=[^\s\d]*\d)[^\s,.;]{4,}`,
].join('|');

const safe: PromptCheck[] = [
  { name: 'Không có số điện thoại, email', pattern: `${PHONE}|${EMAIL}`, must: false, hint: 'Xóa số điện thoại hoặc email khỏi bài. AI không cần chúng để trả lời em.' },
  { name: 'Không có địa chỉ nhà', pattern: ADDRESS, must: false, hint: 'Xóa phần nói nhà em ở đâu nhé.' },
  { name: 'Không có họ tên, tên trường, mật khẩu', pattern: `${NAME}|${PASSWORD}`, must: false, hint: 'Xóa tên em, tên trường và mật khẩu. Chỉ cần ghi chung là "học sinh lớp 5".' },
];

// Ba prompt đánh số 1. 2. 3. ở đầu dòng; mỗi prompt phải chứa mẫu p.
// (?=(...))\k<x> giữ phần đã khớp để regex không phải dò lại nhiều lần.
const mark = (n: number) => R`(?:^|\n)[ \t*#\-]*(?:prompt[ \t]*)?${n}[ \t*]*[.):/\-]`;
const step = (k: string, p: string) => R`(?=(?<${k}>[\s\S]*?(?:${p})))\k<${k}>`;
const eachPrompt = (p: string) => '^' + [1, 2, 3].map((n) => step(`m${n}`, mark(n)) + step(`p${n}`, p)).join('');

const lesson: LessonContent = {
  id: 9,
  title: 'API và prompt an toàn',
  tagline: 'Hỏi AI thế nào để được câu trả lời đúng ý mà vẫn giữ kín bí mật của em?',
  objectives: [
    'Nêu được API giống người phục vụ trong nhà hàng',
    'Nhận biết Gemini là AI trả lời câu hỏi',
    'Viết prompt có đủ mục tiêu, chủ đề và độ dài',
    'Giữ thông tin cá nhân ở ngoài prompt',
    'Cải tiến prompt để câu trả lời ngắn và dễ hiểu',
  ],
  cards: [
    { front: 'API làm việc gì?', back: 'Mang yêu cầu của chương trình đi và mang phản hồi về, giống người phục vụ nhà hàng.' },
    { front: 'Gemini là gì?', back: 'Trí tuệ nhân tạo (AI) của Google: đọc câu hỏi và viết câu trả lời.' },
    { front: 'Prompt là gì?', back: 'Câu hỏi hoặc yêu cầu em gửi cho AI.', code: 'prompt = "Giải thích cầu vồng"' },
    { front: 'Ba phần của một prompt rõ ràng?', back: 'Mục tiêu + Chủ đề + Độ dài.', code: 'Giải thích + sấm sét + trong 3 câu' },
    { front: 'Kể vài động từ dùng làm mục tiêu.', back: 'Giải thích, liệt kê, so sánh.' },
    { front: 'Câu trả lời có nhiều từ khó, em thêm gì?', back: 'Nói rõ người đọc và xin từ dễ hiểu.', code: 'cho học sinh lớp 5, dùng từ dễ hiểu' },
    { front: 'Những gì không được đưa vào prompt?', back: 'Họ tên thật, địa chỉ, số điện thoại, ảnh cá nhân, mật khẩu.' },
    { front: 'AI trả lời xong, em làm gì tiếp?', back: 'Kiểm chứng: đối chiếu sách giáo khoa hoặc hỏi thầy cô, vì AI có thể nhầm.' },
    { front: 'Nhận xét câu trả lời theo ba ý nào?', back: 'Đúng (khớp sách), Rõ (dễ hiểu), Đủ (trả lời hết câu hỏi).' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'Ở quán trà sữa, API giống với ai hoặc vật gì nhất?',
      options: ['Người pha trà sữa trong quầy', 'Người mang lời gọi món vào quầy và mang ly ra', 'Ly trà sữa khách nhận được', 'Tờ phiếu ghi món khách chọn'],
      answer: 1,
      explain: 'API mang yêu cầu đi và mang phản hồi về. Người pha giống Gemini, phiếu ghi món giống prompt, ly trà giống câu trả lời.',
    },
    {
      id: 'q02', part: 1, kind: 'bool',
      prompt: 'Gemini là trí tuệ nhân tạo của Google, em có thể hỏi bằng tiếng Việt.',
      answer: true,
      explain: 'Đúng. Gemini đọc được câu hỏi tiếng Việt và viết câu trả lời bằng tiếng Việt.',
    },
    {
      id: 'q03', part: 1, kind: 'match',
      prompt: 'Nối mỗi từ khóa với ý nghĩa của nó.',
      pairs: [
        ['Prompt', 'Yêu cầu em gửi cho AI'],
        ['API', 'Người đưa tin giữa chương trình và máy chủ'],
        ['Gemini', 'AI của Google đọc và trả lời'],
        ['Phản hồi', 'Câu trả lời được mang về'],
      ],
      explain: 'Em viết prompt, API mang đi, Gemini xử lý, rồi API mang phản hồi về cho em.',
    },
    {
      id: 'q04', part: 1, kind: 'choice',
      prompt: 'Trong prompt dưới đây, cụm "các loài chim biết bơi" là phần nào?',
      code: 'Liệt kê các loài chim biết bơi trong 4 câu, cho học sinh lớp 5.',
      options: ['Mục tiêu', 'Độ dài', 'Người đọc', 'Chủ đề'],
      answer: 3,
      explain: 'Chủ đề là điều em muốn hỏi. "Liệt kê" là mục tiêu, "trong 4 câu" là độ dài, "học sinh lớp 5" là người đọc.',
    },
    {
      id: 'q05', part: 1, kind: 'choice',
      prompt: 'Em nhờ Gemini gợi ý trò chơi cho buổi sinh hoạt lớp. Điều nào KHÔNG được ghi vào prompt?',
      options: ['Số trò chơi em muốn nhận', 'Người chơi là học sinh lớp 6', 'Số điện thoại của bạn lớp trưởng', 'Thời gian chơi là 15 phút'],
      answer: 2,
      explain: 'Số điện thoại là thông tin cá nhân, kể cả khi đó là số của người khác. Các ý còn lại chỉ giúp prompt rõ hơn.',
    },
    {
      id: 'q06', part: 1, kind: 'bool',
      prompt: 'Gemini trả lời rất trôi chảy, nên em chép luôn vào vở mà không cần kiểm tra lại.',
      answer: false,
      explain: 'AI có thể nhầm dù câu văn nghe rất hay. Em nên đối chiếu sách giáo khoa hoặc hỏi thầy cô.',
    },
    {
      id: 'q07', part: 1, kind: 'blank',
      prompt: 'Điền phần còn thiếu trong công thức viết prompt rõ ràng (2 từ).',
      code: 'Prompt rõ ràng = Mục tiêu + ___ + Độ dài',
      answers: [['Chủ đề', 'chủ đề', 'Chủ Đề', 'CHỦ ĐỀ', 'chu de', 'Chu de']],
      explain: 'Công thức là Mục tiêu + Chủ đề + Độ dài. Thiếu chủ đề thì AI không biết em hỏi về điều gì.',
    },
    {
      id: 'q08', part: 2, kind: 'output',
      prompt: 'Chương trình ghép ba phần thành một prompt. Gõ đúng những gì máy in ra.',
      code: 'muc_tieu = "Giải thích"\nchu_de = "sao băng"\ndo_dai = "trong 2 câu"\nprint(muc_tieu + " " + chu_de + " " + do_dai)',
      answer: 'Giải thích sao băng trong 2 câu',
      explain: 'Dấu + nối các đoạn chữ liền nhau. Hai chuỗi " " tạo dấu cách để các phần không dính vào nhau.',
    },
    {
      id: 'q09', part: 2, kind: 'order',
      prompt: 'Sắp xếp hành trình của một câu hỏi, từ lúc em viết tới lúc em đọc được câu trả lời.',
      lines: ['Em viết prompt trong chương trình', 'API mang prompt tới máy chủ Gemini', 'Gemini đọc prompt và viết câu trả lời', 'API mang câu trả lời về chương trình', 'Chương trình in câu trả lời ra màn hình'],
      explain: 'API làm việc hai lần: mang prompt đi trước khi Gemini xử lý, và mang câu trả lời về sau đó.',
    },
    {
      id: 'q10', part: 2, kind: 'choice',
      prompt: 'An muốn đọc nhanh để hiểu vì sao sa mạc ít mưa. Prompt nào hợp nhất?',
      options: [
        'Giải thích vì sao sa mạc ít mưa trong 3 câu, cho học sinh lớp 5.',
        'Hãy kể thật nhiều và thật chi tiết mọi điều bạn biết về sa mạc trên thế giới.',
        'Giải thích trong 3 câu, dùng từ dễ hiểu cho học sinh lớp 5.',
        'Sa mạc ít mưa, học sinh lớp 5.',
      ],
      answer: 0,
      explain: 'Prompt này có đủ mục tiêu, chủ đề, độ dài và cả người đọc. Các prompt khác thiếu độ dài, thiếu chủ đề hoặc thiếu mục tiêu.',
    },
    {
      id: 'q11', part: 2, kind: 'output',
      prompt: 'Chương trình tạo prompt cho từng chủ đề. Gõ đúng 3 dòng máy in ra.',
      code: 'cac_chu_de = ["mưa", "gió", "mây"]\nfor chu_de in cac_chu_de:\n    print("Giải thích " + chu_de)',
      answer: 'Giải thích mưa\nGiải thích gió\nGiải thích mây',
      explain: 'Vòng lặp lấy lần lượt từng chủ đề trong danh sách và ghép sau chữ "Giải thích ".',
    },
    {
      id: 'q12', part: 2, kind: 'blank',
      prompt: 'Điền tên hàm đổi số thành chữ để ghép được prompt.',
      code: 'so_cau = 3\nprompt = "Tóm tắt truyện Thánh Gióng trong " + ___(so_cau) + " câu"\nprint(prompt)',
      answers: [['str']],
      explain: 'so_cau là số nên không nối thẳng với chữ được. str(so_cau) đổi số 3 thành chữ "3".',
    },
    {
      id: 'q13', part: 2, kind: 'choice',
      prompt: 'Một bạn viết prompt dưới đây. Sửa thế nào là tốt nhất?',
      code: 'Mình là Trần Bảo, nhà ở số 7 ngõ Hoa Sữa.\nLiệt kê 3 ví dụ về danh từ cho học sinh lớp 5.',
      options: [
        'Thêm câu "Hãy giữ bí mật giúp mình" vào cuối',
        'Chỉ xóa số nhà, giữ lại họ tên để Gemini biết ai đang hỏi',
        'Xóa cả dòng đầu, giữ nguyên dòng sau',
        'Chuyển dòng đầu xuống cuối prompt',
      ],
      answer: 2,
      explain: 'Họ tên và địa chỉ đều là thông tin cá nhân, AI không cần chúng để cho ví dụ. Đã gửi đi rồi thì lời dặn giữ bí mật không bảo vệ được em.',
    },
    {
      id: 'q14', part: 2, kind: 'match',
      prompt: 'Nối mỗi vấn đề với cách xử lý phù hợp nhất.',
      pairs: [
        ['Câu trả lời dài cả trang', 'Thêm "trong 3 câu"'],
        ['Câu trả lời nhiều từ khó', 'Thêm "cho học sinh lớp 5"'],
        ['Prompt có số nhà của em', 'Xóa thông tin đó đi'],
        ['Chưa chắc câu trả lời đúng', 'Đối chiếu sách giáo khoa'],
      ],
      explain: 'Độ dài giúp câu trả lời gọn, người đọc giúp AI chọn từ dễ. Thông tin riêng thì xóa, còn câu trả lời thì luôn kiểm chứng.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'prompt',
      title: 'Cứu prompt về con bướm',
      story: 'Bạn Bống muốn hỏi Gemini về vòng đời của bướm để làm báo tường. Prompt của bạn vừa mơ hồ vừa lộ thông tin riêng. Em viết lại giúp bạn nhé!',
      steps: [
        'Xóa hết thông tin cá nhân: họ tên, số điện thoại, địa chỉ.',
        'Nêu mục tiêu bằng một động từ rõ, ví dụ: Giải thích, Liệt kê, Tóm tắt, Mô tả.',
        'Ghi chủ đề: vòng đời của bướm (bướm lớn lên thế nào).',
        'Ghi độ dài bằng một con số, ví dụ: trong 3 câu, tối đa 5 dòng.',
        'Ghi người đọc, ví dụ: cho học sinh lớp 5.',
      ],
      hints: [
        'Ghép theo công thức: Mục tiêu + Chủ đề + Độ dài, rồi thêm người đọc.',
        'Em chưa biết bắt đầu? Thử mở đầu bằng "Giải thích..." rồi viết tiếp điều Bống muốn biết.',
        'Đọc lại lần cuối: người lạ đọc prompt này có biết Bống là ai không?',
      ],
      starter: 'Em tên là Nguyễn Bống, số điện thoại 0900 000 000, nhà em ở số 5 ngõ Hoa Mai.\nKể về con bướm.',
      checks: [
        { name: 'Có mục tiêu rõ ràng', pattern: GOAL, must: true, hint: 'Thêm động từ nói em muốn AI làm gì: Giải thích, Liệt kê, Tóm tắt, Mô tả...' },
        { name: 'Đúng chủ đề vòng đời của bướm', pattern: R`^(?=[\s\S]*(?<!\p{L})bướm(?!\p{L}))(?=[\s\S]*(?<!\p{L})(?:vòng\s+đời|cuộc\s+đời|lớn\s+lên|phát\s+triển|sinh\s+trưởng|biến\s+(?:đổi|thái|thành)|hoá\s+thành|hóa\s+thành|trở\s+thành|trứng|nhộng|sâu|giai\s+đoạn|quá\s+trình)(?!\p{L}))`, must: true, hint: 'Ghi rõ "vòng đời của bướm" để AI không kể lan man.' },
        { name: 'Có độ dài bằng con số', pattern: LENGTH, must: true, hint: 'Thêm độ dài, ví dụ: trong 3 câu.' },
        { name: 'Nói rõ người đọc', pattern: READER, must: true, hint: 'Thêm người đọc, ví dụ: cho học sinh lớp 5.' },
        ...safe,
      ],
      solution: 'Giải thích vòng đời của bướm cho học sinh lớp 5, trong 4 câu ngắn, dùng từ dễ hiểu.',
    },
    {
      id: 2, kind: 'prompt',
      title: 'Bộ ba prompt học tập',
      story: 'Góc học tập của lớp cần một bộ prompt để các bạn dùng chung. Em chọn những chủ đề mình thích và viết ba prompt thật rõ, thật an toàn.',
      steps: [
        'Viết đủ 3 prompt. Mỗi prompt bắt đầu ở dòng mới, đánh số 1. 2. 3.',
        'Prompt 1 về Toán, prompt 2 về Khoa học, prompt 3 về tiếng Anh (ghi rõ chữ "tiếng Anh"). Chủ đề cụ thể do em chọn.',
        'Mỗi prompt có một động từ mục tiêu, ví dụ: Giải thích, Liệt kê, So sánh, Viết.',
        'Mỗi prompt có độ dài bằng con số, ví dụ: trong 3 câu, 5 ví dụ.',
        'Mỗi prompt ghi người đọc, ví dụ: cho học sinh lớp 5.',
        'Có ít nhất một prompt yêu cầu trả lời ngắn gọn hoặc dùng từ dễ hiểu.',
        'Không có họ tên, tên trường, địa chỉ, số điện thoại, email, mật khẩu.',
      ],
      hints: [
        'Viết xong prompt 1, em dùng lại đúng công thức đó cho prompt 2 và 3, chỉ đổi mục tiêu và chủ đề.',
        'Với tiếng Anh, em có thể xin câu ví dụ cho một từ mới, kèm nghĩa tiếng Việt.',
        'Dùng bút dò từng prompt: mục tiêu đâu, chủ đề đâu, mấy câu, cho ai đọc?',
      ],
      starter: '1. Phân số là gì?\n2. Nhà em ở số 12 đường Hoa Sen, có nhiều cây. Nói về cây xanh.\n3. ',
      checks: [
        { name: 'Đủ 3 prompt đánh số 1. 2. 3.', pattern: eachPrompt(R`\p{L}[^\n]{9}`), must: true, hint: 'Viết mỗi prompt ở một dòng mới, đầu dòng ghi 1. rồi 2. rồi 3.' },
        { name: 'Prompt nào cũng có mục tiêu', pattern: eachPrompt(GOAL), must: true, hint: 'Tìm prompt chưa có động từ như Giải thích, Liệt kê, So sánh, Viết rồi thêm vào.' },
        { name: 'Prompt nào cũng có độ dài', pattern: eachPrompt(LENGTH), must: true, hint: 'Mỗi prompt cần một con số, ví dụ: trong 3 câu, 5 ví dụ.' },
        { name: 'Prompt nào cũng có người đọc', pattern: eachPrompt(READER), must: true, hint: 'Thêm "cho học sinh lớp 5" (hoặc người đọc khác) vào từng prompt.' },
        { name: 'Prompt 3 về tiếng Anh', pattern: '^' + step('m', mark(3)) + R`[\s\S]*(?<!\p{L})(?:tiếng\s+anh|english)(?!\p{L})`, must: true, hint: 'Ghi rõ chữ "tiếng Anh" trong prompt 3.' },
        { name: 'Có yêu cầu ngắn gọn, dễ hiểu', pattern: word(R`dễ\s+(?:hiểu|nhớ|đọc)|đơn\s+giản|ngắn|ngắn\s+gọn|từ\s+(?:ngữ\s+)?dễ|gần\s+gũi|(?:không|tránh)\s+(?:dùng\s+)?từ\s+(?:ngữ\s+)?khó`), must: true, hint: 'Thêm "dùng từ dễ hiểu" hoặc "câu ngắn" vào một prompt.' },
        ...safe,
      ],
      solution: '1. Giải thích số thập phân là gì cho học sinh lớp 5, trong 3 câu ngắn, dùng từ dễ hiểu.\n2. So sánh sao chổi và sao băng cho học sinh lớp 5, tối đa 4 câu.\n3. Viết 3 câu tiếng Anh có từ "rocket" cho học sinh lớp 5, kèm nghĩa tiếng Việt.',
    },
  ],
  games: ['gates', 'memory', 'meteor', 'boss'],
  gameData: {
    shots: [
      { q: 'Trong nhà hàng AI, ai giống người phục vụ?', correct: 'API', wrong: ['Gemini', 'Prompt', 'Phản hồi'] },
      { q: 'Trong nhà hàng AI, đầu bếp là ai?', correct: 'Gemini', wrong: ['API', 'Prompt', 'Màn hình'] },
      { q: 'Lời gọi món giống với gì?', correct: 'Prompt', wrong: ['API', 'Phản hồi', 'Máy chủ'] },
      { q: 'Món ăn mang ra bàn giống với gì?', correct: 'Phản hồi', wrong: ['Prompt', 'API', 'Mật khẩu'] },
      { q: 'Gemini là AI của hãng nào?', correct: 'Google', wrong: ['Apple', 'Samsung', 'Microsoft'] },
      { q: '"So sánh voi và hà mã trong 3 câu": mục tiêu là gì?', correct: 'So sánh', wrong: ['voi và hà mã', 'trong 3 câu', '3'] },
      { q: '"Nêu 4 ích lợi của việc bơi lội": chủ đề là gì?', correct: 'ích lợi của bơi lội', wrong: ['Nêu', '4', 'học sinh lớp 5'] },
      { q: 'Cụm nào cho biết độ dài?', correct: 'tối đa 5 dòng', wrong: ['cho học sinh lớp 5', 'về núi lửa', 'Giải thích'] },
      { q: 'Cụm nào cho biết người đọc?', correct: 'cho học sinh lớp 6', wrong: ['trong 6 câu', 'Liệt kê', 'về đại dương'] },
      { q: '"Kể về khủng long." Prompt này ra sao?', correct: 'Mơ hồ', wrong: ['Đủ 3 phần', 'Lộ mật khẩu', 'Có độ dài rõ'] },
      { q: '"Giải thích trong 2 câu." Còn thiếu gì?', correct: 'Chủ đề', wrong: ['Mục tiêu', 'Độ dài', 'Mật khẩu'] },
      { q: '"Giải thích vì sao biển mặn." Nên thêm gì?', correct: 'trong 3 câu', wrong: ['số điện thoại', 'địa chỉ nhà', 'họ tên thật'] },
      { q: 'Thông tin nào phải giữ kín?', correct: 'Mật khẩu', wrong: ['Chủ đề bài học', 'Số câu cần viết', 'Tên môn học'] },
      { q: 'Thứ nào đưa vào prompt vẫn an toàn?', correct: 'Tên một loài hoa', wrong: ['Số nhà của em', 'Ảnh của em', 'Số điện thoại của mẹ'] },
      { q: 'Muốn biết AI nói đúng không, em làm gì?', correct: 'Đối chiếu sách', wrong: ['Tin ngay', 'Gửi thêm ảnh của em', 'Xem câu dài hay ngắn'] },
      { q: 'print("Nêu " + "2 ví dụ") in ra gì?', correct: 'Nêu 2 ví dụ', wrong: ['Nêu2 ví dụ', 'Nêu + 2 ví dụ', '"Nêu 2 ví dụ"'] },
    ],
    gates: [
      { statement: 'API vừa mang yêu cầu đi, vừa mang phản hồi về.', truth: true, why: 'Giống người phục vụ: đưa lời gọi món vào bếp rồi bưng món ra.' },
      { statement: 'API là nơi nghĩ ra câu trả lời.', truth: false, why: 'Gemini viết câu trả lời, API chỉ mang đi và mang về.' },
      { statement: 'Prompt là câu hỏi hoặc yêu cầu gửi cho AI.', truth: true, why: 'Em viết gì trong prompt thì AI dựa vào đó để trả lời.' },
      { statement: 'Prompt càng ngắn thì câu trả lời luôn càng đúng ý.', truth: false, why: 'Prompt quá ngắn dễ mơ hồ. Cần đủ mục tiêu, chủ đề, độ dài.' },
      { statement: '"Trong 3 câu" là phần độ dài của prompt.', truth: true, why: 'Nó cho AI biết cần trả lời dài bao nhiêu.' },
      { statement: '"Liệt kê" là phần chủ đề của prompt.', truth: false, why: '"Liệt kê" là việc em nhờ AI làm, tức là mục tiêu.' },
      { statement: 'Ghi "cho học sinh lớp 5" giúp AI chọn từ dễ hơn.', truth: true, why: 'AI biết người đọc là ai nên viết hợp với người đó.' },
      { statement: 'Chỉ gửi mật khẩu cho AI một lần thì vẫn an toàn.', truth: false, why: 'Mật khẩu không được đưa vào prompt, dù chỉ một lần.' },
      { statement: 'AI có thể trả lời sai.', truth: true, why: 'Vì vậy em luôn kiểm chứng bằng sách hoặc hỏi thầy cô.' },
      { statement: 'Khung chat của lớp học là chỗ an toàn để gửi địa chỉ nhà.', truth: false, why: 'Học trực tuyến cũng không gửi thông tin cá nhân vào khung chat.' },
      { statement: '"Cho 3 ví dụ về số lẻ" là prompt an toàn.', truth: true, why: 'Prompt chỉ hỏi kiến thức, không có thông tin riêng.' },
      { statement: 'Cần ghi họ tên thật thì Gemini mới trả lời.', truth: false, why: 'Gemini chỉ cần yêu cầu rõ ràng, không cần biết em là ai.' },
      { statement: 'Ảnh cá nhân cũng là thông tin cần giữ kín.', truth: true, why: 'Ảnh cho người khác biết em là ai, nên không gửi cho AI.' },
      { statement: '"Nói về cá mập" đã đủ mục tiêu, chủ đề và độ dài.', truth: false, why: 'Prompt này mới có chủ đề, chưa rõ mục tiêu và độ dài.' },
      { statement: 'Câu trả lời "Đủ" là câu trả lời hết điều em hỏi.', truth: true, why: 'Ta nhận xét theo ba ý: Đúng, Rõ và Đủ.' },
      { statement: 'Số điện thoại của bạn thân thì được ghi vào prompt.', truth: false, why: 'Thông tin riêng của người khác cũng phải được giữ kín.' },
    ],
    pairs: [
      { a: 'API', b: 'Người phục vụ' },
      { a: 'Gemini', b: 'Đầu bếp AI' },
      { a: 'Prompt', b: 'Lời gọi món' },
      { a: 'Phản hồi', b: 'Món ăn mang ra' },
      { a: 'Mục tiêu', b: 'Giải thích' },
      { a: 'Chủ đề', b: 'hệ Mặt Trời' },
      { a: 'Độ dài', b: 'trong 3 câu' },
      { a: 'Người đọc', b: 'cho học sinh lớp 5' },
      { a: 'Thông tin phải giữ kín', b: 'Mật khẩu' },
      { a: 'Kiểm chứng', b: 'Đối chiếu sách' },
      { a: 'Prompt mơ hồ', b: '"Kể về biển."' },
    ],
    puzzles: [
      {
        title: 'Prompt về cá voi',
        goal: 'Cất chủ đề vào biến, ghép thành prompt rồi in ra: Giải thích cá voi',
        lines: ['chu_de = "cá voi"', 'prompt = "Giải thích " + chu_de', 'print(prompt)'],
        distractors: ['print("prompt")'],
      },
      {
        title: 'Một bữa ở nhà hàng AI',
        goal: 'Xếp đúng thứ tự từ lúc khách gọi món tới lúc khách ăn.',
        lines: ['Khách nói món muốn ăn', 'Người phục vụ đưa lời gọi món vào bếp', 'Đầu bếp nấu món', 'Người phục vụ bưng món ra bàn', 'Khách thưởng thức món ăn'],
        distractors: ['Khách tự chạy vào bếp nấu'],
      },
      {
        title: 'Nối dài từng chút',
        goal: 'In ra đúng một dòng: Giải thích nhật thực, trong 2 câu',
        lines: ['prompt = "Giải thích "', 'prompt = prompt + "nhật thực"', 'prompt = prompt + ", trong 2 câu"', 'print(prompt)'],
        distractors: ['prompt = "trong 2 câu"'],
      },
      {
        title: 'Xưởng sản xuất prompt',
        goal: 'Lần lượt in hai dòng: Giải thích sấm, rồi Giải thích tuyết',
        lines: ['cac_chu_de = ["sấm", "tuyết"]', 'for chu_de in cac_chu_de:', '    prompt = "Giải thích " + chu_de', '    print(prompt)'],
        distractors: ['    print("chu_de")'],
      },
      {
        title: 'Quy trình hỏi AI an toàn',
        goal: 'Xếp các bước từ lúc nghĩ câu hỏi tới lúc dùng câu trả lời.',
        lines: ['Chọn mục tiêu, chủ đề và độ dài', 'Ghép các phần thành một prompt', 'Soát prompt, xóa thông tin riêng', 'Gửi prompt cho Gemini', 'Đối chiếu câu trả lời với sách'],
        distractors: ['Gửi kèm ảnh và địa chỉ của em'],
      },
      {
        title: 'Trạm kiểm soát an toàn',
        goal: 'Hỏi em đã xóa số điện thoại chưa. Còn chưa gõ "roi" thì in lời nhắc trước, rồi mới hỏi lại. Xong thì in: Prompt an toàn!',
        lines: ['tra_loi = input("Đã xóa số điện thoại chưa? ")', 'while tra_loi != "roi":', '    print("Xóa đi đã nhé!")', '    tra_loi = input("Giờ xóa chưa? ")', 'print("Prompt an toàn!")'],
        distractors: [],
      },
    ],
    bugs: [
      {
        title: 'Số không chịu nối với chữ',
        code: ['chu_de = "hóa thạch"', 'prompt = "Nêu " + 3 + " ý về " + chu_de', 'print(prompt)'],
        bugLine: 1, error: 'TypeError: can only concatenate str (not "int") to str',
        fixes: ['prompt = "Nêu " + int("3") + " ý về " + chu_de', 'prompt = "Nêu " + "3" + " ý về " + chu_de', 'prompt = "Nêu " + 3 + " ý về " + "chu_de"'],
        answer: 1, why: 'Dấu + chỉ nối chữ với chữ. Đặt 3 trong ngoặc kép thì nó thành chữ "3".',
      },
      {
        title: 'Biến bị gọi sai tên',
        code: ['chu_de = "thác nước"', 'prompt = "Giải thích " + chude', 'print(prompt)'],
        bugLine: 1, error: "NameError: name 'chude' is not defined",
        fixes: ['prompt = "Giải thích " + chu_de', 'prompt = "Giải thích " + "chude"', 'prompt = "Giải thích " + Chu_de'],
        answer: 0, why: 'Tên biến phải viết giống hệt lúc tạo: chu_de, có dấu gạch dưới và chữ thường.',
      },
      {
        title: 'Prompt để lộ nhà',
        code: ['Giải thích vì sao lá cây đổi màu,', 'cho học sinh lớp 5, trong 3 câu.', 'Nhà em ở số 8 ngõ Hoa Mai.'],
        bugLine: 2, error: 'Prompt không an toàn: để lộ địa chỉ nhà',
        fixes: ['Nhà em ở ngõ Hoa Mai.', 'Số nhà em là 8, đừng kể ai nhé.', 'Dùng từ dễ hiểu.'],
        answer: 2, why: 'Địa chỉ là thông tin cá nhân, chỉ bớt một phần vẫn còn lộ. Thay bằng yêu cầu giúp câu trả lời tốt hơn.',
      },
      {
        title: 'Hỏi gì về cá heo?',
        code: ['Kể về cá heo.', 'Viết cho học sinh lớp 5.', 'Trả lời trong 3 câu.'],
        bugLine: 0, error: 'Kết quả sai ý: em cần biết vì sao cá heo ngoi lên mặt nước, Gemini lại kể chuyện cá heo làm xiếc',
        fixes: ['Kể thật nhiều về cá heo.', 'Giải thích vì sao cá heo hay ngoi lên mặt nước.', 'Kể về cá heo đi mà!'],
        answer: 1, why: 'Dòng mới có mục tiêu "giải thích" và chủ đề cụ thể, nên AI biết chính xác em cần gì.',
      },
      {
        title: 'In nhầm cái tên',
        code: ['prompt = "Cho 3 ví dụ về tính từ"', '# In nội dung của prompt', 'print("prompt")'],
        bugLine: 2, error: 'Kết quả sai: máy in ra chữ prompt thay vì nội dung prompt',
        fixes: ['print(Prompt)', 'print("prompt" + prompt)', 'print(prompt)'],
        answer: 2, why: 'Có ngoặc kép thì máy in đúng chữ đó. Bỏ ngoặc kép thì máy lấy nội dung trong biến.',
      },
      {
        title: 'Chữ dính vào nhau',
        code: ['# Cần in: Liệt kê 3 loài cá', 'print("Liệt kê " + "3" + "loài cá")', 'print("Xong!")'],
        bugLine: 1, error: 'Kết quả sai: dòng đầu in ra Liệt kê 3loài cá',
        fixes: ['print("Liệt kê " + "3 " + "loài cá")', 'print("Liệt kê " + "3"  +  "loài cá")', 'print("Liệt kê" + "3" + "loài cá")'],
        answer: 0, why: 'Dấu + không tự thêm dấu cách. Em phải đặt dấu cách bên trong ngoặc kép.',
      },
      {
        title: 'Câu trả lời dài hai trang',
        code: ['Giải thích vì sao mèo thích leo trèo.', 'Viết cho học sinh lớp 5.', 'Trả lời dài bao nhiêu cũng được.'],
        bugLine: 2, error: 'Kết quả chưa ổn: Gemini trả lời hai trang, em chỉ cần đọc nhanh',
        fixes: ['Trả lời trong 3 câu ngắn.', 'Trả lời đầy đủ, chi tiết nhất.', 'Trả lời đừng dài quá hay ngắn quá.'],
        answer: 0, why: 'Độ dài cần một con số cụ thể. "Đừng dài quá" vẫn mơ hồ vì AI không biết bao nhiêu là dài.',
      },
    ],
    snippets: [
      'prompt = "Giai thich cau vong"',
      'chu_de = "nui lua"',
      'do_dai = "trong 3 cau"',
      'muc_tieu = "Liet ke"',
      'print(muc_tieu + " " + chu_de)',
      'prompt = muc_tieu + " " + chu_de',
      'prompt = prompt + ", " + do_dai',
      'chu_de = input("Chu de: ")',
      'print("Prompt cua em:", prompt)',
      'nguoi_doc = "hoc sinh lop 5"',
      'print("Do dai prompt:", len(prompt))',
      'cac_chu_de = ["phan so", "quang hop"]',
      'cac_chu_de.append("sao bang")',
      'for chu_de in cac_chu_de:',
    ],
  },
};

export default lesson;
