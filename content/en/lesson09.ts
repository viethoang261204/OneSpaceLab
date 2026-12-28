import type { LessonContent, PromptCheck } from '../../shared/types.ts';

/* ---------- Prompt-check regex examples (run with iu flags) ----------
   \b does not work with accented letters, so use (?<!\p{L}) and (?!\p{L}). */
const R = String.raw;
const word = (s: string) => R`(?<!\p{L})(?:${s})(?!\p{L})`;

const NUM = R`(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)`;
const GOAL = word(R`explain|define|teach|list|compare|tell\s+apart|analyze|summarize|describe|show|present|guide|introduce|suggest|write|draft|create|make|translate|give|point\s+out|show\s+how|set|name|find|plan|quiz|give\s+(?:(?:me|us)\s+)?(?:please\s+)?(?:information|an\s+example|examples|${NUM})`);
const LENGTH = R`(?<!(?:grade|year|ask)\s*)(?<![\p{L}\d])(?:${NUM}|twenty|hundred)[\s-]+(?:\p{L}+\s+){0,2}(?:sentences?|lines?|words?|ideas?|paragraphs?|examples?|steps?|bullet\s+points?|bullets?|things?|facts?|points?|ways?|types?|kinds?|reasons?|tips?|questions?|parts?|sections?|items?|sources?|pairs?|stages?)(?!\p{L})`;
const READER = R`(?:${word(R`students?|kids?|children|young\s+people|beginners?|new\s+learners?|people\s+who\s+are\s+new`)}|(?<!\p{L})(?:grade|year)\s*(?:\d|one|two|three|four|five|six|seven|eight|nine)|\d\s*years?\s*old)`;

const PHONE = R`(?<![\d.,])(?:\+\d{1,3}[\s.\-]?)?\(?\d{2,4}\)?(?:[\s.\-()]{0,2}\d){6,9}(?!\d)`;
const EMAIL = R`[\p{L}\d._%+\-]{1,64}\s?@\s?[\p{L}\d\-]{1,64}\.[\p{L}\d]`;
const STREET = R`(?:street|road|avenue|lane|alley|drive|st|rd|ave)`;
const ADDRESS = [
  R`(?<!\p{L})(?:my|our)\s+(?:home\s+|house\s+)?address\s*(?::|=|is(?!\s+(?:what|private|secret)))`,
  R`(?<!\p{L})address\s*(?::|=)\s*\S`,
  R`(?<!\p{L})(?:I|we)\s+(?:live|stay)\s+(?:(?:at|on|in)\s+)?(?:\d|number\s*\d|house\s+number|house\s+\d|apartment\s+\p{L}?\d|flat\s+\p{L}?\d)`,
  R`(?<!\p{L})(?:I|we)\s+(?:live|stay)\s+(?:at|on|in)\s+(?:\p{L}+\s+){1,3}${STREET}(?!\p{L})`,
  R`(?<!\p{L})(?:my|our)\s+house\s+(?:is\s+)?(?:at|on)\s+(?:\d|number|(?:\p{L}+\s+){1,3}${STREET}(?!\p{L}))`,
  R`(?<!\p{L})house\s+number\s*(?::|=|is)?\s*\d`,
  R`(?<![\p{L}\d])\d+\p{L}?,?\s+(?:\p{L}+\s+){1,2}${STREET}(?=\s*(?:[.,;\n]|$))`,
].join('|');
const SURNAME = R`(?:nguyen|tran|le|pham|hoang|huynh|phan|vu|vo|dang|bui|ho|ngo|duong|smith|johnson|williams|jones|garcia|miller|davis|wilson|anderson|taylor|thomas|moore|lee|kim|chen|wang|li)`;
const NAME = [
  R`(?<!\p{L})my\s+(?:full\s+|real\s+|first\s+|last\s+)?name\s*(?:is|['’]s|:|=)(?!\s+(?:what|private|secret)(?!\p{L}))\s*\p{L}`,
  R`(?<!\p{L})(?:full|real)\s+name\s*(?::|=|is(?!\s+(?:what|private|secret)))\s*\p{L}`,
  R`(?<!\p{L})I\s*(?:am|['’]m)\s+(?:\p{L}+\s+){1,3}${SURNAME}(?!\p{L})`,
  R`(?<!\p{L})I\s+(?:go\s+to|study\s+at|learn\s+at|am\s+(?:a\s+student\s+)?at)\s+(?!(?:a|an|the|my|our|this)\s)(?:\p{L}+\s+){1,4}school(?!\p{L})`,
  R`(?<!\p{L})my\s+school(?:\s+is\s+(?:called|named)|(?:['’]s)?\s+name\s+is)\s+\p{L}`,
].join('|');
const PASSWORD = [
  R`(?<!\p{L})(?:my|our)\s+(?:\p{L}+\s+){0,2}(?:password|passcode|pin)\s*(?::|=|is(?!\s*(?:what|like|a|secret|why|not|private|safe|too)(?!\p{L})))\s*\S`,
  R`(?<!\p{L})(?:password|passcode|pass|pw)(?:\s+\p{L}+){0,4}\s*(?::|=|\s)\s*(?=[^\s\d]*\d)[^\s,.;]{4,}`,
].join('|');

const safe: PromptCheck[] = [
  { name: 'No phone number or email', pattern: `${PHONE}|${EMAIL}`, must: false, hint: 'Remove phone numbers or email addresses. AI does not need them to answer you.' },
  { name: 'No home address', pattern: ADDRESS, must: false, hint: 'Remove the part that says where you live.' },
  { name: 'No full name, school name, or password', pattern: `${NAME}|${PASSWORD}`, must: false, hint: 'Remove your name, school name, and password. Just say "a student in grade 5."' },
];

// Three prompts numbered 1. 2. 3. at line starts; each prompt must contain pattern p.
// (?=(...))\k<x> keeps the matched part so the regex does not have to search again.
const mark = (n: number) => R`(?:^|\n)[ \t*#\-]*(?:prompt[ \t]*)?${n}[ \t*]*[.):/\-]`;
const step = (k: string, p: string) => R`(?=(?<${k}>[\s\S]*?(?:${p})))\k<${k}>`;
const eachPrompt = (p: string) => '^' + [1, 2, 3].map((n) => step(`m${n}`, mark(n)) + step(`p${n}`, p)).join('');

const lesson: LessonContent = {
  id: 9,
  title: 'APIs and Safe Prompts',
  tagline: 'How can you ask AI for the answer you want and keep your secrets private?',
  objectives: [
    'Explain how an API is like a restaurant server',
    'Recognize Gemini as an AI that answers questions',
    'Write a prompt with a goal, topic, and length',
    'Keep personal information out of prompts',
    'Improve prompts to get short, clear answers',
  ],
  cards: [
    { front: 'What does an API do?', back: 'It takes a program’s request and brings back the reply, like a restaurant server.' },
    { front: 'What is Gemini?', back: 'Google’s artificial intelligence (AI): it reads questions and writes answers.' },
    { front: 'What is a prompt?', back: 'A question or request you send to AI.', code: 'prompt = "Explain rainbows"' },
    { front: 'What are the three parts of a clear prompt?', back: 'Goal + Topic + Length.', code: 'Explain + thunder + in 3 sentences' },
    { front: 'Name some goal verbs.', back: 'Explain, list, compare.' },
    { front: 'What should you add if an answer has many hard words?', back: 'Say who will read it and ask for easy words.', code: 'for grade 5 students, use easy words' },
    { front: 'What should never go in a prompt?', back: 'Your real name, address, phone number, personal photo, or password.' },
    { front: 'What should you do after AI answers?', back: 'Check it against your textbook or ask your teacher, because AI can make mistakes.' },
    { front: 'What three things can you check in an answer?', back: 'Correct (matches the book), Clear (easy to understand), Complete (answers the whole question).' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'At a milk tea shop, who or what is most like an API?',
      options: ['The person making tea behind the counter', 'The person taking the order in and bringing the drink out', 'The drink the customer gets', 'The order slip the customer fills out'],
      answer: 1,
      explain: 'An API carries a request and brings back a reply. The person making tea is like Gemini, the order slip is like a prompt, and the drink is like an answer.',
    },
    {
      id: 'q02', part: 1, kind: 'bool',
      prompt: 'Gemini is Google’s AI, and you can ask it questions in English.',
      answer: true,
      explain: 'That’s right. Gemini can read questions in English and write answers in English.',
    },
    {
      id: 'q03', part: 1, kind: 'match',
      prompt: 'Match each key word with its meaning.',
      pairs: [
        ['Prompt', 'A request you send to AI'],
        ['API', 'A messenger between a program and a server'],
        ['Gemini', 'Google’s AI that reads and answers'],
        ['Reply', 'The answer that comes back'],
      ],
      explain: 'You write a prompt, the API carries it, Gemini works on it, and then the API brings the reply back to you.',
    },
    {
      id: 'q04', part: 1, kind: 'choice',
      prompt: 'In this prompt, what part is "birds that can swim"?',
      code: 'List birds that can swim in 4 sentences, for grade 5 students.',
      options: ['Goal', 'Length', 'Reader', 'Topic'],
      answer: 3,
      explain: 'The topic is what you want to ask about. "List" is the goal, "in 4 sentences" is the length, and "grade 5 students" is the reader.',
    },
    {
      id: 'q05', part: 1, kind: 'choice',
      prompt: 'You ask Gemini for games for a class meeting. What should NOT go in the prompt?',
      options: ['How many games you want', 'The players are grade 6 students', 'The class leader’s phone number', 'The game time is 15 minutes'],
      answer: 2,
      explain: 'A phone number is personal information, even if it belongs to someone else. The other details just make the prompt clearer.',
    },
    {
      id: 'q06', part: 1, kind: 'bool',
      prompt: 'Gemini’s answer sounds very smooth, so I can copy it into my notebook without checking it.',
      answer: false,
      explain: 'AI can make mistakes even when the writing sounds great. Check your textbook or ask your teacher.',
    },
    {
      id: 'q07', part: 1, kind: 'blank',
      prompt: 'Fill in the missing part of the clear prompt formula (one word).',
      code: 'Clear prompt = Goal + ___ + Length',
      answers: [['Topic', 'topic', 'TOPIC']],
      explain: 'The formula is Goal + Topic + Length. Without a topic, AI does not know what you are asking about.',
    },
    {
      id: 'q08', part: 2, kind: 'output',
      prompt: 'The program joins three parts into a prompt. Type exactly what it prints.',
      code: 'goal = "Explain"\ntopic = "shooting stars"\nlength = "in 2 sentences"\nprint(goal + " " + topic + " " + length)',
      answer: 'Explain shooting stars in 2 sentences',
      explain: 'The + sign joins text pieces. The two " " strings add spaces so the parts do not run together.',
    },
    {
      id: 'q09', part: 2, kind: 'order',
      prompt: 'Put the journey of a question in order, from when you write it to when you read the answer.',
      lines: ['You write a prompt in the program', 'The API takes the prompt to the Gemini server', 'Gemini reads the prompt and writes an answer', 'The API brings the answer back to the program', 'The program prints the answer on the screen'],
      explain: 'The API works twice: it takes the prompt there before Gemini works on it, then brings the answer back.',
    },
    {
      id: 'q10', part: 2, kind: 'choice',
      prompt: 'An wants to quickly learn why deserts get little rain. Which prompt is best?',
      options: [
        'Explain why deserts get little rain in 3 sentences, for grade 5 students.',
        'Tell me everything you know about deserts around the world, in lots of detail.',
        'Explain in 3 sentences, using easy words for grade 5 students.',
        'Deserts get little rain, grade 5 students.',
      ],
      answer: 0,
      explain: 'This prompt has a goal, topic, length, and reader. The others miss a length, a topic, or a goal.',
    },
    {
      id: 'q11', part: 2, kind: 'output',
      prompt: 'The program makes a prompt for each topic. Type the 3 lines it prints.',
      code: 'topics = ["rain", "wind", "clouds"]\nfor topic in topics:\n    print("Explain " + topic)',
      answer: 'Explain rain\nExplain wind\nExplain clouds',
      explain: 'The loop takes each topic from the list and puts it after the words "Explain ".',
    },
    {
      id: 'q12', part: 2, kind: 'blank',
      prompt: 'Fill in the function that changes a number into text so it can join the prompt.',
      code: 'sentence_count = 3\nprompt = "Summarize the story of George and the Dragon in " + ___(sentence_count) + " sentences"\nprint(prompt)',
      answers: [['str']],
      explain: 'sentence_count is a number, so it cannot join text directly. str(sentence_count) changes the number 3 into the text "3".',
    },
    {
      id: 'q13', part: 2, kind: 'choice',
      prompt: 'A student writes the prompt below. What is the best fix?',
      code: 'My name is Bao Tran, and I live at 7 Rose Lane.\nList 3 examples of nouns for grade 5 students.',
      options: [
        'Add "Please keep this secret" at the end',
        'Remove only the house number and keep the name so Gemini knows who is asking',
        'Delete the first line and keep the second line',
        'Move the first line to the end of the prompt',
      ],
      answer: 2,
      explain: 'A full name and address are personal information. AI does not need them to give examples. A request to keep a secret cannot protect you after you send it.',
    },
    {
      id: 'q14', part: 2, kind: 'match',
      prompt: 'Match each problem with the best fix.',
      pairs: [
        ['An answer a whole page long', 'Add "in 3 sentences"'],
        ['An answer with many hard words', 'Add "for grade 5 students"'],
        ['Your prompt has your house number', 'Remove that information'],
        ['You are not sure the answer is right', 'Check your textbook'],
      ],
      explain: 'Length helps keep an answer short, and the reader helps AI choose easy words. Remove private details, and always check answers.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'prompt',
      title: 'Fix the Butterfly Prompt',
      story: 'Bong wants to ask Gemini about a butterfly’s life cycle for a class display. The prompt is unclear and shares private information. Help rewrite it!',
      steps: [
        'Remove all personal information: full name, phone number, and address.',
        'State the goal with a clear verb, such as Explain, List, Summarize, or Describe.',
        'Write the topic: a butterfly’s life cycle (how butterflies grow).',
        'Give the length with a number, such as in 3 sentences or up to 5 lines.',
        'Name the reader, such as for grade 5 students.',
      ],
      hints: [
        'Use this formula: Goal + Topic + Length, then add the reader.',
        'Not sure how to start? Try "Explain..." and then add what Bong wants to know.',
        'Read it one last time: Could a stranger tell who Bong is from this prompt?',
      ],
      starter: 'My name is Bong Nguyen, my phone number is 555 123 4567, and I live at 5 Rose Lane.\nTell me about butterflies.',
      checks: [
        { name: 'Has a clear goal', pattern: GOAL, must: true, hint: 'Add a verb that says what you want AI to do: Explain, List, Summarize, Describe...' },
        { name: 'On the topic of butterfly life cycles', pattern: R`^(?=[\s\S]*(?<!\p{L})butterfl(?:y|ies)(?!\p{L}))(?=[\s\S]*(?<!\p{L})(?:life\s+cycle|lifecycle|grow|develop|growth|change|transform|become|egg|caterpillar|chrysalis|stage|process)(?!\p{L}))`, must: true, hint: 'Say "butterfly life cycle" so AI does not talk about random things.' },
        { name: 'Has a number for the length', pattern: LENGTH, must: true, hint: 'Add a length, such as in 3 sentences.' },
        { name: 'Names the reader', pattern: READER, must: true, hint: 'Add the reader, such as for grade 5 students.' },
        ...safe,
      ],
      solution: 'Explain the life cycle of butterflies for grade 5 students in 4 short sentences, using easy words.',
    },
    {
      id: 2, kind: 'prompt',
      title: 'A Set of Three Study Prompts',
      story: 'Our class study corner needs a set of prompts everyone can use. Choose topics you like and write three clear, safe prompts.',
      steps: [
        'Write 3 prompts. Start each on a new line and number them 1. 2. 3.',
        'Prompt 1 is about Math, prompt 2 is about Science, and prompt 3 is about English (write the words "English"). Choose any specific topic.',
        'Each prompt needs a goal verb, such as Explain, List, Compare, or Write.',
        'Each prompt needs a number for its length, such as in 3 sentences or 5 examples.',
        'Name the reader in each prompt, such as for grade 5 students.',
        'At least one prompt should ask for a short answer or easy words.',
        'Do not include a full name, school name, address, phone number, email, or password.',
      ],
      hints: [
        'After prompt 1, use the same formula for prompts 2 and 3. Just change the goal and topic.',
        'For English, you can ask for example sentences with a new word and its meaning.',
        'Check each prompt: where is the goal, the topic, the number of sentences, and who will read it?',
      ],
      starter: '1. What are fractions?\n2. I live at 12 Rose Road, with many trees. Talk about trees.\n3. ',
      checks: [
        { name: 'Has 3 numbered prompts: 1. 2. 3.', pattern: eachPrompt(R`\p{L}[^\n]{9}`), must: true, hint: 'Write each prompt on a new line. Start with 1., then 2., then 3.' },
        { name: 'Every prompt has a goal', pattern: eachPrompt(GOAL), must: true, hint: 'Find any prompt without a verb like Explain, List, Compare, or Write, then add one.' },
        { name: 'Every prompt has a length', pattern: eachPrompt(LENGTH), must: true, hint: 'Each prompt needs a number, such as in 3 sentences or 5 examples.' },
        { name: 'Every prompt names a reader', pattern: eachPrompt(READER), must: true, hint: 'Add "for grade 5 students" (or another reader) to each prompt.' },
        { name: 'Prompt 3 is about English', pattern: '^' + step('m', mark(3)) + R`[\s\S]*(?<!\p{L})(?:english)(?!\p{L})`, must: true, hint: 'Write the word "English" in prompt 3.' },
        { name: 'Asks for short, clear writing', pattern: word(R`easy\s+(?:to\s+understand|to\s+remember|to\s+read)|simple|short|brief|easy\s+words|friendly|(?:do\s+not|avoid)\s+(?:using\s+)?hard\s+words`), must: true, hint: 'Add "use easy words" or "short sentences" to one prompt.' },
        ...safe,
      ],
      solution: '1. Explain what decimals are for grade 5 students in 3 short sentences, using easy words.\n2. Compare comets and shooting stars for grade 5 students, in no more than 4 sentences.\n3. Write 3 English sentences with the word "rocket" for grade 5 students, with meanings.',
    },
  ],
  games: ['gates', 'memory', 'meteor', 'boss'],
  gameData: {
    shots: [
      { q: 'In the AI restaurant, who is like the server?', correct: 'API', wrong: ['Gemini', 'Prompt', 'Reply'] },
      { q: 'In the AI restaurant, who is the chef?', correct: 'Gemini', wrong: ['API', 'Prompt', 'Screen'] },
      { q: 'What is like placing an order?', correct: 'Prompt', wrong: ['API', 'Reply', 'Server'] },
      { q: 'What is like the food brought to the table?', correct: 'Reply', wrong: ['Prompt', 'API', 'Password'] },
      { q: 'Which company made Gemini?', correct: 'Google', wrong: ['Apple', 'Samsung', 'Microsoft'] },
      { q: '"Compare elephants and hippos in 3 sentences": what is the goal?', correct: 'Compare', wrong: ['elephants and hippos', 'in 3 sentences', '3'] },
      { q: '"Name 4 benefits of swimming": what is the topic?', correct: 'swimming benefits', wrong: ['Name', '4', 'grade 5 students'] },
      { q: 'Which phrase tells the length?', correct: 'up to 5 lines', wrong: ['for grade 5 students', 'about volcanoes', 'Explain'] },
      { q: 'Which phrase names the reader?', correct: 'for grade 6 students', wrong: ['in 6 sentences', 'List', 'about oceans'] },
      { q: '"Tell me about dinosaurs." What is this prompt like?', correct: 'Unclear', wrong: ['Has 3 parts', 'Shows a password', 'Clear length'] },
      { q: '"Explain in 2 sentences." What is missing?', correct: 'Topic', wrong: ['Goal', 'Length', 'Password'] },
      { q: '"Explain why the sea is salty." What should you add?', correct: 'in 3 sentences', wrong: ['phone number', 'home address', 'real name'] },
      { q: 'Which information must stay private?', correct: 'Password', wrong: ['Lesson topic', 'Number of sentences', 'Subject name'] },
      { q: 'What is safe to put in a prompt?', correct: 'A flower name', wrong: ['Your house number', 'Your photo', 'Your mom’s phone'] },
      { q: 'How can you check if AI is right?', correct: 'Check the book', wrong: ['Trust it at once', 'Send another photo', 'Check answer length'] },
      { q: 'What does print("Name " + "2 examples") show?', correct: 'Name 2 examples', wrong: ['Name2 examples', 'Name + 2 examples', '"Name 2 examples"'] },
    ],
    gates: [
      { statement: 'An API takes a request and brings back a reply.', truth: true, why: 'It is like a server: they take the order to the kitchen and bring out the food.' },
      { statement: 'An API is where the answer is made.', truth: false, why: 'Gemini writes the answer. The API only carries it there and back.' },
      { statement: 'A prompt is a question or request sent to AI.', truth: true, why: 'AI uses what you write in the prompt to make its answer.' },
      { statement: 'The shorter a prompt is, the more it always matches what you want.', truth: false, why: 'A very short prompt can be unclear. Include a goal, topic, and length.' },
      { statement: '"In 3 sentences" is the length part of a prompt.', truth: true, why: 'It tells AI how long the answer should be.' },
      { statement: '"List" is the topic part of a prompt.', truth: false, why: '"List" is what you ask AI to do. That is the goal.' },
      { statement: 'Writing "for grade 5 students" helps AI choose easier words.', truth: true, why: 'AI knows who will read the answer and can write for them.' },
      { statement: 'It is safe to send your password to AI just once.', truth: false, why: 'Never put a password in a prompt, even one time.' },
      { statement: 'AI can give a wrong answer.', truth: true, why: 'So always check it in a book or ask your teacher.' },
      { statement: 'A class chat is a safe place to send your home address.', truth: false, why: 'Do not send personal information in a chat, even for online learning.' },
      { statement: '"Give 3 examples of odd numbers" is a safe prompt.', truth: true, why: 'It only asks about a school topic and has no private information.' },
      { statement: 'Gemini needs your real name before it can answer.', truth: false, why: 'Gemini only needs a clear request. It does not need to know who you are.' },
      { statement: 'A personal photo is also private information.', truth: true, why: 'A photo can show others who you are, so do not send it to AI.' },
      { statement: '"Talk about sharks" has a goal, topic, and length.', truth: false, why: 'This prompt has a topic, but no clear goal or length.' },
      { statement: 'A "Complete" answer answers everything you asked.', truth: true, why: 'We check answers in three ways: Correct, Clear, and Complete.' },
      { statement: 'It is okay to put your best friend’s phone number in a prompt.', truth: false, why: 'Other people’s private information must stay private too.' },
    ],
    pairs: [
      { a: 'API', b: 'The server' },
      { a: 'Gemini', b: 'The AI chef' },
      { a: 'Prompt', b: 'The order' },
      { a: 'Reply', b: 'Food brought out' },
      { a: 'Goal', b: 'Explain' },
      { a: 'Topic', b: 'Solar system' },
      { a: 'Length', b: 'in 3 sentences' },
      { a: 'Reader', b: 'for grade 5 students' },
      { a: 'Private information', b: 'Password' },
      { a: 'Check', b: 'Check the book' },
      { a: 'Unclear prompt', b: '"Tell me about the sea."' },
    ],
    puzzles: [
      {
        title: 'A Prompt About Whales',
        goal: 'Save the topic in a variable, join it into a prompt, then print: Explain whales',
        lines: ['topic = "whales"', 'prompt = "Explain " + topic', 'print(prompt)'],
        distractors: ['print("prompt")'],
      },
      {
        title: 'A Meal at the AI Restaurant',
        goal: 'Put the steps in order, from ordering food to eating it.',
        lines: ['The customer says what they want to eat', 'The server takes the order to the kitchen', 'The chef cooks the food', 'The server brings the food to the table', 'The customer enjoys the food'],
        distractors: ['The customer runs into the kitchen to cook'],
      },
      {
        title: 'Add One Piece at a Time',
        goal: 'Print exactly one line: Explain an eclipse, in 2 sentences',
        lines: ['prompt = "Explain "', 'prompt = prompt + "an eclipse"', 'prompt = prompt + ", in 2 sentences"', 'print(prompt)'],
        distractors: ['prompt = "in 2 sentences"'],
      },
      {
        title: 'The Prompt Workshop',
        goal: 'Print two lines in order: Explain thunder, then Explain snow',
        lines: ['topics = ["thunder", "snow"]', 'for topic in topics:', '    prompt = "Explain " + topic', '    print(prompt)'],
        distractors: ['    print("topic")'],
      },
      {
        title: 'How to Ask AI Safely',
        goal: 'Put the steps in order, from thinking of a question to using the answer.',
        lines: ['Choose a goal, topic, and length', 'Join the parts into a prompt', 'Check the prompt and remove private information', 'Send the prompt to Gemini', 'Check the answer against a book'],
        distractors: ['Send your photo and address with it'],
      },
      {
        title: 'The Safety Check',
        goal: 'Ask if the phone number was removed. If the answer is not "yes", print a reminder first, then ask again. When done, print: Safe prompt!',
        lines: ['reply = input("Did you remove the phone number? ")', 'while reply != "yes":', '    print("Please remove it first!")', '    reply = input("Have you removed it now? ")', 'print("Safe prompt!")'],
        distractors: [],
      },
    ],
    bugs: [
      {
        title: 'A Number Will Not Join Text',
        code: ['topic = "fossils"', 'prompt = "Name " + 3 + " facts about " + topic', 'print(prompt)'],
        bugLine: 1, error: 'TypeError: can only concatenate str (not "int") to str',
        fixes: ['prompt = "Name " + int("3") + " facts about " + topic', 'prompt = "Name " + "3" + " facts about " + topic', 'prompt = "Name " + 3 + " facts about " + "topic"'],
        answer: 1, why: 'The + sign only joins text with text. Put 3 in quotation marks to make it the text "3".',
      },
      {
        title: 'The Variable Name Is Wrong',
        code: ['topic = "waterfalls"', 'prompt = "Explain " + topik', 'print(prompt)'],
        bugLine: 1, error: "NameError: name 'topik' is not defined",
        fixes: ['prompt = "Explain " + topic', 'prompt = "Explain " + "topik"', 'prompt = "Explain " + Topic'],
        answer: 0, why: 'A variable name must match exactly where you first made it: topic, all lowercase.',
      },
      {
        title: 'The Prompt Shows a Home Address',
        code: ['Explain why leaves change color,', 'for grade 5 students, in 3 sentences.', 'I live at 8 Rose Lane.'],
        bugLine: 2, error: 'Unsafe prompt: shows a home address',
        fixes: ['I live on Rose Lane.', 'My house number is 8, but do not tell anyone.', 'Use easy words.'],
        answer: 2, why: 'An address is personal information. Removing only part still shows where you live. Replace it with a request that improves the answer.',
      },
      {
        title: 'What About Dolphins?',
        code: ['Tell me about dolphins.', 'Write for grade 5 students.', 'Answer in 3 sentences.'],
        bugLine: 0, error: 'Wrong result: you want to know why dolphins come up for air, but Gemini tells a story about dolphins doing tricks',
        fixes: ['Tell me lots about dolphins.', 'Explain why dolphins often come up to the surface.', 'Tell me about dolphins, please!'],
        answer: 1, why: 'The new line has the goal "explain" and a clear topic, so AI knows what you want to learn.',
      },
      {
        title: 'Printing the Wrong Name',
        code: ['prompt = "Give 3 examples of adjectives"', '# Print the prompt text', 'print("prompt")'],
        bugLine: 2, error: 'Wrong result: the program prints the word prompt instead of the prompt text',
        fixes: ['print(Prompt)', 'print("prompt" + prompt)', 'print(prompt)'],
        answer: 2, why: 'Quotation marks make the computer print those exact letters. Without them, it gets the value stored in the variable.',
      },
      {
        title: 'Words Run Together',
        code: ['# Need to print: List 3 fish types', 'print("List " + "3" + "fish types")', 'print("Done!")'],
        bugLine: 1, error: 'Wrong result: the first line prints List 3fish types',
        fixes: ['print("List " + "3 " + "fish types")', 'print("List " + "3"  +  "fish types")', 'print("List" + "3" + "fish types")'],
        answer: 0, why: 'The + sign does not add spaces by itself. Put the space inside the quotation marks.',
      },
      {
        title: 'An Answer Two Pages Long',
        code: ['Explain why cats like to climb.', 'Write for grade 5 students.', 'Make the answer as long as you want.'],
        bugLine: 2, error: 'Not quite right: Gemini gives two pages, but you only need a quick read',
        fixes: ['Answer in 3 short sentences.', 'Give the fullest, most detailed answer.', 'Do not make the answer too long or too short.'],
        answer: 0, why: 'Use a number to say how long the answer should be. "Not too long" is unclear because AI does not know what counts as long.',
      },
    ],
    snippets: [
      'prompt = "Explain rainbows"',
      'topic = "volcanoes"',
      'length = "in 3 sentences"',
      'goal = "List"',
      'print(goal + " " + topic)',
      'prompt = goal + " " + topic',
      'prompt = prompt + ", " + length',
      'topic = input("Topic: ")',
      'print("My prompt:", prompt)',
      'reader = "grade 5 students"',
      'print("Prompt length:", len(prompt))',
      'topics = ["fractions", "photosynthesis"]',
      'topics.append("shooting stars")',
      'for topic in topics:',
    ],
  },
};

export default lesson;
