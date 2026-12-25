import type { LessonContent } from '../shared/types.ts';

const lesson: LessonContent = {
  id: 4,
  title: 'Rẽ nhánh if-else',
  tagline: 'Dạy máy tính biết tự chọn: nếu thế này thì làm gì, ngược lại thì sao?',
  objectives: [
    'Nêu được ví dụ "nếu… thì…" trong đời sống',
    'Dùng phép so sánh và biết khi nào ra True, khi nào ra False',
    'Viết được if / elif / else đúng dấu hai chấm và thụt lề',
    'Ghép hai điều kiện bằng and, or',
    'Lập trình trò chơi đoán số bí mật',
  ],
  cards: [
    { front: 'Dấu = và dấu == khác nhau thế nào?', back: '= cất giá trị vào biến. == hỏi xem hai bên có bằng nhau không.', code: 'so_keo = 5\nprint(so_keo == 5)  # True' },
    { front: 'Phép so sánh cho ra kết quả gì?', back: 'Chỉ có True (đúng) hoặc False (sai).', code: 'print(9 > 4)   # True\nprint(9 != 9)  # False' },
    { front: '>= và <= nghĩa là gì?', back: '>= là lớn hơn hoặc bằng, <= là nhỏ hơn hoặc bằng. Hai số bằng nhau thì cả hai phép đều ra True.', code: 'print(8 >= 8)  # True\nprint(8 <= 8)  # True' },
    { front: 'Viết if / else cần nhớ hai điều gì?', back: 'Dấu hai chấm ở cuối dòng if, else và thụt lề 4 dấu cách cho lệnh bên trong.', code: 'if pin < 20:\n    print("Sạc pin thôi!")\nelse:\n    print("Còn nhiều pin")' },
    { front: 'Dòng không thụt lề sau khối if chạy khi nào?', back: 'Luôn chạy, dù điều kiện đúng hay sai, vì nó nằm ngoài if.', code: 'if diem >= 8:\n    print("Giỏi quá!")\nprint("Hẹn gặp lại")  # luôn chạy' },
    { front: 'elif dùng để làm gì?', back: 'Kiểm tra thêm một trường hợp khi các điều kiện phía trên đều sai.', code: 'if so > 10:\n    print("Lớn hơn")\nelif so < 10:\n    print("Nhỏ hơn")\nelse:\n    print("Bằng 10")' },
    { front: 'Chuỗi if – elif – else chạy theo thứ tự nào?', back: 'Xét từ trên xuống, gặp điều kiện đúng đầu tiên thì chạy nhánh đó rồi bỏ qua các nhánh còn lại.' },
    { front: 'and khác or ở điểm nào?', back: 'and đúng khi cả hai điều cùng đúng. or đúng khi có ít nhất một điều đúng.', code: 'print(5 > 3 and 5 > 9)  # False\nprint(5 > 3 or 5 > 9)   # True' },
    { front: 'Làm sao để "Meo" và "meo" được coi là giống nhau?', back: 'Dùng .lower() đưa về chữ thường rồi mới so sánh, vì Python phân biệt chữ hoa và chữ thường.', code: 'print("Meo".lower() == "meo")  # True' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'Biến ban_thang giữ số bàn thắng của đội bóng lớp em. Điều kiện nào hỏi "đội ghi đúng 3 bàn phải không"?',
      options: ['ban_thang = 3', 'ban_thang == 3', 'ban_thang != 3', 'ban_thang >= 3'], answer: 1,
      explain: 'So sánh bằng phải viết hai dấu ==. Một dấu = là cất số 3 vào biến, còn >= thì 4 bàn cũng được tính là đúng.',
    },
    {
      id: 'q02', part: 1, kind: 'bool',
      prompt: 'Phép so sánh dưới đây in ra True.', code: 'print("Mimi" == "mimi")', answer: false,
      explain: 'Python coi chữ M hoa và chữ m thường là hai chữ khác nhau, nên kết quả là False.',
    },
    {
      id: 'q03', part: 1, kind: 'match',
      prompt: 'Nối mỗi câu nói với điều kiện viết bằng Python.',
      pairs: [
        ['Có ít nhất 10 sao', 'sao >= 10'],
        ['Có nhiều hơn 10 sao', 'sao > 10'],
        ['Có không quá 10 sao', 'sao <= 10'],
        ['Số sao khác 10', 'sao != 10'],
      ],
      explain: '"Ít nhất" và "không quá" tính cả số 10 nên có thêm dấu =. "Nhiều hơn" thì không tính số 10.',
    },
    {
      id: 'q04', part: 1, kind: 'output',
      prompt: 'Máy in ra gì? Gõ đúng 3 dòng, chú ý chữ hoa đầu từ.',
      code: 'print(6 > 9)\nprint(8 >= 8)\nprint(5 != 3)', answer: 'False\nTrue\nTrue',
      explain: '6 không lớn hơn 9 nên False. 8 bằng 8 nên >= vẫn đúng. 5 khác 3 nên != cho True.',
    },
    {
      id: 'q05', part: 1, kind: 'blank',
      prompt: 'Điền dấu còn thiếu và từ khoá còn thiếu để máy chọn một trong hai câu.',
      code: 'nhiet_do = 35\nif nhiet_do > 30___\n    print("Uống nước mát nào")\n___:\n    print("Trời dễ chịu")',
      answers: [[':'], ['else']],
      explain: 'Cuối dòng if luôn có dấu hai chấm. Nhánh "ngược lại" bắt đầu bằng else và không kèm điều kiện.',
    },
    {
      id: 'q06', part: 1, kind: 'choice',
      prompt: 'Robot hút bụi chạy đoạn code sau. Trên màn hình hiện ra gì?',
      code: 'pin = 60\nif pin < 20:\n    print("Pin yếu")\n    print("Về trạm sạc")\nprint("Kiểm tra xong")',
      options: ['Pin yếu, Về trạm sạc, Kiểm tra xong', 'Về trạm sạc, Kiểm tra xong', 'Không hiện gì cả', 'Chỉ hiện Kiểm tra xong'], answer: 3,
      explain: '60 < 20 là sai nên cả hai dòng thụt lề đều bị bỏ qua. Dòng cuối không thụt lề nên luôn chạy.',
    },
    {
      id: 'q07', part: 1, kind: 'order',
      prompt: 'Xếp các dòng để máy hỏi trời có nắng không; gõ co thì nhắc đội mũ, gõ chữ khác thì báo không cần mũ.',
      lines: ['nang = input("Trời nắng không? (co/khong) ")', 'if nang == "co":', '    print("Nhớ đội mũ nhé!")', 'else:', '    print("Hôm nay không cần mũ")'],
      explain: 'Phải hỏi trước thì mới có câu trả lời để so sánh. Lệnh của nhánh nào nằm thụt lề ngay dưới nhánh đó.',
    },
    {
      id: 'q08', part: 2, kind: 'output',
      prompt: 'Một bạn chơi được 85 điểm. Máy in ra gì? Gõ đúng 2 dòng.',
      code: 'diem = 85\nif diem >= 90:\n    print("Cúp vàng")\nelif diem >= 70:\n    print("Cúp bạc")\nelif diem >= 50:\n    print("Cúp đồng")\nelse:\n    print("Chơi lại nhé")\nprint("Hết trận")',
      answer: 'Cúp bạc\nHết trận',
      explain: '85 >= 90 sai, 85 >= 70 đúng nên máy in Cúp bạc rồi bỏ qua các nhánh sau. Dòng Hết trận nằm ngoài if nên vẫn chạy.',
    },
    {
      id: 'q09', part: 2, kind: 'choice',
      prompt: 'Tàu lượn chỉ nhận khách từ 8 tuổi trở lên và cao trên 120 cm. Điều kiện nào đúng?',
      options: ['tuoi > 8 and cao > 120', 'tuoi >= 8 or cao > 120', 'tuoi >= 8 and cao > 120', 'tuoi >= 8 and cao >= 120'], answer: 2,
      explain: '"Từ 8 tuổi trở lên" tính cả 8 nên dùng >=, "trên 120" không tính 120 nên dùng >. Phải đạt cả hai điều nên ghép bằng and.',
    },
    {
      id: 'q10', part: 2, kind: 'blank',
      prompt: 'Lớp em chia đội hai người. Điền vào chỗ trống để máy nhận một số nguyên rồi kiểm tra số bạn có chia hết cho 2 không.',
      code: 'so_ban = ___(input("Số bạn: "))\nif so_ban % 2 ___ 0:\n    print("Chia đội vừa đủ")\nelse:\n    print("Lẻ một bạn")',
      answers: [['int'], ['==']],
      explain: 'input() trả về chữ nên cần int() đổi thành số nguyên. Chia hết cho 2 nghĩa là phần dư bằng 0, so sánh bằng ==.',
    },
    {
      id: 'q11', part: 2, kind: 'choice',
      prompt: 'Người chơi gõ 9 nhưng máy vẫn in "Chưa đúng". Vì sao?',
      code: 'so_bi_mat = 9\ndoan = input("Em đoán số mấy? ")\nif doan == so_bi_mat:\n    print("Chính xác")\nelse:\n    print("Chưa đúng")',
      options: ['doan là chữ "9", không phải số 9', 'Phải viết = thay cho ==', 'Thiếu nhánh elif', 'Biến so_bi_mat phải đặt sau input'], answer: 0,
      explain: 'input() luôn trả về chữ, mà chữ "9" không bằng số 9. Sửa thành int(input(...)) là so sánh đúng.',
    },
    {
      id: 'q12', part: 2, kind: 'output',
      prompt: 'Cửa hang kho báu kiểm tra mật khẩu. Máy in ra gì?',
      code: 'mat_khau = "vung"\nnhap = "VUNG"\nif nhap == mat_khau:\n    print("Mở cửa")\nelif nhap.lower() == mat_khau:\n    print("Tắt Caps Lock đi")\nelse:\n    print("Sai rồi")',
      answer: 'Tắt Caps Lock đi',
      explain: '"VUNG" khác "vung" nên nhánh đầu sai. Khi đưa về chữ thường bằng .lower() thì hai chữ giống nhau, nên nhánh elif chạy.',
    },
    {
      id: 'q13', part: 2, kind: 'order',
      prompt: 'Xếp các dòng để máy tặng tàu theo số sao: từ 100 sao được tàu vàng, từ 50 đến 99 sao được tàu bạc, còn lại được tàu gỗ.',
      lines: ['sao = int(input("Số sao: "))', 'if sao >= 100:', '    print("Tàu vàng")', 'elif sao >= 50:', '    print("Tàu bạc")', 'else:', '    print("Tàu gỗ")'],
      explain: 'Máy dừng ở điều kiện đúng đầu tiên, nên mức cao nhất phải đứng trước. else ở cuối nhận mọi trường hợp còn lại.',
    },
    {
      id: 'q14', part: 2, kind: 'choice',
      prompt: 'Bảo tàng dùng đoạn code sau. Khách bao nhiêu tuổi phải mua vé?',
      code: 'if tuoi < 6 or tuoi > 60:\n    print("Miễn phí")\nelse:\n    print("Mua vé")',
      options: ['5 tuổi', '6 tuổi', '61 tuổi', '70 tuổi'], answer: 1,
      explain: 'Với 6 tuổi, 6 < 6 sai và 6 > 60 cũng sai nên or cho False, máy chạy else. Ba tuổi còn lại đều có một điều kiện đúng.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'python', title: 'Mã khoá khoang tàu',
      story: 'Cửa khoang tàu của Rô bị khoá bằng một con số bí mật từ 1 đến 20. Mỗi lần chạy, người chơi được đoán một lần và máy sẽ gợi ý lớn hơn hay nhỏ hơn.',
      steps: [
        'Giữ nguyên dòng so_bi_mat = 15 để máy chấm được bài.',
        'Hỏi người chơi một số nguyên bằng một lệnh input và cất vào biến doan.',
        'Dùng if / elif / else: đoán trúng thì in Đúng rồi!',
        'Đoán số lớn hơn số bí mật thì in Số bí mật nhỏ hơn',
        'Đoán số nhỏ hơn số bí mật thì in Số bí mật lớn hơn',
        'Dòng cuối cùng luôn in Cảm ơn bạn đã chơi, dù đoán đúng hay sai.',
      ],
      hints: [
        'input() cho ra chữ. Bọc int(...) bên ngoài để so sánh được với số 15.',
        'So sánh bằng dùng hai dấu ==. Cuối dòng if, elif, else đều có dấu hai chấm.',
        'Muốn một dòng luôn chạy thì viết nó sát lề trái, không thụt vào trong if.',
      ],
      starter: `so_bi_mat = 15
doan = int(input("Em đoán số mấy (1-20)? "))

# Nếu doan bằng so_bi_mat thì in: Đúng rồi!

# Nếu không, mà doan lớn hơn so_bi_mat thì in: Số bí mật nhỏ hơn

# Còn lại thì in: Số bí mật lớn hơn

# Dòng này luôn chạy: Cảm ơn bạn đã chơi
`,
      tests: [
        { name: 'Đoán trúng số bí mật', inputs: ['15'], expect: ['Đúng rồi!', 'Cảm ơn bạn đã chơi'], mustUse: ['\\bif\\b', '\\belif\\b', '\\belse\\b'] },
        { name: 'Đoán số quá lớn', inputs: ['19'], expect: ['Số bí mật nhỏ hơn', 'Cảm ơn bạn đã chơi'] },
        { name: 'Đoán số quá nhỏ', inputs: ['4'], expect: ['Số bí mật lớn hơn', 'Cảm ơn bạn đã chơi'] },
        { name: 'Đoán lệch đúng 1 đơn vị', inputs: ['16'], expect: ['Số bí mật nhỏ hơn', 'Cảm ơn bạn đã chơi'] },
      ],
      sample: { inputs: ['12'], output: 'Em đoán số mấy (1-20)? 12\nSố bí mật lớn hơn\nCảm ơn bạn đã chơi' },
      solution: `so_bi_mat = 15
doan = int(input("Em đoán số mấy (1-20)? "))
if doan == so_bi_mat:
    print("Đúng rồi!")
elif doan > so_bi_mat:
    print("Số bí mật nhỏ hơn")
else:
    print("Số bí mật lớn hơn")
print("Cảm ơn bạn đã chơi")
`,
    },
    {
      id: 2, kind: 'python', title: 'Quán trà sữa Sao Băng',
      story: 'Quán trà sữa Sao Băng bán 25000 đồng một ly và giảm giá cho khách mua nhiều hoặc có thẻ thành viên. Em hãy viết máy tính tiền biết tự chọn mức giảm.',
      steps: [
        'Hỏi lần lượt bằng 3 lệnh input: tên khách, số ly (số nguyên), có thẻ thành viên không (gõ co hoặc khong).',
        'In lời chào gồm chữ Chào và tên khách, ví dụ Chào Mai',
        'Mua từ 5 ly trở lên và có thẻ: giảm 20000 đồng. Dùng and để ghép điều kiện.',
        'Chỉ đạt một trong hai điều trên: giảm 10000 đồng. Dùng elif và or.',
        'Không đạt điều nào: không giảm.',
        'In số tiền theo mẫu Phải trả: 40000 đồng (viết số liền, không dấu chấm).',
        'Phần sáng tạo: sau dòng tiền, in thêm lời nhắn vui của riêng em cho khách.',
      ],
      hints: [
        'Tạo biến giam trong từng nhánh, sau đó mới tính so_ly * 25000 - giam ở ngoài if.',
        'Xét trường hợp "cả hai" bằng and trước, rồi mới tới "ít nhất một" bằng or.',
        'So sánh chữ phải có ngoặc kép: the == "co".',
      ],
      starter: `ten = input("Tên khách: ")
so_ly = int(input("Số ly: "))
# Hỏi thêm: có thẻ thành viên không? (co/khong)

print("Chào", ten)

# Chọn mức giảm bằng if / elif / else
giam = 0

# Tính tiền rồi in theo mẫu: Phải trả: ... đồng

# In lời nhắn của riêng em
`,
      tests: [
        { name: 'Mua nhiều và có thẻ', inputs: ['Mai', '6', 'co'], expect: ['Chào Mai', 'Phải trả: 130000 đồng'], mustUse: ['\\bif\\b', '\\belif\\b', '\\belse\\b', '\\band\\b', '\\bor\\b'] },
        { name: 'Mua ít nhưng có thẻ', inputs: ['Nam', '2', 'co'], expect: ['Chào Nam', 'Phải trả: 40000 đồng'] },
        { name: 'Mua đúng 5 ly, không có thẻ', inputs: ['Vy', '5', 'khong'], expect: ['Chào Vy', 'Phải trả: 115000 đồng'] },
        { name: 'Mua ít và không có thẻ', inputs: ['Khang', '3', 'khong'], expect: ['Chào Khang', 'Phải trả: 75000 đồng'] },
      ],
      sample: { inputs: ['Mai', '2', 'co'], output: 'Tên khách: Mai\nSố ly: 2\nCó thẻ thành viên không? (co/khong) co\nChào Mai\nPhải trả: 40000 đồng\nChúc bạn uống trà thật ngon!' },
      solution: `ten = input("Tên khách: ")
so_ly = int(input("Số ly: "))
the = input("Có thẻ thành viên không? (co/khong) ")
print("Chào", ten)
if so_ly >= 5 and the == "co":
    giam = 20000
elif so_ly >= 5 or the == "co":
    giam = 10000
else:
    giam = 0
print("Phải trả:", so_ly * 25000 - giam, "đồng")
print("Chúc bạn uống trà thật ngon!")
`,
    },
  ],
  games: ['gates', 'assemble', 'bughunt', 'boss'],
  gameData: {
    shots: [
      { q: 'print(4 < 9) in ra gì?', correct: 'True', wrong: ['False', '4 < 9', '9'] },
      { q: 'print(3 == 8) in ra gì?', correct: 'False', wrong: ['True', '3 == 8', '8'] },
      { q: 'Phép so sánh nào nghĩa là "khác nhau"?', correct: '!=', wrong: ['==', '=', '>='] },
      { q: 'Dấu nào đứng cuối dòng if?', correct: 'Dấu :', wrong: ['Dấu ;', 'Dấu ,', 'Dấu .'] },
      { q: 'Từ nào nghĩa là "nếu không thì nếu…"?', correct: 'elif', wrong: ['else', 'if', 'and'] },
      { q: 'Từ nào nhận mọi trường hợp còn lại?', correct: 'else', wrong: ['elif', 'if', 'or'] },
      { q: 'Lệnh bên trong if thường thụt vào mấy dấu cách?', correct: '4', wrong: ['0', '1', '10'] },
      { q: '5 > 2 and 5 > 7 cho kết quả gì?', correct: 'False', wrong: ['True', '5', '7'] },
      { q: '5 > 2 or 5 > 7 cho kết quả gì?', correct: 'True', wrong: ['False', '2', '7'] },
      { q: '"Từ 12 tuổi trở lên" viết là gì?', correct: 'tuoi >= 12', wrong: ['tuoi > 12', 'tuoi <= 12', 'tuoi == 12'] },
      { q: '"Dưới 5 điểm" viết là gì?', correct: 'diem < 5', wrong: ['diem <= 5', 'diem > 5', 'diem = 5'] },
      { q: 'Dòng nào viết đúng?', correct: 'if x == 3:', wrong: ['if x = 3:', 'if x == 3', 'if x => 3:'] },
      { q: '"CO".lower() cho ra chữ gì?', correct: '"co"', wrong: ['"CO"', '"Co"', '"oc"'] },
      { q: 'if thiếu dấu hai chấm thì gặp lỗi gì?', correct: 'SyntaxError', wrong: ['NameError', 'ValueError', 'TypeError'] },
      { q: 'Quên thụt lề sau if thì gặp lỗi gì?', correct: 'IndentationError', wrong: ['NameError', 'ValueError', 'TypeError'] },
      { q: 'x = 7. Điều kiện nào đúng?', correct: 'x <= 7', wrong: ['x < 7', 'x > 7', 'x != 7'] },
    ],
    gates: [
      { statement: '10 >= 10 cho kết quả True.', truth: true, why: '>= là lớn hơn hoặc bằng, hai số bằng nhau là đạt.' },
      { statement: '10 < 10 cho kết quả True.', truth: false, why: '10 không nhỏ hơn chính nó, nên kết quả là False.' },
      { statement: 'Sau else phải viết thêm một điều kiện.', truth: false, why: 'else nhận mọi trường hợp còn lại nên chỉ viết else: thôi.' },
      { statement: 'Một câu lệnh if có thể không có else.', truth: true, why: 'Không có else thì khi điều kiện sai, máy bỏ qua khối if và đi tiếp.' },
      { statement: 'Trong if / else, mỗi lần chạy máy làm cả hai nhánh.', truth: false, why: 'Điều kiện đúng thì chạy if, sai thì chạy else, chỉ một nhánh thôi.' },
      { statement: 'Sau elif phải có điều kiện.', truth: true, why: 'elif nghĩa là "nếu không thì nếu…", nên cần điều kiện để kiểm tra.' },
      { statement: '"5" == 5 cho kết quả True.', truth: false, why: '"5" là chữ, 5 là số nên hai bên không bằng nhau.' },
      { statement: '"meo" != "cho" cho kết quả True.', truth: true, why: 'Hai chữ khác nhau nên phép "khác" là đúng.' },
      { statement: 'and chỉ cần một trong hai điều kiện đúng.', truth: false, why: 'and cần cả hai cùng đúng. Chỉ cần một là or.' },
      { statement: 'Nếu cả hai điều kiện đều sai thì or cho False.', truth: true, why: 'or cần ít nhất một điều đúng, ở đây không có điều nào.' },
      { statement: 'Trong if – elif – else, máy xét từ trên xuống dưới.', truth: true, why: 'Gặp điều kiện đúng đầu tiên là máy chạy nhánh đó rồi dừng xét.' },
      { statement: 'Viết if diem = 10: là đúng cú pháp.', truth: false, why: 'So sánh bằng phải dùng ==, một dấu = sẽ báo SyntaxError.' },
      { statement: 'Lệnh thụt lề dưới if chỉ chạy khi điều kiện đúng.', truth: true, why: 'Thụt lề cho máy biết lệnh đó thuộc về if.' },
      { statement: '7 != 7 cho kết quả True.', truth: false, why: '!= hỏi "có khác nhau không". 7 và 7 giống nhau nên là False.' },
      { statement: '"An".lower() == "an" cho kết quả True.', truth: true, why: '.lower() đổi "An" thành "an", giống hệt bên phải.' },
      { statement: 'Dòng else: không cần dấu hai chấm.', truth: false, why: 'Dòng if, elif và else đều phải kết thúc bằng dấu hai chấm.' },
    ],
    pairs: [
      { a: '==', b: 'so sánh bằng' },
      { a: '=', b: 'cất giá trị vào biến' },
      { a: '!=', b: 'so sánh khác' },
      { a: '>=', b: 'lớn hơn hoặc bằng' },
      { a: '<=', b: 'nhỏ hơn hoặc bằng' },
      { a: 'and', b: 'cả hai cùng đúng' },
      { a: 'or', b: 'ít nhất một điều đúng' },
      { a: 'elif', b: 'xét thêm một trường hợp' },
      { a: 'else', b: 'mọi trường hợp còn lại' },
      { a: '.lower()', b: 'đổi về chữ thường' },
      { a: '4 dấu cách', b: 'thụt lề cho lệnh trong if' },
    ],
    puzzles: [
      {
        title: 'Cho mèo ăn', goal: 'Hỏi mèo có đói không. Gõ co thì in "Đổ hạt vào bát", gõ chữ khác thì in "Để mèo ngủ".',
        lines: ['doi = input("Mèo đói không? (co/khong) ")', 'if doi == "co":', '    print("Đổ hạt vào bát")', 'else:', '    print("Để mèo ngủ")'],
        distractors: ['if doi = "co":'],
      },
      {
        title: 'Đèn giao thông', goal: 'Đèn "xanh" thì in "Đi thôi", đèn "vang" thì in "Đi chậm lại", màu khác thì in "Dừng lại".',
        lines: ['den = input("Màu đèn: ")', 'if den == "xanh":', '    print("Đi thôi")', 'elif den == "vang":', '    print("Đi chậm lại")', 'else:', '    print("Dừng lại")'],
        distractors: ['else den == "do":'],
      },
      {
        title: 'Phá kỷ lục', goal: 'Hỏi điểm. Trên 500 điểm thì in "Kỷ lục mới!". Sau đó, dù bao nhiêu điểm cũng in "Trò chơi kết thúc".',
        lines: ['diem = int(input("Điểm của em: "))', 'if diem > 500:', '    print("Kỷ lục mới!")', 'print("Trò chơi kết thúc")'],
        distractors: ['if diem > 500', '    print("Trò chơi kết thúc")'],
      },
      {
        title: 'Vé vào đội bóng', goal: 'Hỏi tuổi trước, hỏi số lần tâng bóng sau. Từ 10 tuổi và tâng được từ 20 lần thì in "Vào đội", còn lại in "Tập thêm nhé".',
        lines: ['tuoi = int(input("Tuổi: "))', 'tang = int(input("Số lần tâng bóng: "))', 'if tuoi >= 10 and tang >= 20:', '    print("Vào đội")', 'else:', '    print("Tập thêm nhé")'],
        distractors: ['if tuoi >= 10 or tang >= 20:'],
      },
      {
        title: 'Hạ cánh an toàn', goal: 'Hỏi tốc độ tàu. Trên 100 thì in "Quá nhanh", từ 51 đến 100 thì in "Giảm thêm chút", từ 50 trở xuống thì in "Hạ cánh".',
        lines: ['toc_do = int(input("Tốc độ tàu: "))', 'if toc_do > 100:', '    print("Quá nhanh")', 'elif toc_do > 50:', '    print("Giảm thêm chút")', 'else:', '    print("Hạ cánh")'],
        distractors: ['toc_do = input("Tốc độ tàu: ")'],
      },
    ],
    bugs: [
      {
        title: 'Máy báo pin', code: ['pin = 12', 'if pin < 20', '    print("Sạc pin ngay")', 'else:', '    print("Pin còn khoẻ")'], bugLine: 1,
        error: "SyntaxError: expected ':'",
        fixes: ['if pin < 20;', 'if pin < 20:', 'if: pin < 20'], answer: 1,
        why: 'Cuối dòng if phải có dấu hai chấm để báo rằng khối lệnh bên trong bắt đầu.',
      },
      {
        title: 'Khen bạn chăm chỉ', code: ['so_bai = 6', 'if so_bai >= 5:', 'print("Em chăm quá!")', 'print("Nghỉ một chút nhé")'], bugLine: 2,
        error: "IndentationError: expected an indented block after 'if' statement on line 2",
        fixes: ['    print("Em chăm quá!")', 'print("Em chăm quá!"):', 'else: print("Em chăm quá!")'], answer: 0,
        why: 'Lệnh thuộc về if phải thụt vào 4 dấu cách, nếu không máy không thấy lệnh nào trong if.',
      },
      {
        title: 'Số may mắn', code: ['so = 8', 'if so = 8:', '    print("Số may mắn!")', 'else:', '    print("Thử số khác nhé")'], bugLine: 1,
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        fixes: ['if so => 8:', 'if so != 8:', 'if so == 8:'], answer: 2,
        why: 'Một dấu = là gán giá trị. Muốn hỏi "có bằng 8 không" phải viết hai dấu ==.',
      },
      {
        title: 'Cân hành lý (gõ 25)', code: ['can_nang = input("Hành lý nặng mấy kg? ")', 'if can_nang > 20:', '    print("Nặng quá")', 'else:', '    print("Lên tàu thôi")'], bugLine: 0,
        error: "TypeError: '>' not supported between instances of 'str' and 'int'",
        fixes: ['can_nang = str(input("Hành lý nặng mấy kg? "))', 'can_nang = int(input("Hành lý nặng mấy kg? "))', 'can_nang = int("Hành lý nặng mấy kg? ")'], answer: 1,
        why: 'input() trả về chữ, mà chữ không so lớn bé với số được. Bọc int(...) quanh input() để đổi thành số.',
      },
      {
        title: 'Câu lạc bộ cờ vua', code: ['# Từ 10 tuổi trở lên được vào', 'tuoi = 10', 'if tuoi > 10:', '    print("Mời em vào")', 'else:', '    print("Hẹn em năm sau")'], bugLine: 2,
        error: 'Kết quả sai: bạn 10 tuổi bị báo "Hẹn em năm sau".',
        fixes: ['if tuoi >= 10:', 'if tuoi == 10:', 'if tuoi <= 10:'], answer: 0,
        why: '"Từ 10 tuổi trở lên" tính cả 10 nên cần >=. Viết == thì bạn 11 tuổi lại không vào được.',
      },
      {
        title: 'Phóng tên lửa', code: ['# Chỉ phóng khi đủ cả xăng và trời đẹp', 'xang = 100', 'troi = "bao"', 'if xang >= 80 or troi == "dep":', '    print("Phóng!")', 'else:', '    print("Chờ đã")'], bugLine: 3,
        error: 'Kết quả sai: trời đang bão mà máy vẫn in "Phóng!".',
        fixes: ['if xang >= 80 or troi != "bao":', 'if xang > 80 or troi == "dep":', 'if xang >= 80 and troi == "dep":'], answer: 2,
        why: 'or chỉ cần một điều đúng nên đủ xăng là phóng. Cần cả hai điều cùng đúng thì phải dùng and.',
      },
      {
        title: 'Kết quả vượt ải', code: ['mang = 0', 'if mang > 0:', '    print("Chơi tiếp")', 'else mang == 0:', '    print("Hết mạng")'], bugLine: 3,
        error: "SyntaxError: expected ':'",
        fixes: ['else mang = 0:', 'else:', 'elif mang == 0'], answer: 1,
        why: 'else không đi kèm điều kiện, ngay sau else là dấu hai chấm. Muốn có điều kiện thì dùng elif và vẫn cần dấu hai chấm.',
      },
    ],
    snippets: [
      'if diem >= 8:',
      'elif diem >= 5:',
      'print(7 == 7)',
      'print("Lan" != "lan")',
      'if doan == so_bi_mat:',
      'elif doan > so_bi_mat:',
      'if tuoi >= 10 and cao > 120:',
      'if tuoi < 6 or tuoi > 60:',
      'doan = int(input("Doan so: "))',
      'if nhap.lower() == "co":',
      'if so % 2 == 0:',
      'print("Dung roi! Gioi qua")',
    ],
  },
};

export default lesson;
