import type { LessonContent } from '../../shared/types.ts';

const lesson: LessonContent = {
  id: 10,
  title: 'Asking Gemini with Starter Code',
  tagline: 'Just about 6 lines of code let you ask AI a question. What does each line do?',
  objectives: [
    'Name the 4 parts of starter code: library, API key, question, print the reply',
    'Tell which parts you can change and which parts must stay the same',
    'Send a question and show the reply with output_text',
    'Use input() so users can type their own question',
    'Use try / except to show a friendly error message',
    'Know how to keep an API key safe',
  ],
  cards: [
    { front: 'What are the 4 parts of Gemini starter code?', back: 'Load the library, connect with an API key, ask a question, print the reply.' },
    { front: 'Which line loads the Gemini library?', back: 'The first line of the starter code. Keep it as it is.', code: 'from google import genai' },
    { front: 'What does genai.Client() do?', back: 'It connects to Gemini using the key your teacher set up on the computer. Do not change this line.', code: 'client = genai.Client()' },
    { front: 'Which part of the starter code can you change?', back: 'The question in prompt. Keep the import line, Client(), and model name as they are.', code: 'prompt = "Why do cats like to sleep?"' },
    { front: 'Which command sends a question to Gemini?', back: 'client.interactions.create() gives the model and the question as model and input.', code: 'reply = client.interactions.create(\n    model="gemini-3.8-flash", input=prompt)' },
    { front: 'Where is the text reply?', back: 'In reply.output_text. Use print to show it on the screen.', code: 'print(reply.output_text)' },
    { front: 'Why should you not paste an API key into code or chat?', back: 'An API key is like a house key. Anyone with it can use the service as its owner.' },
    { front: 'What should you do if you see a leaked API key?', back: 'Tell your teacher right away so they can change it. Do not take a picture or send it to anyone.' },
    { front: 'How do try / except help when calling Gemini?', back: 'If something goes wrong, the program moves to except and shows a clear message instead of stopping suddenly.', code: 'try:\n    print(reply.output_text)\nexcept Exception:\n    print("Please try again!")' },
    { front: 'What does error 429 mean?', back: 'Too many requests were sent in a short time. Wait about 1 minute, then try again.' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'Which line correctly loads the Gemini library at the start of the starter code?',
      options: ['import gemini', 'from google import genai', 'from genai import google', 'client = genai.Client()'],
      answer: 1,
      explain: 'Read it as “from google, get genai.” genai.Client() connects, and it only works after the library is loaded.',
    },
    {
      id: 'q02', part: 1, kind: 'match',
      prompt: 'Match each starter code line to what it does.',
      pairs: [
        ['client = genai.Client()', 'Connect to Gemini'],
        ['prompt = "How do fish sleep?"', 'Save a question in a variable'],
        ['client.interactions.create(...)', 'Send a question to the model'],
        ['print(reply.output_text)', 'Show the reply on screen'],
      ],
      explain: 'Starter code goes in this order: connect, prepare a question, send it, then print the reply.',
    },
    {
      id: 'q03', part: 1, kind: 'bool',
      prompt: 'To ask a different question, you must also change the model name "gemini-3.8-flash" in the starter code.',
      answer: false,
      explain: 'You only need to change the question in prompt. Keep the model name as it is. A misspelled name causes an error.',
    },
    {
      id: 'q04', part: 1, kind: 'choice',
      prompt: 'During an online lesson, Khoai sees an API key on the shared screen by accident. What should Khoai do?',
      options: [
        'Take a picture and send it in chat to ask the class',
        'Paste the key into a .py file to use later',
        'Tell the teacher right away so they can change the key',
        'Say nothing because the key was only shown for a few seconds',
      ],
      answer: 2,
      explain: 'Other people can use a key once it is shown, even for a few seconds. Your teacher can change it so the old key stops working.',
    },
    {
      id: 'q05', part: 1, kind: 'output',
      prompt: 'Before sending, the program prints some details to check. Type the 2 lines it prints.',
      code: 'question = "Why?"\nmodel = "gemini-3.8-flash"\nprint("Sending to:", model)\nprint("Characters:", len(question))',
      answer: 'Sending to: gemini-3.8-flash\nCharacters: 4',
      explain: 'len() counts every character, including spaces and the question mark. "Why" has 3 letters, plus 1 question mark, so the total is 4.',
    },
    {
      id: 'q06', part: 1, kind: 'blank',
      prompt: 'Fill in the two blanks: the name to load from google and the part that holds the text reply.',
      code: 'from google import ___\nclient = genai.Client()\nreply = client.interactions.create(\n    model="gemini-3.8-flash", input="What is a rainbow?")\nprint(reply.___)',
      answers: [['genai'], ['output_text']],
      explain: 'We load genai because the next line uses genai.Client(). The reply variable holds the whole reply. .output_text gets just the text.',
    },
    {
      id: 'q07', part: 1, kind: 'bool',
      prompt: 'The API key is set in an environment variable on the computer, so your .py file does not contain it.',
      answer: true,
      explain: 'genai.Client() finds the key set up on the computer. This lets you hand in your .py file without showing the key.',
    },
    {
      id: 'q08', part: 2, kind: 'order',
      prompt: 'Put the lines in order to ask Gemini about cats, then print the reply.',
      lines: [
        'from google import genai',
        'client = genai.Client()',
        'reply = client.interactions.create(',
        '    model="gemini-3.8-flash", input="Why do cats like to sleep?")',
        'print(reply.output_text)',
      ],
      explain: 'Each line needs something from the line before it: genai lets you make a client, the client lets you send, and the reply lets you print.',
    },
    {
      id: 'q09', part: 2, kind: 'output',
      prompt: 'This pretend function always says the internet is down. Type the 2 lines it prints.',
      code: 'def ask_gemini(question):\n    raise ConnectionError("no internet")\ntry:\n    print(ask_gemini("Why is there wind?"))\n    print("Sent")\nexcept Exception:\n    print("Please try again")\nprint("Goodbye")',
      answer: 'Please try again\nGoodbye',
      explain: 'The error happens on the first line in try, so the program skips "Sent" and goes to except. The last line is outside try / except, so it still runs.',
    },
    {
      id: 'q10', part: 2, kind: 'choice',
      prompt: 'A bubble tea shop wants customers to type a question for Gemini. Which line can replace the fixed prompt line?',
      options: [
        'prompt = input("What do you want to ask? ")',
        'prompt = "input(What do you want to ask?)"',
        'input = prompt("What do you want to ask? ")',
        'print(input("What do you want to ask? "))',
      ],
      answer: 0,
      explain: 'input() asks the user, and = saves what they type in prompt to send it. If input is inside quotes, it is only text, not a command.',
    },
    {
      id: 'q11', part: 2, kind: 'blank',
      prompt: 'Fill in the two missing words so the program tries to send a question and catches common errors, like in the starter code.',
      code: '___:\n    reply = client.interactions.create(\n        model="gemini-3.8-flash", input=prompt)\n    print(reply.output_text)\nexcept ___:\n    print("Oops, Gemini could not connect!")',
      answers: [['try'], ['Exception']],
      explain: 'try is where the program attempts to do something. except Exception catches most errors, like a lost connection or a key problem, and shows a clear message.',
    },
    {
      id: 'q12', part: 2, kind: 'choice',
      prompt: 'The computer has the library and key set up. Bap runs this code. There is no error, but no reply appears. Why?',
      code: 'from google import genai\nclient = genai.Client()\nprompt = "Name 2 swimming birds."\nreply = client.interactions.create(\n    model="gemini-3.8-flash", input=prompt)',
      options: [
        'You must paste the API key into Client()',
        'You must rename prompt to question',
        'You must put input=prompt before model=...',
        'The code is missing print(reply.output_text)',
      ],
      answer: 3,
      explain: 'The reply is already in the reply variable, but the computer only shows it on screen when there is a print command.',
    },
    {
      id: 'q13', part: 2, kind: 'match',
      prompt: 'The program has a problem. Match each message to the right fix.',
      pairs: [
        ['ModuleNotFoundError', 'Ask your teacher to install google-genai'],
        ['ConnectionError', 'Check the internet, then run again'],
        ['Error 401 / 403', 'Ask your teacher to check the API key'],
        ['Error 429', 'Wait about 1 minute, then try again'],
      ],
      explain: 'Read the error name to find the cause: missing library, no internet, a key problem, or too many requests. Never paste the key into your code.',
    },
    {
      id: 'q14', part: 2, kind: 'output',
      prompt: 'To test without the internet, we can replace Gemini with a pretend function. Type the 2 lines it prints.',
      code: 'def ask_gemini(question):\n    return "AI: " + question\nquestions = ["Hello", "Clouds"]\nfor i in range(len(questions)):\n    print(i + 1, ask_gemini(questions[i]))',
      answer: '1 AI: Hello\n2 AI: Clouds',
      explain: 'i is 0, then 1, so i + 1 prints 1, then 2. Each time, the pretend function gets a question from the list and adds "AI: " before it.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'python',
      title: 'The Explain Station',
      story: 'The space station needs a program that explains any topic to young astronauts. Here you use simulated Gemini. It is not real AI. It repeats the text you send so you can check that your request went through. You do not need an API key. Never paste a key into your lesson.',
      steps: [
        'Keep the import line, genai.Client() line, and model name "gemini-3.8-flash" as they are.',
        'Use input() once to ask for a topic. Save it in a variable named topic.',
        'Build prompt in this exact pattern: Explain <topic> in 2 sentences for a 5th grade student. For example, if you enter rainbow, prompt is "Explain rainbow in 2 sentences for a 5th grade student."',
        'Send prompt with client.interactions.create().',
        'Print the reply with reply.output_text.',
      ],
      hints: [
        'Join strings with +. Remember a space after "Explain" and before "in".',
        'prompt = "Explain " + topic + " in 2 sentences for a 5th grade student."',
        'The last line is print(...). Inside it, use the text part of reply.',
      ],
      starter: `from google import genai       # DO NOT CHANGE
client = genai.Client()       # DO NOT CHANGE, do not paste a key here

# CHANGE: ask the user for a topic with input()
topic = "rainbow"

# CHANGE: join topic into prompt using the pattern in the instructions
prompt = "Explain"

reply = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)

# Write a command here to print the reply
`,
      tests: [
        { name: 'Explain the topic rainbow', inputs: ['rainbow'], expect: ['[Simulated Gemini] You asked: Explain rainbow in 2 sentences for a 5th grade student.'], mustUse: ['interactions\\.create', 'output_text', 'gemini-3\\.8-flash'] },
        { name: 'Switch to the topic volcano', inputs: ['volcano'], expect: ['[Simulated Gemini] You asked: Explain volcano in 2 sentences for a 5th grade student.'] },
        { name: 'Join a longer topic correctly', inputs: ['why fish can breathe underwater'], expect: ['[Simulated Gemini] You asked: Explain why fish can breathe underwater in 2 sentences for a 5th grade student.'] },
        { name: 'Keep the API key out of code', inputs: ['comet'], expect: ['[Simulated Gemini] You asked: Explain comet in 2 sentences for a 5th grade student.'], forbid: ['api_key'] },
      ],
      sample: {
        inputs: ['rainbow'],
        output: 'Which topic would you like to learn about? rainbow\n[Simulated Gemini] You asked: Explain rainbow in 2 sentences for a 5th grade student.',
      },
      solution: `from google import genai
client = genai.Client()

topic = input("Which topic would you like to learn about? ")
prompt = "Explain " + topic + " in 2 sentences for a 5th grade student."

reply = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)
print(reply.output_text)
`,
    },
    {
      id: 2, kind: 'python',
      title: 'An Assistant That Never Crashes',
      story: 'The science club needs an assistant to take 2 questions in a row. Someone may press Enter before typing anything. The assistant should give a kind reminder, then keep going. This lesson uses simulated Gemini. It repeats each question and reports an error if the question is blank. You do not need an API key, and you must not put one in your code.',
      steps: [
        'Start a counter at 0, then use a for loop to ask exactly 2 times. Use input() once each time to get a question.',
        'Inside try: send the full question to "gemini-3.8-flash", print reply.output_text, then add 1 to the counter.',
        'Inside except: print a message with the exact words Oops, could not send! You can add more helpful words after them.',
        'After the loop, print: Questions answered: <number>. For example: Questions answered: 1',
        'Make it your own: name the assistant, add a hello, or say goodbye.',
      ],
      hints: [
        'For 2 turns, use for i in range(2): and indent every line inside it.',
        'Put the counter increase at the end of try. If sending fails, the program skips that line and does not count the question.',
        'The line that prints the total goes outside the loop, so do not indent it.',
      ],
      starter: `from google import genai       # DO NOT CHANGE
client = genai.Client()       # DO NOT CHANGE, do not paste a key here

# You can change this hello message
print("Hello, I am the Owl Assistant!")

count = 0
# Add a loop to ask 2 times
prompt = input("What do you want to ask? ")

# Put the send and print steps inside try. Add except with a friendly error message.
reply = client.interactions.create(
    model="gemini-3.8-flash", input=prompt)
print(reply.output_text)

# Print the number of questions answered
`,
      tests: [
        { name: 'Answer both questions', inputs: ['Why does rain fall?', 'Are dolphins fish?'], expect: ['[Simulated Gemini] You asked: Why does rain fall?', '[Simulated Gemini] You asked: Are dolphins fish?', 'Questions answered: 2'], mustUse: ['\\btry\\s*:', '\\bexcept\\b', '\\bfor\\b', 'interactions\\.create', 'gemini-3\\.8-flash'] },
        { name: 'First question is blank, still answer the next one', inputs: ['', 'Does the Moon have wind?'], expect: ['Oops, could not send!', '[Simulated Gemini] You asked: Does the Moon have wind?', 'Questions answered: 1'] },
        { name: 'Second question is blank, show a kind error', inputs: ['Why do leaves fall?', ''], expect: ['[Simulated Gemini] You asked: Why do leaves fall?', 'Oops, could not send!', 'Questions answered: 1'] },
        { name: 'Both questions are blank, no API key in code', inputs: ['', ''], expect: ['Oops, could not send!', 'Oops, could not send!', 'Questions answered: 0'], forbid: ['api_key'] },
      ],
      sample: {
        inputs: ['', 'Why does rain fall?'],
        output: 'Hello, I am the Owl Assistant!\nWhat do you want to ask? \nOops, could not send! Please check your question.\nWhat do you want to ask? Why does rain fall?\n[Simulated Gemini] You asked: Why does rain fall?\nQuestions answered: 1',
      },
      solution: `from google import genai
client = genai.Client()

print("Hello, I am the Owl Assistant!")
count = 0
for i in range(2):
    prompt = input("What do you want to ask? ")
    try:
        reply = client.interactions.create(
            model="gemini-3.8-flash", input=prompt)
        print(reply.output_text)
        count = count + 1
    except Exception:
        print("Oops, could not send! Please check your question.")
print("Questions answered:", count)
`,
    },
  ],
  games: ['assemble', 'gates', 'typing', 'boss'],
  gameData: {
    shots: [
      { q: 'Fill in the missing word: from ___ import genai', correct: 'google', wrong: ['gemini', 'client', 'python'] },
      { q: 'Which command connects to Gemini?', correct: 'genai.Client()', wrong: ['genai.input()', 'genai.print()', 'client.genai()'] },
      { q: 'Which part holds the text reply?', correct: '.output_text', wrong: ['.input_text', '.print_text', '.model'] },
      { q: 'Which part of the starter code can you change?', correct: 'Question text', wrong: ['Model name', 'Import line', 'genai.Client()'] },
      { q: 'What model name does the starter code use?', correct: 'gemini-3.8-flash', wrong: ['google-genai', 'gemini-client', 'genai-prompt'] },
      { q: 'In create(...), which part gets the question?', correct: 'input=', wrong: ['model=', 'print=', 'client='] },
      { q: 'Who keeps and sets up the API key on the computer?', correct: 'Your teacher', wrong: ['Each student', 'Class monitor', 'Group chat'] },
      { q: 'Where is the API key stored?', correct: 'Environment var', wrong: ['In the .py file', 'In the chat box', 'In prompt'] },
      { q: 'If your API key leaks, what should you do first?', correct: 'Tell your teacher', wrong: ['Delete the file', 'Send it to a friend', 'Run the code again'] },
      { q: 'What does error 429 mean?', correct: 'Too many requests', wrong: ['Missing library', 'Wrong variable', 'No print command'] },
      { q: 'Which command lets users type a question?', correct: 'input()', wrong: ['print()', 'len()', 'append()'] },
      { q: 'Which block runs when try has an error?', correct: 'except', wrong: ['else', 'for', 'def'] },
      { q: 'What is the library package name for pip?', correct: 'google-genai', wrong: ['gemini-flash', 'google-client', 'genai-python'] },
      { q: 'What does No module named \'google\' mean?', correct: 'Library not installed', wrong: ['No internet', 'Wrong API key', 'Blank question'] },
      { q: 'With a ConnectionError, what should you check first?', correct: 'Wi-Fi connection', wrong: ['Brackets', 'Question length', 'Variable name'] },
      { q: 'Which command sends the question?', correct: 'interactions.create()', wrong: ['output_text', 'genai.Client()', 'print(prompt)'] },
    ],
    gates: [
      { statement: 'from google import genai loads the library.', truth: true, why: 'The later lines need the genai library to work.' },
      { statement: 'Paste the API key into code to make handing it in easy.', truth: false, why: 'Anyone who opens the file can see the key. Keep it outside your code.' },
      { statement: 'An API key is like a house key.', truth: true, why: 'Anyone with the key can use the service, so keep it secret.' },
      { statement: 'Sending your API key to a close friend is safe.', truth: false, why: 'A key can be shared again after you send it. Do not send it to anyone.' },
      { statement: 'Changing the text in prompt changes the question.', truth: true, why: 'prompt holds the question that will be sent. This is the part you can change.' },
      { statement: 'Gemini always gives the exact same reply to the same question.', truth: false, why: 'The reply can be different each time you run the program.' },
      { statement: 'reply.output_text is the text part of the answer.', truth: true, why: 'output means what comes out, and text means words.' },
      { statement: 'Without print, the reply appears on its own when you run a .py file.', truth: false, why: 'The reply is only in a variable. Use print to show it.' },
      { statement: 'You must create a client before sending a question.', truth: true, why: 'The send command is client.interactions.create(), so you need a client first.' },
      { statement: 'except always runs, even when try has no error.', truth: false, why: 'except runs only when a matching error happens in try.' },
      { statement: 'If the library is missing, ask your teacher to install it.', truth: true, why: 'The starter code needs the google-genai package on the computer.' },
      { statement: 'If you get error 429, keep clicking Run to clear it faster.', truth: false, why: '429 means too many requests were sent. Wait about 1 minute.' },
      { statement: 'With input(), you can ask a different question each time you run the program.', truth: true, why: 'The user can type a new question without changing the code.' },
      { statement: 'For error 401 / 403, fix it by typing the key into Client().', truth: false, why: 'This is an API key error. Tell your teacher. Do not paste the key.' },
      { statement: 'Turn off screen sharing when your teacher opens the API key.', truth: true, why: 'Someone watching the screen could take a picture of the key.' },
      { statement: 'The model name in model=... is a part you can change.', truth: false, why: 'Keep the model name as it is. Change only the question.' },
    ],
    pairs: [
      { a: 'from google import genai', b: 'Load the library' },
      { a: 'genai.Client()', b: 'Connect to Gemini' },
      { a: 'interactions.create()', b: 'Send the question' },
      { a: '.output_text', b: 'Text reply' },
      { a: 'gemini-3.8-flash', b: 'Model name' },
      { a: 'google-genai', b: 'package to pip install' },
      { a: 'input("Ask? ")', b: 'User types a question' },
      { a: 'except Exception:', b: 'Handle an error here' },
      { a: 'ConnectionError', b: 'Internet problem' },
      { a: 'Error 429', b: 'Too many requests' },
      { a: 'Error 401 / 403', b: 'API key problem' },
    ],
    puzzles: [
      {
        title: 'Ask about dolphins',
        goal: 'Load the library, create a client, ask about dolphins, then print the reply.',
        lines: ['from google import genai', 'client = genai.Client()', 'reply = client.interactions.create(', '    model="gemini-3.8-flash", input="How do dolphins breathe?")', 'print(reply.output_text)'],
        distractors: ['from gemini import genai', 'print(client.output_text)'],
      },
      {
        title: 'Let a customer ask',
        goal: 'A client is ready. Ask the customer one question, send it to Gemini, then print the reply.',
        lines: ['prompt = input("What do you want to ask? ")', 'reply = client.interactions.create(', '    model="gemini-3.8-flash", input=prompt)', 'print(reply.output_text)'],
        distractors: ['input = prompt("What do you want to ask? ")', 'print(prompt.output_text)'],
      },
      {
        title: 'Check the library',
        goal: 'Try to load the library. If it loads, print "Ready". If it is missing, print "Ask your teacher to install it".',
        lines: ['try:', '    from google import genai', '    print("Ready")', 'except ModuleNotFoundError:', '    print("Ask your teacher to install it")'],
        distractors: ['    import google-genai'],
      },
      {
        title: 'Three questions, one loop',
        goal: 'A client is ready. Make a question list, send each question in turn, and print its reply right away.',
        lines: ['questions = ["What is a shooting star?", "Where does wind come from?", "Why is the sea salty?"]', 'for question in questions:', '    reply = client.interactions.create(', '        model="gemini-3.8-flash", input=question)', '    print(reply.output_text)'],
        distractors: ['        model="gemini-3.8-flash", input=questions[3])'],
      },
      {
        title: 'Show a kind error',
        goal: 'A client and prompt are ready. Try to send and print the reply. If there is an error, print "Please try again". Always print "See you soon" at the end.',
        lines: ['try:', '    reply = client.interactions.create(', '        model="gemini-3.8-flash", input=prompt)', '    print(reply.output_text)', 'except Exception:', '    print("Please try again")', 'print("See you soon")'],
        distractors: ['except Exception'],
      },
    ],
    bugs: [
      {
        title: 'Wrong library import',
        code: ['from gemini import genai', 'client = genai.Client()', 'print("Connected")'],
        bugLine: 0,
        error: "ModuleNotFoundError: No module named 'gemini'",
        fixes: ['import genai from google', 'from google import genai', 'from genai import gemini'],
        answer: 1,
        why: 'genai is inside google. There is no library called gemini. In Python, write from first, then import.',
      },
      {
        title: 'Where did the reply go?',
        code: ['from google import genai', 'client = genai.Client()', 'reply = client.interactions.create(', '    model="gemini-3.8-flash", input="Name 2 flowers.")', 'print(reply.output_txt)'],
        bugLine: 4,
        error: "AttributeError: ... object has no attribute 'output_txt'",
        fixes: ['print(reply.output_text)', 'print(reply.text_output)', 'print(output_text.reply)'],
        answer: 0,
        why: 'The text part of the reply is called output_text. If one letter is missing, the computer will not know it.',
      },
      {
        title: 'A variable no one made',
        code: ['from google import genai', 'client = genai.Client()', 'prompt = "Why are there tides?"', 'reply = client.interactions.create(', '    model="gemini-3.8-flash", input=question)', 'print(reply.output_text)'],
        bugLine: 4,
        error: "NameError: name 'question' is not defined",
        fixes: ['    model="gemini-3.8-flash", input="prompt")', '    model="gemini-3.8-flash", input=question_text)', '    model="gemini-3.8-flash", input=prompt)'],
        answer: 2,
        why: 'The question is saved in prompt. If you write "prompt" in quotes, the computer sends the word prompt itself.',
      },
      {
        title: 'Something is missing after try',
        code: ['try', '    from google import genai', '    print("The library is ready")', 'except ModuleNotFoundError:', '    print("The library is not installed")'],
        bugLine: 0,
        error: "SyntaxError: expected ':'",
        fixes: ['try()', 'try:', 'try ='],
        answer: 1,
        why: 'A line that starts a code block, like try, for, if, or def, ends with a colon.',
      },
      {
        title: 'Sends without asking',
        code: ['from google import genai', 'client = genai.Client()', 'prompt = "input(What do you want to ask?)"', 'reply = client.interactions.create(', '    model="gemini-3.8-flash", input=prompt)', 'print(reply.output_text)'],
        bugLine: 2,
        error: 'Wrong result: the program does not wait for the user to type. It sends the text "input(What do you want to ask?)" right away.',
        fixes: ['prompt = input(What do you want to ask?)', 'prompt = print("What do you want to ask? ")', 'prompt = input("What do you want to ask? ")'],
        answer: 2,
        why: 'input() must be outside the quotes to work as a command. Only the message inside needs quotes.',
      },
      {
        title: 'Past the end of the list',
        code: ['def ask_gemini(question):', '    return "(reply: " + question + ")"', 'questions = ["Why is there thunder?", "How do bees make honey?"]', 'for i in range(len(questions)):', '    print(ask_gemini(questions[i + 1]))'],
        bugLine: 4,
        error: 'IndexError: list index out of range',
        fixes: ['    print(ask_gemini(questions[i]))', '    print(ask_gemini(questions[2]))', '    print(ask_gemini(questions(i)))'],
        answer: 0,
        why: 'i is 0, then 1, which is just right for two questions. Using i + 1 skips the first question and goes past the last one.',
      },
      {
        title: 'Print line is outside try',
        code: ['from google import genai', 'client = genai.Client()', 'try:', '    reply = client.interactions.create(', '        model="gemini-3.8-flash", input="Do jellyfish have brains?")', 'print(reply.output_text)', 'except Exception:', '    print("Check the internet, then try again")'],
        bugLine: 5,
        error: "SyntaxError: expected 'except' or 'finally' block",
        fixes: ['    print(reply.output_text)', 'print(reply)', '    print(reply.output_text'],
        answer: 0,
        why: 'Indent the print line so it is inside try. After the try block, the computer needs to see except right away.',
      },
    ],
    snippets: [
      'from google import genai',
      'client = genai.Client()',
      'prompt = "Why is the sky blue?"',
      'prompt = input("What do you want to ask? ")',
      'reply = client.interactions.create(',
      'model="gemini-3.8-flash", input=prompt)',
      'print(reply.output_text)',
      'except Exception:',
      'except ModuleNotFoundError:',
      'print("Please try again!")',
      'for question in questions:',
      'def ask_gemini(question):',
      'print("Length:", len(prompt))',
    ],
  },
};

export default lesson;
