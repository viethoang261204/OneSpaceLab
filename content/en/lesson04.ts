import type { LessonContent } from '../../shared/types.ts';

const lesson: LessonContent = {
  id: 4,
  title: 'Making Choices with if-else',
  tagline: 'Teach a computer to choose: if this happens, what should it do? Otherwise, what?',
  objectives: [
    'Give an everyday example of "if… then…"',
    'Use comparisons and tell when they give True or False',
    'Write if / elif / else with colons and indentation',
    'Join two conditions with and or or',
    'Program a secret number guessing game',
  ],
  cards: [
    { front: 'How are = and == different?', back: '= puts a value in a variable. == checks if two things are equal.', code: 'score = 5\nprint(score == 5)  # True' },
    { front: 'What does a comparison give us?', back: 'Only True or False.', code: 'print(9 > 4)   # True\nprint(9 != 9)  # False' },
    { front: 'What do >= and <= mean?', back: '>= means greater than or equal to. <= means less than or equal to. If the numbers are equal, both give True.', code: 'print(8 >= 8)  # True\nprint(8 <= 8)  # True' },
    { front: 'What two things should you remember when writing if / else?', back: 'Put a colon at the end of the if and else lines. Indent the commands inside by 4 spaces.', code: 'if battery < 20:\n    print("Time to charge!")\nelse:\n    print("Plenty of battery")' },
    { front: 'When does a line with no indent after an if block run?', back: 'It always runs, whether the condition is True or False. It is outside the if block.', code: 'if score >= 8:\n    print("Great job!")\nprint("See you again")  # always runs' },
    { front: 'What does elif do?', back: 'It checks another case when all the conditions above it are False.', code: 'if number > 10:\n    print("Greater")\nelif number < 10:\n    print("Smaller")\nelse:\n    print("Equal to 10")' },
    { front: 'In what order does if – elif – else run?', back: 'It checks from top to bottom. The first True condition runs its branch, and the other branches are skipped.' },
    { front: 'How are and and or different?', back: 'and is True when both conditions are True. or is True when at least one condition is True.', code: 'print(5 > 3 and 5 > 9)  # False\nprint(5 > 3 or 5 > 9)   # True' },
    { front: 'How can "Meow" and "meow" count as the same?', back: 'Use .lower() to change text to lowercase before comparing. Python treats uppercase and lowercase letters as different.', code: 'print("Meow".lower() == "meow")  # True' },
  ],
  questions: [
    {
      id: 'q01', part: 1, kind: 'choice',
      prompt: 'The variable goals keeps the number of goals your class team scored. Which condition asks, "Did the team score exactly 3 goals?"',
      options: ['goals = 3', 'goals == 3', 'goals != 3', 'goals >= 3'], answer: 1,
      explain: 'Use two equal signs, ==, to compare. One = puts 3 in the variable. With >=, 4 goals would also count as True.',
    },
    {
      id: 'q02', part: 1, kind: 'bool',
      prompt: 'The comparison below prints True.',
      code: 'print("Mimi" == "mimi")', answer: false,
      explain: 'Python sees uppercase M and lowercase m as different letters, so the result is False.',
    },
    {
      id: 'q03', part: 1, kind: 'match',
      prompt: 'Match each sentence to its Python condition.',
      pairs: [
        ['At least 10 stars', 'stars >= 10'],
        ['More than 10 stars', 'stars > 10'],
        ['No more than 10 stars', 'stars <= 10'],
        ['A number of stars not 10', 'stars != 10'],
      ],
      explain: '"At least" and "no more than" include 10, so they use = too. "More than" does not include 10.',
    },
    {
      id: 'q04', part: 1, kind: 'output',
      prompt: 'What does the computer print? Type exactly 3 lines. Check the capital letters.',
      code: 'print(6 > 9)\nprint(8 >= 8)\nprint(5 != 3)', answer: 'False\nTrue\nTrue',
      explain: '6 is not greater than 9, so it is False. 8 equals 8, so >= is True. 5 is not 3, so != gives True.',
    },
    {
      id: 'q05', part: 1, kind: 'blank',
      prompt: 'Fill in the missing symbol and keyword so the computer can choose one of two sentences.',
      code: 'temperature = 35\nif temperature > 30___\n    print("Have a cool drink")\n___:\n    print("The weather is nice")',
      answers: [[':'], ['else']],
      explain: 'An if line always ends with a colon. The "otherwise" branch starts with else and has no condition.',
    },
    {
      id: 'q06', part: 1, kind: 'choice',
      prompt: 'A robot vacuum runs this code. What appears on the screen?',
      code: 'battery = 60\nif battery < 20:\n    print("Low battery")\n    print("Go to the charging station")\nprint("Check complete")',
      options: ['Low battery, Go charge, Check complete', 'Go charge, Check complete', 'Nothing appears', 'Only Check complete'], answer: 3,
      explain: '60 < 20 is False, so the two indented lines are skipped. The last line has no indent, so it always runs.',
    },
    {
      id: 'q07', part: 1, kind: 'order',
      prompt: 'Put the lines in order. Ask if it is sunny. If the answer is yes, remind them to wear a hat. For any other answer, say no hat is needed.',
      lines: ['sunny = input("Is it sunny? (yes/no) ")', 'if sunny == "yes":', '    print("Remember your hat!")', 'else:', '    print("No hat needed today")'],
      explain: 'Ask the question first so you have an answer to compare. Indent each command under its branch.',
    },
    {
      id: 'q08', part: 2, kind: 'output',
      prompt: 'A player gets 85 points. What does the computer print? Type exactly 2 lines.',
      code: 'score = 85\nif score >= 90:\n    print("Gold cup")\nelif score >= 70:\n    print("Silver cup")\nelif score >= 50:\n    print("Bronze cup")\nelse:\n    print("Try again")\nprint("Game over")',
      answer: 'Silver cup\nGame over',
      explain: '85 >= 90 is False. 85 >= 70 is True, so the computer prints Silver cup and skips the later branches. Game over is outside the if, so it still runs.',
    },
    {
      id: 'q09', part: 2, kind: 'choice',
      prompt: 'A roller coaster takes riders who are at least 8 years old and taller than 120 cm. Which condition is right?',
      options: ['age > 8 and height > 120', 'age >= 8 or height > 120', 'age >= 8 and height > 120', 'age >= 8 and height >= 120'], answer: 2,
      explain: '"At least 8" includes 8, so use >=. "Taller than 120" does not include 120, so use >. Both conditions must be met, so join them with and.',
    },
    {
      id: 'q10', part: 2, kind: 'blank',
      prompt: 'Your class is making teams of two. Fill in the blanks so the computer gets a whole number and checks if the number of students divides evenly by 2.',
      code: 'students = ___(input("Number of students: "))\nif students % 2 ___ 0:\n    print("Teams fit perfectly")\nelse:\n    print("One student left over")',
      answers: [['int'], ['==']],
      explain: 'input() gives text, so use int() to change it to a whole number. A number divides evenly by 2 when the remainder is 0. Compare with ==.',
    },
    {
      id: 'q11', part: 2, kind: 'choice',
      prompt: 'The player types 9, but the computer still prints "Not right yet". Why?',
      code: 'secret_number = 9\nguess = input("What number do you guess? ")\nif guess == secret_number:\n    print("Correct")\nelse:\n    print("Not right yet")',
      options: ['guess is text "9", not number 9', 'Use = instead of ==', 'An elif branch is missing', 'Put secret_number after input'], answer: 0,
      explain: 'input() always gives text, and the text "9" is not the same as the number 9. Change it with int(input(...)).',
    },
    {
      id: 'q12', part: 2, kind: 'output',
      prompt: 'A treasure cave checks a password. What does the computer print?',
      code: 'password = "cave"\nentered = "CAVE"\nif entered == password:\n    print("Open the door")\nelif entered.lower() == password:\n    print("Turn off Caps Lock")\nelse:\n    print("Wrong")',
      answer: 'Turn off Caps Lock',
      explain: '"CAVE" is different from "cave", so the first branch is False. After .lower() makes it lowercase, they match, so the elif branch runs.',
    },
    {
      id: 'q13', part: 2, kind: 'order',
      prompt: 'Put the lines in order. Give a ship based on the number of stars: 100 or more gets a gold ship, 50 to 99 gets a silver ship, and the rest get a wooden ship.',
      lines: ['stars = int(input("Number of stars: "))', 'if stars >= 100:', '    print("Gold ship")', 'elif stars >= 50:', '    print("Silver ship")', 'else:', '    print("Wooden ship")'],
      explain: 'The computer stops at the first True condition, so put the highest level first. else comes last and handles all other cases.',
    },
    {
      id: 'q14', part: 2, kind: 'choice',
      prompt: 'A museum runs this code. Which visitor has to buy a ticket?',
      code: 'if age < 6 or age > 60:\n    print("Free")\nelse:\n    print("Buy a ticket")',
      options: ['5 years old', '6 years old', '61 years old', '70 years old'], answer: 1,
      explain: 'For age 6, 6 < 6 is False and 6 > 60 is also False, so or gives False and the computer runs else. For the other ages, one condition is True.',
    },
  ],
  practice: [
    {
      id: 1, kind: 'python', title: 'The Ship Cabin Code',
      story: 'Ro’s ship cabin door is locked with a secret number from 1 to 20. Each time the game runs, the player gets one guess. The computer gives a hint: higher or lower.',
      steps: [
        'Keep the line secret_number = 15 so the computer can check your lesson.',
        'Ask the player for a whole number with input and store it in the guess variable.',
        'Use if / elif / else: if the guess is right, print You got it!',
        'If the guess is greater than the secret number, print The secret number is lower',
        'If the guess is less than the secret number, print The secret number is higher',
        'The last line always prints Thanks for playing, whether the guess is right or wrong.',
      ],
      hints: [
        'input() gives text. Put int(...) around it so you can compare it with the number 15.',
        'Use two equal signs, ==, to compare. End the if, elif, and else lines with colons.',
        'To make a line always run, keep it at the left edge, with no indent inside the if.',
      ],
      starter: `secret_number = 15
guess = int(input("What number do you guess (1-20)? "))

# If guess equals secret_number, print: You got it!

# If not, and guess is greater than secret_number, print: The secret number is lower

# Otherwise, print: The secret number is higher

# This line always runs: Thanks for playing
`,
      tests: [
        { name: 'Guess the secret number', inputs: ['15'], expect: ['You got it!', 'Thanks for playing'], mustUse: ['\\bif\\b', '\\belif\\b', '\\belse\\b'] },
        { name: 'Guess too high', inputs: ['19'], expect: ['The secret number is lower', 'Thanks for playing'] },
        { name: 'Guess too low', inputs: ['4'], expect: ['The secret number is higher', 'Thanks for playing'] },
        { name: 'Guess one number too high', inputs: ['16'], expect: ['The secret number is lower', 'Thanks for playing'] },
      ],
      sample: { inputs: ['12'], output: 'What number do you guess (1-20)? 12\nThe secret number is higher\nThanks for playing' },
      solution: `secret_number = 15
guess = int(input("What number do you guess (1-20)? "))
if guess == secret_number:
    print("You got it!")
elif guess > secret_number:
    print("The secret number is lower")
else:
    print("The secret number is higher")
print("Thanks for playing")
`,
    },
    {
      id: 2, kind: 'python', title: 'Milky Way Bubble Tea Shop',
      story: 'Milky Way Bubble Tea Shop sells each drink for 25,000 dong. It gives discounts to customers who buy many drinks or have a member card. Write a checkout program that chooses the right discount.',
      steps: [
        'Ask 3 questions with input, one at a time: customer name, number of drinks (a whole number), and whether they have a member card (type yes or no).',
        'Print a greeting with Hello and the customer name, for example Hello Mai',
        'If they buy at least 5 drinks and have a card, take off 20,000 dong. Join the conditions with and.',
        'If they meet only one of those two conditions, take off 10,000 dong. Use elif and or.',
        'If neither condition is met, give no discount.',
        'Print the amount like this: Total: 40000 dong (write the number without a dot).',
        'Creative idea: after the total, print a fun message of your own for the customer.',
      ],
      hints: [
        'Make a discount variable in each branch. Then calculate number_of_drinks * 25000 - discount outside the if.',
        'Check the case where "both" are true with and first. Then check "at least one" with or.',
        'Text comparisons need quotation marks: card == "yes".',
      ],
      starter: `name = input("Customer name: ")
number_of_drinks = int(input("Number of drinks: "))
# Also ask: do they have a member card? (yes/no)

print("Hello", name)

# Choose the discount with if / elif / else
discount = 0

# Work out the total and print it like this: Total: ... dong

# Print your own message
`,
      tests: [
        { name: 'Many drinks and a card', inputs: ['Mai', '6', 'yes'], expect: ['Hello Mai', 'Total: 130000 dong'], mustUse: ['\\bif\\b', '\\belif\\b', '\\belse\\b', '\\band\\b', '\\bor\\b'] },
        { name: 'Few drinks but has a card', inputs: ['Nam', '2', 'yes'], expect: ['Hello Nam', 'Total: 40000 dong'] },
        { name: 'Exactly 5 drinks, no card', inputs: ['Vy', '5', 'no'], expect: ['Hello Vy', 'Total: 115000 dong'] },
        { name: 'Few drinks and no card', inputs: ['Khang', '3', 'no'], expect: ['Hello Khang', 'Total: 75000 dong'] },
      ],
      sample: { inputs: ['Mai', '2', 'yes'], output: 'Customer name: Mai\nNumber of drinks: 2\nDo you have a member card? (yes/no) yes\nHello Mai\nTotal: 40000 dong\nEnjoy your bubble tea!' },
      solution: `name = input("Customer name: ")
number_of_drinks = int(input("Number of drinks: "))
card = input("Do you have a member card? (yes/no) ")
print("Hello", name)
if number_of_drinks >= 5 and card == "yes":
    discount = 20000
elif number_of_drinks >= 5 or card == "yes":
    discount = 10000
else:
    discount = 0
print("Total:", number_of_drinks * 25000 - discount, "dong")
print("Enjoy your bubble tea!")
`,
    },
  ],
  games: ['gates', 'assemble', 'bughunt', 'boss'],
  gameData: {
    shots: [
      { q: 'What does print(4 < 9) show?', correct: 'True', wrong: ['False', '4 < 9', '9'] },
      { q: 'What does print(3 == 8) show?', correct: 'False', wrong: ['True', '3 == 8', '8'] },
      { q: 'Which comparison means "not equal"?', correct: '!=', wrong: ['==', '=', '>='] },
      { q: 'What goes at the end of an if line?', correct: 'A colon', wrong: ['A semicolon', 'A comma', 'A dot'] },
      { q: 'Which word means "else if"?', correct: 'elif', wrong: ['else', 'if', 'and'] },
      { q: 'Which word handles all other cases?', correct: 'else', wrong: ['elif', 'if', 'or'] },
      { q: 'How many spaces indent a command inside if?', correct: '4', wrong: ['0', '1', '10'] },
      { q: 'What does 5 > 2 and 5 > 7 give?', correct: 'False', wrong: ['True', '5', '7'] },
      { q: 'What does 5 > 2 or 5 > 7 give?', correct: 'True', wrong: ['False', '2', '7'] },
      { q: 'How do you write "at least age 12"?', correct: 'age >= 12', wrong: ['age > 12', 'age <= 12', 'age == 12'] },
      { q: 'How do you write "under 5 points"?', correct: 'score < 5', wrong: ['score <= 5', 'score > 5', 'score = 5'] },
      { q: 'Which line is written correctly?', correct: 'if x == 3:', wrong: ['if x = 3:', 'if x == 3', 'if x => 3:'] },
      { q: 'What text does "YES".lower() give?', correct: '"yes"', wrong: ['"YES"', '"Yes"', '"sey"'] },
      { q: 'What error comes from a missing colon after if?', correct: 'SyntaxError', wrong: ['NameError', 'ValueError', 'TypeError'] },
      { q: 'What error comes from no indent after if?', correct: 'IndentationError', wrong: ['NameError', 'ValueError', 'TypeError'] },
      { q: 'x = 7. Which condition is True?', correct: 'x <= 7', wrong: ['x < 7', 'x > 7', 'x != 7'] },
    ],
    gates: [
      { statement: '10 >= 10 gives True.', truth: true, why: '>= means greater than or equal to. Equal numbers pass.' },
      { statement: '10 < 10 gives True.', truth: false, why: '10 is not less than itself, so the result is False.' },
      { statement: 'You must add a condition after else.', truth: false, why: 'else handles all other cases, so just write else:.' },
      { statement: 'An if statement can have no else.', truth: true, why: 'Without else, if the condition is False, the computer skips the if block and moves on.' },
      { statement: 'In if / else, the computer runs both branches.', truth: false, why: 'If the condition is True, it runs if. If False, it runs else. Only one branch runs.' },
      { statement: 'You must put a condition after elif.', truth: true, why: 'elif means "else if", so it needs a condition to check.' },
      { statement: '"5" == 5 gives True.', truth: false, why: '"5" is text and 5 is a number, so they are not equal.' },
      { statement: '"cat" != "dog" gives True.', truth: true, why: 'The two words are different, so "not equal" is True.' },
      { statement: 'and needs only one condition to be True.', truth: false, why: 'and needs both conditions to be True. or needs only one.' },
      { statement: 'If both conditions are False, or gives False.', truth: true, why: 'or needs at least one True condition. Here, neither is True.' },
      { statement: 'In if – elif – else, the computer checks from top to bottom.', truth: true, why: 'It runs the first branch with a True condition, then stops checking.' },
      { statement: 'Writing if score = 10: is correct.', truth: false, why: 'Use == to compare. One = causes a SyntaxError.' },
      { statement: 'An indented command under if runs only when the condition is True.', truth: true, why: 'Indentation tells the computer that the command belongs to if.' },
      { statement: '7 != 7 gives True.', truth: false, why: '!= asks "are they different?" 7 and 7 are the same, so it is False.' },
      { statement: '"Sam".lower() == "sam" gives True.', truth: true, why: '.lower() changes "Sam" to "sam", just like the text on the right.' },
      { statement: 'The else: line does not need a colon.', truth: false, why: 'if, elif, and else lines must all end with a colon.' },
    ],
    pairs: [
      { a: '==', b: 'compare equal' },
      { a: '=', b: 'put value in variable' },
      { a: '!=', b: 'compare not equal' },
      { a: '>=', b: 'greater or equal' },
      { a: '<=', b: 'less or equal' },
      { a: 'and', b: 'both conditions true' },
      { a: 'or', b: 'at least one true' },
      { a: 'elif', b: 'check another case' },
      { a: 'else', b: 'all other cases' },
      { a: '.lower()', b: 'make lowercase' },
      { a: '4 spaces', b: 'indent commands in if' },
    ],
    puzzles: [
      {
        title: 'Feed the Cat', goal: 'Ask if the cat is hungry. If the answer is yes, print "Pour food in the bowl". For any other answer, print "Let the cat sleep".',
        lines: ['hungry = input("Is the cat hungry? (yes/no) ")', 'if hungry == "yes":', '    print("Pour food in the bowl")', 'else:', '    print("Let the cat sleep")'],
        distractors: ['if hungry = "yes":'],
      },
      {
        title: 'Traffic Light', goal: 'If the light is "green", print "Go". If it is "yellow", print "Slow down". For any other color, print "Stop".',
        lines: ['light = input("Light color: ")', 'if light == "green":', '    print("Go")', 'elif light == "yellow":', '    print("Slow down")', 'else:', '    print("Stop")'],
        distractors: ['else light == "red":'],
      },
      {
        title: 'Break the Record', goal: 'Ask for a score. If it is over 500, print "New record!". After that, always print "Game over", whatever the score.',
        lines: ['score = int(input("Your score: "))', 'if score > 500:', '    print("New record!")', 'print("Game over")'],
        distractors: ['if score > 500', '    print("Game over")'],
      },
      {
        title: 'Join the Soccer Team', goal: 'Ask for age first, then ask how many times they can juggle a ball. If they are at least 10 and can juggle at least 20 times, print "You are in". Otherwise, print "Keep practicing".',
        lines: ['age = int(input("Age: "))', 'juggles = int(input("Juggles: "))', 'if age >= 10 and juggles >= 20:', '    print("You are in")', 'else:', '    print("Keep practicing")'],
        distractors: ['if age >= 10 or juggles >= 20:'],
      },
      {
        title: 'Safe Landing', goal: 'Ask for the ship speed. Over 100 prints "Too fast". From 51 to 100 prints "Slow down a little". Up to 50 prints "Land".',
        lines: ['speed = int(input("Ship speed: "))', 'if speed > 100:', '    print("Too fast")', 'elif speed > 50:', '    print("Slow down a little")', 'else:', '    print("Land")'],
        distractors: ['speed = input("Ship speed: ")'],
      },
    ],
    bugs: [
      {
        title: 'Battery Alert', code: ['battery = 12', 'if battery < 20', '    print("Charge now")', 'else:', '    print("Battery is fine")'], bugLine: 1,
        error: "SyntaxError: expected ':'",
        fixes: ['if battery < 20;', 'if battery < 20:', 'if: battery < 20'], answer: 1,
        why: 'An if line needs a colon at the end to show that the code block starts next.',
      },
      {
        title: 'Praise a Hard Worker', code: ['lesson_count = 6', 'if lesson_count >= 5:', 'print("You worked hard!")', 'print("Take a short break")'], bugLine: 2,
        error: "IndentationError: expected an indented block after 'if' statement on line 2",
        fixes: ['    print("You worked hard!")', 'print("You worked hard!"):', 'else: print("You worked hard!")'], answer: 0,
        why: 'A command inside if needs 4 spaces of indentation. Without them, the computer sees no command inside if.',
      },
      {
        title: 'Lucky Number', code: ['number = 8', 'if number = 8:', '    print("Lucky number!")', 'else:', '    print("Try another number")'], bugLine: 1,
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        fixes: ['if number => 8:', 'if number != 8:', 'if number == 8:'], answer: 2,
        why: 'One = assigns a value. To ask "is it equal to 8?", use two equal signs, ==.',
      },
      {
        title: 'Weigh the Luggage (type 25)', code: ['weight = input("How many kg is the luggage? ")', 'if weight > 20:', '    print("Too heavy")', 'else:', '    print("All aboard")'], bugLine: 0,
        error: "TypeError: '>' not supported between instances of 'str' and 'int'",
        fixes: ['weight = str(input("How many kg is the luggage? "))', 'weight = int(input("How many kg is the luggage? "))', 'weight = int("How many kg is the luggage? ")'], answer: 1,
        why: 'input() gives text, and text cannot be compared with a number this way. Put int(...) around input() to change it to a number.',
      },
      {
        title: 'Chess Club', code: ['# Ages 10 and up can join', 'age = 10', 'if age > 10:', '    print("Come on in")', 'else:', '    print("See you next year")'], bugLine: 2,
        error: 'Wrong result: the 10-year-old is told "See you next year".',
        fixes: ['if age >= 10:', 'if age == 10:', 'if age <= 10:'], answer: 0,
        why: '"Ages 10 and up" includes 10, so use >=. With ==, an 11-year-old could not join.',
      },
      {
        title: 'Launch the Rocket', code: ['# Launch only with enough fuel and clear skies', 'fuel = 100', 'sky = "stormy"', 'if fuel >= 80 or sky == "clear":', '    print("Launch!")', 'else:', '    print("Wait")'], bugLine: 3,
        error: 'Wrong result: there is a storm, but the computer still prints "Launch!".',
        fixes: ['if fuel >= 80 or sky != "stormy":', 'if fuel > 80 or sky == "clear":', 'if fuel >= 80 and sky == "clear":'], answer: 2,
        why: 'or needs only one condition to be True, so enough fuel starts the rocket. Use and when both conditions must be True.',
      },
      {
        title: 'Level Result', code: ['lives = 0', 'if lives > 0:', '    print("Keep playing")', 'else lives == 0:', '    print("Out of lives")'], bugLine: 3,
        error: "SyntaxError: expected ':'",
        fixes: ['else lives = 0:', 'else:', 'elif lives == 0'], answer: 1,
        why: 'else has no condition. Put a colon right after else. To add a condition, use elif and still add a colon.',
      },
    ],
    snippets: [
      'if score >= 8:',
      'elif score >= 5:',
      'print(7 == 7)',
      'print("Sam" != "sam")',
      'if guess == secret_number:',
      'elif guess > secret_number:',
      'if age >= 10 and height > 120:',
      'if age < 6 or age > 60:',
      'guess = int(input("Guess: "))',
      'if answer.lower() == "yes":',
      'if number % 2 == 0:',
      'print("You got it! Great job")',
    ],
  },
};

export default lesson;
