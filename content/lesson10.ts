import type { LessonContent } from '../shared/types.ts';

const lesson: LessonContent = {
  id: 10,
  title: 'Gửi yêu cầu Gemini bằng mã khung',
  tagline: 'Chỉ khoảng 6 dòng code là em hỏi được AI. Dòng nào làm việc gì nhỉ?',
  objectives: [
    'Nêu được 4 phần của mã khung: thư viện, khóa API, câu hỏi, in phản hồi',
    'Phân biệt chỗ được sửa và chỗ phải giữ nguyên',
    'Gửi câu hỏi và hiển thị phản hồi bằng output_text',
    'Dùng input() để người dùng tự nhập câu hỏi',
    'Dùng try / except để báo lỗi thân thiện',
    'Biết giữ an toàn cho khóa API',
  ],
  cards: [
    { front: 'Mã khung Gemini gồm 4 phần nào?', back: 'Nạp thư viện, kết nối bằng khóa API, câu hỏi, in phản hồi.' },
    { front: 'Dòng nào nạp thư viện Gemini?', back: 'Dòng đầu tiên của mã khung, giữ nguyên không sửa.', code: 'from google import genai' },
    { front: 'genai.Client() làm gì?', back: 'Kết nối tới Gemini bằng khóa thầy/cô đã cài sẵn trên máy. Không sửa dòng này.', code: 'client = genai.Client()' },
    { front: 'Em được sửa chỗ nào trong mã khung?', back: 'Nội dung câu hỏi trong prompt. Dòng import, Client() và tên mô hình giữ nguyên.', code: 'prompt = "Vì sao mèo thích ngủ?"' },
    { front: 'Gửi câu hỏi tới Gemini bằng lệnh nào?', back: 'client.interactions.create(), cho biết mô hình (model) và câu hỏi (input).', code: 'phan_hoi = client.interactions.create(\n    model="gemini-3.8-flash", input=prompt)' },
    { front: 'Câu trả lời dạng chữ nằm ở đâu?', back: 'Trong phan_hoi.output_text. Dùng print để hiện ra màn hình.', code: 'print(phan_hoi.output_text)' },
    { front: 'Vì sao không dán khóa API vào code hay khung chat?', back: 'Khóa API giống chìa khóa nhà: ai có khóa cũng dùng được dịch vụ dưới tên người chủ.' },
    { front: 'Lỡ thấy khóa API bị lộ thì làm gì?', back: 'Báo thầy/cô ngay để đổi khóa mới. Không chụp lại, không gửi cho ai.' },
    { front: 'try / except giúp gì khi gọi Gemini?', back: 'Gặp sự cố, chương trình chuyển sang except để báo lời dễ hiểu thay vì dừng đột ngột.', code: 'try:\n    print(phan_hoi.output_text)\nexcept Exception:\n    print("Em thử lại nhé!")' },
    { front: 'Gặp lỗi 429 nghĩa là gì?', back: 'Gửi quá nhiều yêu cầu trong thời gian ngắn. Chờ khoảng 1 phút rồi thử lại.' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'Dòng nào nạp đúng thư viện Gemini ở đầu mã khung?',
      options: ['import gemini', 'from google import genai', 'from genai import google', 'client = genai.Client()'],
      answer: 1,
      explain: 'Đọc là "từ google, lấy genai". Còn genai.Client() là bước kết nối, chỉ chạy được sau khi đã nạp thư viện.',
    },
    {
      id: 'q02', part: 1, kind: 'match',
      prompt: 'Nối mỗi dòng trong mã khung với việc nó làm.',
      pairs: [
        ['client = genai.Client()', 'Kết nối tới Gemini'],
        ['prompt = "Cá ngủ thế nào?"', 'Cất câu hỏi vào biến'],
        ['client.interactions.create(...)', 'Gửi câu hỏi tới mô hình'],
        ['print(phan_hoi.output_text)', 'Hiện câu trả lời ra màn hình'],
      ],
      explain: 'Mã khung đi theo thứ tự: kết nối, chuẩn bị câu hỏi, gửi đi, rồi in câu trả lời.',
    },
    {
      id: 'q03', part: 1, kind: 'bool',
      prompt: 'Khi muốn hỏi câu khác, em cần sửa cả tên mô hình "gemini-3.8-flash" trong mã khung.',
      answer: false,
      explain: 'Chỉ cần sửa nội dung câu hỏi trong prompt. Tên mô hình là phần giữ nguyên, gõ sai tên thì chương trình sẽ báo lỗi.',
    },
    {
      id: 'q04', part: 1, kind: 'choice',
      prompt: 'Trong giờ học trực tuyến, bạn Khoai thấy khóa API vô tình hiện trên màn hình chia sẻ. Bạn nên làm gì?',
      options: [
        'Chụp lại rồi gửi vào khung chat để hỏi cả lớp',
        'Dán khóa vào tệp .py của mình để dùng dần',
        'Báo thầy/cô ngay để đổi khóa mới',
        'Không cần nói gì vì khóa chỉ hiện vài giây',
      ],
      answer: 2,
      explain: 'Khóa đã lộ thì người khác có thể dùng, dù chỉ hiện vài giây. Thầy/cô đổi khóa mới thì khóa cũ không còn dùng được nữa.',
    },
    {
      id: 'q05', part: 1, kind: 'output',
      prompt: 'Trước khi gửi, chương trình in thông tin để kiểm tra. Gõ đúng 2 dòng máy in ra.',
      code: 'cau_hoi = "Vì sao?"\nmo_hinh = "gemini-3.8-flash"\nprint("Gửi tới:", mo_hinh)\nprint("Số ký tự:", len(cau_hoi))',
      answer: 'Gửi tới: gemini-3.8-flash\nSố ký tự: 7',
      explain: 'len() đếm mọi ký tự, kể cả dấu cách và dấu hỏi: "Vì" có 2, dấu cách 1, "sao" có 3, dấu hỏi 1, tổng là 7.',
    },
    {
      id: 'q06', part: 1, kind: 'blank',
      prompt: 'Điền vào hai chỗ trống: tên thứ cần nạp từ google, và phần chứa câu trả lời dạng chữ.',
      code: 'from google import ___\nclient = genai.Client()\nphan_hoi = client.interactions.create(\n    model="gemini-3.8-flash", input="Cầu vồng là gì?")\nprint(phan_hoi.___)',
      answers: [['genai'], ['output_text']],
      explain: 'Ta nạp genai vì dòng sau dùng genai.Client(). Biến phan_hoi giữ cả phản hồi, còn .output_text lấy riêng phần chữ.',
    },
    {
      id: 'q07', part: 1, kind: 'bool',
      prompt: 'Khóa API được thầy/cô cài trong biến môi trường của máy, nên tệp .py của em không chứa khóa.',
      answer: true,
      explain: 'genai.Client() tự tìm khóa đã cài trên máy. Nhờ vậy em nộp tệp .py mà không làm lộ khóa.',
    },
    {
      id: 'q08', part: 2, kind: 'order',
      prompt: 'Sắp xếp các dòng để chương trình hỏi Gemini về loài mèo rồi in câu trả lời.',
      lines: [
        'from google import genai',
        'client = genai.Client()',
        'phan_hoi = client.interactions.create(',
        '    model="gemini-3.8-flash", input="Vì sao mèo thích ngủ?")',
        'print(phan_hoi.output_text)',
      ],
      explain: 'Dòng sau cần thứ dòng trước tạo ra: có genai mới tạo được client, có client mới gửi được, có phan_hoi mới in được.',
    },
    {
      id: 'q09', part: 2, kind: 'output',
      prompt: 'Hàm giả dưới đây luôn báo mất mạng. Gõ đúng 2 dòng máy in ra.',
      code: 'def hoi_gemini(cau):\n    raise ConnectionError("mất mạng")\ntry:\n    print(hoi_gemini("Vì sao có gió?"))\n    print("Đã gửi")\nexcept Exception:\n    print("Thử lại nhé")\nprint("Tạm biệt")',
      answer: 'Thử lại nhé\nTạm biệt',
      explain: 'Lỗi xảy ra ở dòng đầu trong try nên máy bỏ qua dòng "Đã gửi" và sang except. Dòng cuối nằm ngoài try / except nên vẫn chạy.',
    },
    {
      id: 'q10', part: 2, kind: 'choice',
      prompt: 'Quán trà sữa muốn khách tự nhập câu hỏi để gửi cho Gemini. Dòng nào thay được cho dòng prompt cố định?',
      options: [
        'prompt = input("Bạn muốn hỏi gì? ")',
        'prompt = "input(Bạn muốn hỏi gì?)"',
        'input = prompt("Bạn muốn hỏi gì? ")',
        'print(input("Bạn muốn hỏi gì? "))',
      ],
      answer: 0,
      explain: 'input() hỏi người dùng, dấu = cất câu vừa gõ vào biến prompt để gửi đi. Đặt input trong ngoặc kép thì nó chỉ là chữ, không phải lệnh.',
    },
    {
      id: 'q11', part: 2, kind: 'blank',
      prompt: 'Điền hai từ còn thiếu để chương trình thử gửi câu hỏi và bắt mọi loại lỗi thường gặp, giống mã khung đã học.',
      code: '___:\n    phan_hoi = client.interactions.create(\n        model="gemini-3.8-flash", input=prompt)\n    print(phan_hoi.output_text)\nexcept ___:\n    print("Ôi, chưa kết nối được Gemini!")',
      answers: [['try'], ['Exception']],
      explain: 'try là phần thử làm. except Exception nhận hầu hết các lỗi khi chạy, như mất mạng hay lỗi khóa, để báo bằng lời dễ hiểu.',
    },
    {
      id: 'q12', part: 2, kind: 'choice',
      prompt: 'Máy đã cài đủ thư viện và khóa. Bạn Bắp chạy đoạn này, không có lỗi nhưng cũng không thấy câu trả lời. Vì sao?',
      code: 'from google import genai\nclient = genai.Client()\nprompt = "Kể 2 loài chim biết bơi."\nphan_hoi = client.interactions.create(\n    model="gemini-3.8-flash", input=prompt)',
      options: [
        'Phải dán khóa API vào trong Client()',
        'Phải đổi tên biến prompt thành cau_hoi',
        'Phải viết input=prompt trước model=...',
        'Thiếu lệnh in phan_hoi.output_text',
      ],
      answer: 3,
      explain: 'Câu trả lời đã nằm trong biến phan_hoi, nhưng máy chỉ hiện ra màn hình khi có lệnh print.',
    },
    {
      id: 'q13', part: 2, kind: 'match',
      prompt: 'Chương trình gặp sự cố. Nối mỗi thông báo với cách xử lý phù hợp.',
      pairs: [
        ['ModuleNotFoundError', 'Nhờ thầy/cô cài google-genai'],
        ['ConnectionError', 'Kiểm tra mạng rồi chạy lại'],
        ['Lỗi 401 / 403', 'Nhờ thầy/cô kiểm tra khóa API'],
        ['Lỗi 429', 'Chờ khoảng 1 phút rồi thử lại'],
      ],
      explain: 'Đọc tên lỗi để biết nguyên nhân: thiếu thư viện, mất mạng, khóa có vấn đề, hay gửi quá nhanh. Dù lỗi gì, em cũng không tự dán khóa vào code.',
    },
    {
      id: 'q14', part: 2, kind: 'output',
      prompt: 'Để chạy thử không cần mạng, ta thay Gemini bằng một hàm giả. Gõ đúng 2 dòng máy in ra.',
      code: 'def hoi_gemini(cau):\n    return "AI: " + cau\ncau_hoi = ["Sao", "Mây"]\nfor i in range(len(cau_hoi)):\n    print(i + 1, hoi_gemini(cau_hoi[i]))',
      answer: '1 AI: Sao\n2 AI: Mây',
      explain: 'i nhận 0 rồi 1, nên i + 1 in ra 1 rồi 2. Mỗi vòng, hàm giả nhận một câu trong danh sách và trả về chữ có "AI: " ở trước.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'python',
      title: 'Trạm giải thích',
      story: 'Trạm vũ trụ cần một chương trình giải thích mọi chủ đề cho phi hành gia nhí. Ở đây em chạy với Gemini mô phỏng: nó không phải AI thật, chỉ nhắc lại câu em gửi để em biết yêu cầu đã đi đúng. Vì thế em không cần khóa API, và đừng bao giờ dán khóa vào bài.',
      steps: [
        'Giữ nguyên dòng import, dòng genai.Client() và tên mô hình "gemini-3.8-flash".',
        'Dùng input() một lần để hỏi chủ đề, cất vào biến chu_de.',
        'Ghép prompt đúng mẫu: Giải thích <chủ đề> trong 2 câu, cho học sinh lớp 5. Ví dụ nhập cầu vồng thì prompt là "Giải thích cầu vồng trong 2 câu, cho học sinh lớp 5."',
        'Gửi prompt bằng client.interactions.create().',
        'In câu trả lời bằng phan_hoi.output_text.',
      ],
      hints: [
        'Nối chuỗi bằng dấu +. Nhớ để dấu cách sau chữ "Giải thích" và trước chữ "trong".',
        'prompt = "Giải thích " + chu_de + " trong 2 câu, cho học sinh lớp 5."',
        'Dòng cuối cùng là print(...), bên trong là phần chữ của phan_hoi.',
      ],
      starter: `from google import genai       # KHÔNG SỬA
client = genai.Client()       # KHÔNG SỬA, không dán khóa vào đây

# SỬA: hỏi người dùng chủ đề bằng input()
chu_de = "cầu vồng"

# SỬA: ghép chu_de vào prompt theo mẫu của đề
prompt = "Giải thích"

phan_hoi = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)

# Viết lệnh in câu trả lời ở đây
`,
      tests: [
        { name: 'Giải thích chủ đề cầu vồng', inputs: ['cầu vồng'], expect: ['Em vừa hỏi: Giải thích cầu vồng trong 2 câu, cho học sinh lớp 5.'], mustUse: ['interactions\\.create', 'output_text', 'gemini-3\\.8-flash'] },
        { name: 'Đổi sang chủ đề núi lửa', inputs: ['núi lửa'], expect: ['Em vừa hỏi: Giải thích núi lửa trong 2 câu, cho học sinh lớp 5.'] },
        { name: 'Chủ đề dài vẫn ghép đúng', inputs: ['vì sao cá thở được dưới nước'], expect: ['Em vừa hỏi: Giải thích vì sao cá thở được dưới nước trong 2 câu, cho học sinh lớp 5.'] },
        { name: 'Không để khóa API trong code', inputs: ['sao chổi'], expect: ['Em vừa hỏi: Giải thích sao chổi trong 2 câu, cho học sinh lớp 5.'], forbid: ['api_key'] },
      ],
      sample: {
        inputs: ['cầu vồng'],
        output: 'Em muốn hiểu chủ đề nào? cầu vồng\n[Gemini mô phỏng] Em vừa hỏi: Giải thích cầu vồng trong 2 câu, cho học sinh lớp 5.',
      },
      solution: `from google import genai
client = genai.Client()

chu_de = input("Em muốn hiểu chủ đề nào? ")
prompt = "Giải thích " + chu_de + " trong 2 câu, cho học sinh lớp 5."

phan_hoi = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)
print(phan_hoi.output_text)
`,
    },
    {
      id: 2, kind: 'python',
      title: 'Trợ lý không bao giờ sập',
      story: 'Câu lạc bộ khoa học cần một trợ lý nhận 2 câu hỏi liên tiếp. Có bạn lỡ bấm Enter khi chưa gõ gì, và trợ lý phải nhắc nhẹ nhàng rồi chạy tiếp. Bài này vẫn dùng Gemini mô phỏng: nó nhắc lại câu hỏi, và báo lỗi nếu câu hỏi trống. Em không cần khóa API và không được viết khóa vào code.',
      steps: [
        'Tạo biến đếm bằng 0, rồi dùng vòng lặp for để hỏi đúng 2 lượt. Mỗi lượt dùng input() một lần để nhận câu hỏi.',
        'Trong try: gửi nguyên câu hỏi tới "gemini-3.8-flash", in phan_hoi.output_text, rồi tăng biến đếm thêm 1.',
        'Trong except: in câu có đúng cụm chữ Ôi, chưa gửi được! Em có thể viết thêm lời khuyên phía sau.',
        'Sau vòng lặp, in: Số câu đã trả lời: <số>. Ví dụ: Số câu đã trả lời: 1',
        'Sáng tạo: đặt tên cho trợ lý, thêm lời chào hoặc lời tạm biệt theo ý em.',
      ],
      hints: [
        'Vòng lặp 2 lượt: for i in range(2): và mọi dòng bên trong đều thụt lề.',
        'Đặt dòng tăng biến đếm ở cuối khối try. Nếu gửi bị lỗi, máy bỏ qua dòng này nên không đếm nhầm.',
        'Dòng in tổng số câu nằm ngoài vòng lặp nên không thụt lề.',
      ],
      starter: `from google import genai       # KHÔNG SỬA
client = genai.Client()       # KHÔNG SỬA, không dán khóa vào đây

# Em có thể đổi lời chào này
print("Xin chào, mình là trợ lý Cú Mèo!")

dem = 0
# Thêm vòng lặp để hỏi 2 lượt
prompt = input("Em muốn hỏi gì? ")

# Đặt phần gửi và in vào khối try, thêm except báo lỗi thân thiện
phan_hoi = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)
print(phan_hoi.output_text)

# In số câu đã trả lời
`,
      tests: [
        { name: 'Trả lời đủ cả 2 câu hỏi', inputs: ['Vì sao có mưa?', 'Cá heo có phải là cá không?'], expect: ['Em vừa hỏi: Vì sao có mưa?', 'Em vừa hỏi: Cá heo có phải là cá không?', 'Số câu đã trả lời: 2'], mustUse: ['\\btry\\s*:', '\\bexcept\\b', '\\bfor\\b', 'interactions\\.create', 'gemini-3\\.8-flash'] },
        { name: 'Câu đầu để trống, câu sau vẫn được trả lời', inputs: ['', 'Mặt Trăng có gió không?'], expect: ['Ôi, chưa gửi được!', 'Em vừa hỏi: Mặt Trăng có gió không?', 'Số câu đã trả lời: 1'] },
        { name: 'Câu sau để trống thì báo lỗi thân thiện', inputs: ['Vì sao lá rụng?', ''], expect: ['Em vừa hỏi: Vì sao lá rụng?', 'Ôi, chưa gửi được!', 'Số câu đã trả lời: 1'] },
        { name: 'Cả 2 câu trống, không có khóa API trong code', inputs: ['', ''], expect: ['Ôi, chưa gửi được!', 'Ôi, chưa gửi được!', 'Số câu đã trả lời: 0'], forbid: ['api_key'] },
      ],
      sample: {
        inputs: ['', 'Vì sao có mưa?'],
        output: 'Xin chào, mình là trợ lý Cú Mèo!\nEm muốn hỏi gì? \nÔi, chưa gửi được! Em kiểm tra lại câu hỏi nhé.\nEm muốn hỏi gì? Vì sao có mưa?\n[Gemini mô phỏng] Em vừa hỏi: Vì sao có mưa?\nSố câu đã trả lời: 1',
      },
      solution: `from google import genai
client = genai.Client()

print("Xin chào, mình là trợ lý Cú Mèo!")
dem = 0
for i in range(2):
    prompt = input("Em muốn hỏi gì? ")
    try:
        phan_hoi = client.interactions.create(
            model="gemini-3.8-flash", input=prompt)
        print(phan_hoi.output_text)
        dem = dem + 1
    except Exception:
        print("Ôi, chưa gửi được! Em kiểm tra lại câu hỏi nhé.")
print("Số câu đã trả lời:", dem)
`,
    },
  ],
  games: ['assemble', 'gates', 'typing', 'boss'],
  gameData: {
    shots: [
      { q: 'Điền từ còn thiếu: from ___ import genai', correct: 'google', wrong: ['gemini', 'client', 'python'] },
      { q: 'Lệnh nào tạo kết nối tới Gemini?', correct: 'genai.Client()', wrong: ['genai.input()', 'genai.print()', 'client.genai()'] },
      { q: 'Phần nào chứa câu trả lời dạng chữ?', correct: '.output_text', wrong: ['.input_text', '.print_text', '.model'] },
      { q: 'Trong mã khung, em được sửa phần nào?', correct: 'Nội dung câu hỏi', wrong: ['Tên mô hình', 'Dòng import', 'genai.Client()'] },
      { q: 'Tên mô hình dùng trong mã khung là gì?', correct: 'gemini-3.8-flash', wrong: ['google-genai', 'gemini-client', 'genai-prompt'] },
      { q: 'Trong create(...), phần nào nhận câu hỏi?', correct: 'input=', wrong: ['model=', 'print=', 'client='] },
      { q: 'Ai giữ và cài khóa API trên máy học?', correct: 'Thầy/cô', wrong: ['Mỗi học sinh', 'Bạn lớp trưởng', 'Cả nhóm chat'] },
      { q: 'Khóa API được cất ở đâu?', correct: 'Biến môi trường', wrong: ['Trong tệp .py', 'Trong khung chat', 'Trong biến prompt'] },
      { q: 'Lỡ làm lộ khóa API, em làm gì đầu tiên?', correct: 'Báo thầy/cô ngay', wrong: ['Xóa tệp rồi im lặng', 'Gửi khóa cho bạn', 'Chạy lại code'] },
      { q: 'Lỗi 429 cho biết điều gì?', correct: 'Gửi quá nhanh', wrong: ['Thiếu thư viện', 'Gõ sai tên biến', 'Quên lệnh print'] },
      { q: 'Lệnh nào để người dùng tự gõ câu hỏi?', correct: 'input()', wrong: ['print()', 'len()', 'append()'] },
      { q: 'Khối nào chạy khi phần try gặp lỗi?', correct: 'except', wrong: ['else', 'for', 'def'] },
      { q: 'Gói thư viện cần cài bằng pip tên là gì?', correct: 'google-genai', wrong: ['gemini-flash', 'google-client', 'genai-python'] },
      { q: 'No module named \'google\' nghĩa là gì?', correct: 'Chưa cài thư viện', wrong: ['Mất mạng', 'Sai khóa API', 'Câu hỏi trống'] },
      { q: 'Bị ConnectionError, em kiểm tra gì trước?', correct: 'Mạng Wi-Fi', wrong: ['Dấu ngoặc', 'Độ dài câu hỏi', 'Tên biến'] },
      { q: 'Lệnh nào gửi câu hỏi đi?', correct: 'interactions.create()', wrong: ['output_text', 'genai.Client()', 'print(prompt)'] },
    ],
    gates: [
      { statement: 'Dòng from google import genai dùng để nạp thư viện.', truth: true, why: 'Có thư viện genai thì các dòng sau mới dùng được.' },
      { statement: 'Nên dán khóa API vào code cho tiện nộp bài.', truth: false, why: 'Ai mở tệp cũng thấy khóa. Khóa phải nằm ngoài code.' },
      { statement: 'Khóa API giống như chìa khóa nhà.', truth: true, why: 'Ai cầm khóa cũng vào được dịch vụ, nên phải giữ kín.' },
      { statement: 'Gửi khóa API cho bạn thân thì vẫn an toàn.', truth: false, why: 'Khóa đã gửi đi có thể bị chuyển tiếp. Không gửi khóa cho bất kỳ ai.' },
      { statement: 'Đổi chữ trong prompt là đổi được câu hỏi.', truth: true, why: 'prompt chứa câu hỏi sẽ gửi, đây là chỗ em được sửa.' },
      { statement: 'Hỏi cùng một câu, Gemini luôn trả lời giống hệt nhau.', truth: false, why: 'Mỗi lần chạy, câu trả lời có thể khác nhau.' },
      { statement: 'phan_hoi.output_text là phần chữ của câu trả lời.', truth: true, why: 'output nghĩa là đầu ra, text là chữ.' },
      { statement: 'Thiếu print thì câu trả lời vẫn tự hiện khi chạy tệp .py.', truth: false, why: 'Câu trả lời chỉ nằm trong biến. Cần print để hiện ra.' },
      { statement: 'Phải tạo client trước khi gửi câu hỏi.', truth: true, why: 'Lệnh gửi là client.interactions.create(), nên phải có client trước.' },
      { statement: 'Khối except luôn chạy, kể cả khi try không có lỗi.', truth: false, why: 'except chỉ chạy khi trong try có lỗi phù hợp.' },
      { statement: 'Khi chưa cài thư viện, em nên nhờ thầy/cô cài giúp.', truth: true, why: 'Mã khung cần gói google-genai được cài trên máy.' },
      { statement: 'Gặp lỗi 429 thì bấm chạy liên tục cho nhanh hết lỗi.', truth: false, why: '429 là do gửi quá nhiều. Hãy chờ khoảng 1 phút.' },
      { statement: 'Dùng input() thì mỗi lần chạy có thể hỏi một câu khác.', truth: true, why: 'Người dùng gõ câu mới mà không cần sửa code.' },
      { statement: 'Lỗi 401 / 403 thì em tự viết khóa vào Client() để sửa.', truth: false, why: 'Đây là lỗi khóa API. Em báo thầy/cô, không tự dán khóa.' },
      { statement: 'Cần tắt chia sẻ màn hình khi thầy/cô mở khóa API.', truth: true, why: 'Người xem màn hình có thể chụp lại khóa.' },
      { statement: 'Tên mô hình trong model=... là chỗ em được sửa.', truth: false, why: 'Tên mô hình giữ nguyên. Em chỉ sửa câu hỏi.' },
    ],
    pairs: [
      { a: 'from google import genai', b: 'Nạp thư viện' },
      { a: 'genai.Client()', b: 'Kết nối tới Gemini' },
      { a: 'interactions.create()', b: 'Gửi câu hỏi đi' },
      { a: '.output_text', b: 'Câu trả lời dạng chữ' },
      { a: 'gemini-3.8-flash', b: 'Tên mô hình' },
      { a: 'google-genai', b: 'Gói cần cài bằng pip' },
      { a: 'input("Hỏi gì? ")', b: 'Người dùng tự nhập' },
      { a: 'except Exception:', b: 'Nơi xử lý khi có lỗi' },
      { a: 'ConnectionError', b: 'Mạng có sự cố' },
      { a: 'Lỗi 429', b: 'Gửi quá nhiều yêu cầu' },
      { a: 'Lỗi 401 / 403', b: 'Khóa API có vấn đề' },
    ],
    puzzles: [
      {
        title: 'Hỏi về cá heo',
        goal: 'Nạp thư viện, tạo client, gửi câu hỏi về cá heo rồi in câu trả lời.',
        lines: ['from google import genai', 'client = genai.Client()', 'phan_hoi = client.interactions.create(', '    model="gemini-3.8-flash", input="Cá heo thở thế nào?")', 'print(phan_hoi.output_text)'],
        distractors: ['from gemini import genai', 'print(client.output_text)'],
      },
      {
        title: 'Khách tự hỏi',
        goal: 'Đã có sẵn client. Hỏi khách một câu, gửi câu đó tới Gemini rồi in câu trả lời.',
        lines: ['prompt = input("Bạn muốn hỏi gì? ")', 'phan_hoi = client.interactions.create(', '    model="gemini-3.8-flash", input=prompt)', 'print(phan_hoi.output_text)'],
        distractors: ['input = prompt("Bạn muốn hỏi gì? ")', 'print(prompt.output_text)'],
      },
      {
        title: 'Kiểm tra thư viện',
        goal: 'Thử nạp thư viện. Nạp xong mới in "Sẵn sàng". Nếu chưa cài thì in "Nhờ thầy/cô cài giúp".',
        lines: ['try:', '    from google import genai', '    print("Sẵn sàng")', 'except ModuleNotFoundError:', '    print("Nhờ thầy/cô cài giúp")'],
        distractors: ['    import google-genai'],
      },
      {
        title: 'Ba câu hỏi, một vòng lặp',
        goal: 'Đã có sẵn client. Tạo danh sách câu hỏi, lần lượt gửi từng câu và in ngay câu trả lời của câu đó.',
        lines: ['cau_hoi = ["Sao băng là gì?", "Gió từ đâu ra?", "Vì sao biển mặn?"]', 'for cau in cau_hoi:', '    phan_hoi = client.interactions.create(', '        model="gemini-3.8-flash", input=cau)', '    print(phan_hoi.output_text)'],
        distractors: ['        model="gemini-3.8-flash", input=cau_hoi[3])'],
      },
      {
        title: 'Báo lỗi nhẹ nhàng',
        goal: 'Đã có client và prompt. Thử gửi rồi in câu trả lời. Có lỗi thì in "Em thử lại nhé". Cuối cùng luôn in "Hẹn gặp lại".',
        lines: ['try:', '    phan_hoi = client.interactions.create(', '        model="gemini-3.8-flash", input=prompt)', '    print(phan_hoi.output_text)', 'except Exception:', '    print("Em thử lại nhé")', 'print("Hẹn gặp lại")'],
        distractors: ['except Exception'],
      },
    ],
    bugs: [
      {
        title: 'Nạp nhầm thư viện',
        code: ['from gemini import genai', 'client = genai.Client()', 'print("Đã kết nối")'],
        bugLine: 0,
        error: "ModuleNotFoundError: No module named 'gemini'",
        fixes: ['import genai from google', 'from google import genai', 'from genai import gemini'],
        answer: 1,
        why: 'genai nằm trong google, không có thư viện tên gemini. Python viết from trước, import sau.',
      },
      {
        title: 'Câu trả lời trốn đâu rồi?',
        code: ['from google import genai', 'client = genai.Client()', 'phan_hoi = client.interactions.create(', '    model="gemini-3.8-flash", input="Kể 2 loài hoa.")', 'print(phan_hoi.output_txt)'],
        bugLine: 4,
        error: "AttributeError: ... object has no attribute 'output_txt'",
        fixes: ['print(phan_hoi.output_text)', 'print(phan_hoi.text_output)', 'print(output_text.phan_hoi)'],
        answer: 0,
        why: 'Phần chữ của câu trả lời tên là output_text. Thiếu một chữ cái, máy cũng không nhận ra.',
      },
      {
        title: 'Biến chưa ai tạo',
        code: ['from google import genai', 'client = genai.Client()', 'prompt = "Vì sao có thủy triều?"', 'phan_hoi = client.interactions.create(', '    model="gemini-3.8-flash", input=cau_hoi)', 'print(phan_hoi.output_text)'],
        bugLine: 4,
        error: "NameError: name 'cau_hoi' is not defined",
        fixes: ['    model="gemini-3.8-flash", input="prompt")', '    model="gemini-3.8-flash", input=cauhoi)', '    model="gemini-3.8-flash", input=prompt)'],
        answer: 2,
        why: 'Câu hỏi được cất trong biến prompt. Nếu viết "prompt" trong ngoặc kép, máy chỉ gửi đúng chữ prompt.',
      },
      {
        title: 'Khối try thiếu gì đó',
        code: ['try', '    from google import genai', '    print("Thư viện đã sẵn sàng")', 'except ModuleNotFoundError:', '    print("Chưa cài thư viện")'],
        bugLine: 0,
        error: "SyntaxError: expected ':'",
        fixes: ['try()', 'try:', 'try ='],
        answer: 1,
        why: 'Dòng mở một khối lệnh như try, for, if, def đều kết thúc bằng dấu hai chấm.',
      },
      {
        title: 'Không hỏi mà gửi luôn',
        code: ['from google import genai', 'client = genai.Client()', 'prompt = "input(Em hỏi gì?)"', 'phan_hoi = client.interactions.create(', '    model="gemini-3.8-flash", input=prompt)', 'print(phan_hoi.output_text)'],
        bugLine: 2,
        error: 'Chạy sai: máy không chờ người dùng gõ mà gửi luôn chữ "input(Em hỏi gì?)".',
        fixes: ['prompt = input(Em hỏi gì?)', 'prompt = print("Em hỏi gì? ")', 'prompt = input("Em hỏi gì? ")'],
        answer: 2,
        why: 'input() phải nằm ngoài ngoặc kép thì mới là lệnh. Chỉ lời nhắc bên trong mới cần ngoặc kép.',
      },
      {
        title: 'Đi quá cuối danh sách',
        code: ['def hoi_gemini(cau):', '    return "(trả lời: " + cau + ")"', 'cau_hoi = ["Vì sao có sấm?", "Ong làm mật thế nào?"]', 'for i in range(len(cau_hoi)):', '    print(hoi_gemini(cau_hoi[i + 1]))'],
        bugLine: 4,
        error: 'IndexError: list index out of range',
        fixes: ['    print(hoi_gemini(cau_hoi[i]))', '    print(hoi_gemini(cau_hoi[2]))', '    print(hoi_gemini(cau_hoi(i)))'],
        answer: 0,
        why: 'i chạy 0, 1 là vừa đủ hai câu. Dùng i + 1 thì bỏ sót câu đầu và vượt quá câu cuối.',
      },
      {
        title: 'Dòng in lạc khỏi try',
        code: ['from google import genai', 'client = genai.Client()', 'try:', '    phan_hoi = client.interactions.create(', '        model="gemini-3.8-flash", input="Sứa có não không?")', 'print(phan_hoi.output_text)', 'except Exception:', '    print("Em kiểm tra mạng rồi thử lại nhé")'],
        bugLine: 5,
        error: "SyntaxError: expected 'except' or 'finally' block",
        fixes: ['    print(phan_hoi.output_text)', 'print(phan_hoi)', '    print(phan_hoi.output_text'],
        answer: 0,
        why: 'Dòng in phải thụt lề để nằm trong try. Sau khối try, máy cần gặp ngay except.',
      },
    ],
    snippets: [
      'from google import genai',
      'client = genai.Client()',
      'prompt = "Vi sao bau troi mau xanh?"',
      'prompt = input("Em muon hoi gi? ")',
      'phan_hoi = client.interactions.create(',
      'model="gemini-3.8-flash", input=prompt)',
      'print(phan_hoi.output_text)',
      'except Exception:',
      'except ModuleNotFoundError:',
      'print("Em thu lai nhe!")',
      'for cau in cau_hoi:',
      'def hoi_gemini(cau_hoi):',
      'print("Do dai:", len(prompt))',
    ],
  },
};

export default lesson;
