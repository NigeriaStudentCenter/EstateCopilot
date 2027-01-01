/* The weekly lessons. Each has a narrated animation (one sentence per step), the task, and three new questions.
   The same drawings make the videos (naija-digest/academy-tools) and the step-through view in the page.
   In every question the first option is the right one; the page shuffles them. */
(() => {
const INK = '#f2ecff', DIM = '#c3b4e6', DEEP = '#240f52', PANEL = '#45248a', LAV = '#b794ff', PALE = '#ece2ff', OK = '#7fdcab', BAD = '#ff9aa6', AMB = '#ffc478';
const T = (x, y, t, s = 30, c = INK, a = 'middle', w = 600) => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}" font-weight="${w}">${t}</text>`;
const R = (x, y, w, h, c = PANEL, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${c}" ${extra}/>`;
const C = (x, y, r, c, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`;
const L = (d, c = LAV, w = 6, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
/* shown from step `on` (and until `off`); `d` staggers the entrance */
const G = (on, body, d = 0, off = '') => `<g data-on="${on}" data-d="${d}"${off === '' ? '' : ` data-off="${off}"`}>${body}</g>`;
const card = (x, y, w, h, lines, c = PANEL, s = 28, col = INK) => R(x, y, w, h, c) + lines.map((t, i) => T(x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * s * 1.2 + s * .34, t, s, col)).join('');
const tick = (x, y, c = OK) => L(`M${x - 16} ${y} l12 13 l24 -28`, c, 9);
const cross = (x, y, c = BAD) => L(`M${x - 15} ${y - 15} l30 30 M${x + 15} ${y - 15} l-30 30`, c, 9);
const move = (on, text) => G(on, R(60, 360, 840, 62, LAV) + T(480, 400, 'Key move: ' + text, 28, DEEP, 'middle', 700), .2);

const plates = () => {
  let all = '';
  for (let i = 0; i < 12; i++){
    const x = 140 + (i % 6) * 136, y = 90 + Math.floor(i / 6) * 130;
    all += G(0, C(x, y, 52, PALE) + C(x, y, 40, '#d7c6ff'), i * .03);
    if (i < 3) all += G(1, C(x, y, 52, BAD, 'opacity=".85"') + cross(x, y, DEEP), i * .1);
    else if (i < 5) all += G(2, C(x, y, 52, AMB) + T(x, y + 8, 'control', 22, DEEP, 'middle', 700), (i - 3) * .15);
    else all += G(4, C(x, y, 52, OK) + T(x, y + 13, i - 4, 36, DEEP, 'middle', 800), (i - 5) * .08);
  }
  return all + G(3, card(210, 306, 540, 46, ['“to test new variables” ← the limit'], PANEL, 26, AMB), 0, 4)
    + G(4, T(480, 338, '12 − 3 − 2 = 7', 40, OK, 'middle', 800)) + move(5, 'underline the words that limit the answer');
};

window.LESSONS = [
{ n: 0, title: 'Why CCMAS shapes these tasks', tag: 'Start here', skill: 'critical',
  say: [
    ['Universities in Nigeria now teach from the Core Curriculum and Minimum Academic Standards, called CCMAS.', 'Universities in Nigeria now teach from the Core Curriculum and Minimum Academic Standards, called C-C-mas.'],
    ['It asks for more than remembering a subject. You weigh evidence, join ideas from different subjects, judge what is right, and use what you know.'],
    ['JAMB’s registrar has linked this change to a review of the UTME, and a committee is looking at how to test reasoning and life skills.', 'Jamb’s registrar has linked this change to a review of the U.T.M.E, and a committee is looking at how to test reasoning and life skills.'],
    ['So each week takes one thinking skill, with ten short tasks to practise it. One hundred tasks in all.'],
    ['Every time, do three things. Read the situation, find the catch, then decide.']],
  svg: () => G(0, card(250, 20, 460, 86, ['CCMAS', 'what universities now teach from'], PANEL, 28))
    + [['Weigh', 'evidence'], ['Connect', 'subjects'], ['Judge what', 'is right'], ['Use it in', 'real life']].map((t, i) => G(1, card(36 + i * 226, 140, 210, 96, t, '#5b2bb0', 28), i * .15)).join('')
    + G(2, L('M480 240 v26', LAV, 7) + card(230, 268, 500, 60, ['JAMB review: reasoning and life skills'], PALE, 26, DEEP), 0, 4)
    + G(3, Array.from({length: 10}, (_, i) => C(210 + i * 60, 352, 20, LAV) + T(210 + i * 60, 361, i + 1, 24, DEEP, 'middle', 800)).join('') + T(480, 400, 'ten weeks, one hundred tasks', 24, DIM), 0, 4)
    + ['Read', 'Find the catch', 'Decide'].map((t, i) => G(4, card(90 + i * 272, 286, 236, 74, [t], LAV, 30, DEEP) + (i < 2 ? L(`M${332 + i * 272} 323 h24 m-10 -10 l10 10 l-10 10`, PALE, 5) : ''), i * .22)).join(''),
  task: ['Which of these best shows practical transfer?', ['Using percentages from class to check a shop’s discount', 'Reciting the formula for percentage from memory', 'Copying a worked example neatly into your notebook', 'Listing the chapters of your mathematics textbook'], 'Transfer means using what you learnt in a new, real situation.'],
  more: [
    ['A biology student uses economics to judge the cost of a water project. This shows', ['joining ideas from more than one subject', 'rote recall of a single textbook definition', 'avoiding the subject the student registered for', 'guessing an answer without any information'], 'Solving a problem often needs more than one subject at once.'],
    ['Before sharing a health claim, a student asks who tested it and how. This is', ['weighing the evidence', 'memorising the claim', 'obeying the majority', 'changing the subject'], 'Asking how a claim was tested is judging its evidence.'],
    ['A classmate’s name was left off a group report they worked on. Raising it shows', ['ethical judgement about fairness', 'poor time keeping by the group', 'a wish to repeat the whole project', 'a lack of interest in the marks'], 'Seeing that something is unfair, and acting properly, is ethical judgement.']] },

{ n: 1, title: 'Spot the hidden limit', tag: 'Trap and framing', skill: 'problem',
  say: [
    ['A biology lab has twelve agar plates.'],
    ['Three are contaminated, so they are thrown away.'],
    ['Two more are used for a control check.'],
    ['The question asks for plates to test new variables. A control is not a new variable, so those two do not count.'],
    ['Twelve, take away three, take away two, leaves seven.'],
    ['Your key move: underline the words that limit the answer before you calculate.']],
  svg: plates,
  task: ['A biology lab has 12 agar plates. 3 are contaminated and thrown away, and 2 are used for a control check. How many plates are available to test new variables?', ['7', '9', '10', '12'], '12 − 3 − 2 = 7. The control plates are already in use, so they cannot test a new variable.'],
  more: [
    ['A school has 30 laptops. 4 are faulty and 6 are kept for teachers. How many can students use in a test?', ['20', '26', '24', '30'], 'Take away both groups: 30 − 4 − 6 = 20.'],
    ['A farmer plants 50 seedlings. 5 die, and 10 are left untreated for comparison. How many receive the new fertiliser?', ['35', '45', '40', '50'], '50 − 5 − 10 = 35. The comparison group gets no fertiliser.'],
    ['A hall has 200 seats. 20 are broken, and 10 of the good seats are reserved for officials. How many are open to candidates?', ['170', '180', '190', '200'], '200 − 20 − 10 = 170.']] },

{ n: 2, title: 'Check the price before you guess', tag: 'Percentages and sanity checks', skill: 'analytical',
  say: [
    ['A solar kit costs one hundred and twenty thousand naira.'],
    ['A twenty five percent discount takes off a quarter, leaving ninety thousand.'],
    ['Then seven and a half percent VAT is added to the new price. That is six thousand, seven hundred and fifty.', 'Then seven and a half percent vat is added to the new price. That is six thousand, seven hundred and fifty.'],
    ['The final price is ninety six thousand, seven hundred and fifty naira. That is below one hundred thousand.'],
    ['Here is the quick check. Ten percent of ninety thousand is only nine thousand, so adding VAT can never reach one hundred thousand.', 'Here is the quick check. Ten percent of ninety thousand is only nine thousand, so adding vat can never reach one hundred thousand.'],
    ['Your key move: find the upper and lower bounds before you work out the exact figure.']],
  svg: () => L('M760 40 V316', AMB, 4, 'stroke-dasharray="12 10"') + T(760, 344, '₦100,000', 26, AMB)
    + G(0, R(60, 50, 840, 62, '#5b2bb0') + T(80, 91, 'Price ₦120,000', 30, INK, 'start'))
    + G(1, R(60, 136, 630, 62, LAV) + T(80, 177, 'After 25% off: ₦90,000', 30, DEEP, 'start', 700) + R(690, 136, 210, 62, 'none', `stroke="${BAD}" stroke-width="4" stroke-dasharray="10 8"`) + T(845, 177, '− ₦30,000', 25, BAD))
    + G(2, R(60, 222, 630, 62, LAV) + R(690, 222, 47, 62, OK) + T(80, 263, 'Add 7.5% VAT: + ₦6,750', 30, DEEP, 'start', 700), .1)
    + G(3, T(80, 336, 'Final ₦96,750: below ₦100,000', 34, OK, 'start', 800))
    + G(4, card(60, 352, 640, 60, ['Check: VAT on ₦90,000 is under ₦9,000'], PANEL, 27), 0, 5) + move(5, 'set bounds, then calculate'),
  task: ['A solar kit costs ₦120,000. A student takes a 25% discount, then adds 7.5% VAT on the discounted price. Is the final price above or below ₦100,000?', ['Below: ₦96,750', 'Below: ₦99,000', 'Above: ₦104,000', 'Above: ₦129,000'], '25% off gives ₦90,000. VAT on that is ₦6,750, so the total is ₦96,750.'],
  more: [
    ['A bag costs ₦8,000. It is reduced by 10%, then 7.5% VAT is added. What is paid?', ['₦7,740', '₦7,800', '₦7,200', '₦8,600'], '₦8,000 less 10% is ₦7,200; adding 7.5% (₦540) gives ₦7,740.'],
    ['A price of ₦50,000 rises by 20% and then falls by 20%. What is the new price?', ['₦48,000', '₦50,000', '₦52,000', '₦40,000'], 'It rises to ₦60,000, then 20% of ₦60,000 is taken off.'],
    ['Without an exact sum: is 18% of ₦49,000 above or below ₦10,000?', ['Below, since 20% of ₦50,000 is only ₦10,000', 'Above, since 49 is a much bigger number than 18', 'Exactly ₦10,000, after rounding both numbers up', 'It cannot be judged at all without a calculator'], 'Both numbers are smaller than 20% and ₦50,000, so the answer is under ₦10,000.']] },

{ n: 3, title: 'Does it really follow?', tag: 'Deduction or fallacy', skill: 'logical',
  say: [
    ['Here is an argument. All CCMAS courses require continuous assessment.', 'Here is an argument. All C-C-mas courses require continuous assessment.'],
    ['Ada’s economics module uses continuous assessment.'],
    ['So Ada is studying a CCMAS course. Does that follow?', 'So Ada is studying a C-C-mas course. Does that follow?'],
    ['Draw it. Every CCMAS course sits inside the circle of courses with continuous assessment. But the circle can hold other courses too.', 'Draw it. Every C-C-mas course sits inside the circle of courses with continuous assessment. But the circle can hold other courses too.'],
    ['Ada could be outside the small circle. The argument is invalid. It is called affirming the consequent.'],
    ['Your key move: ask whether something else could also lead to the same result.']],
  svg: () => G(0, card(30, 40, 400, 76, ['All CCMAS courses use', 'continuous assessment'], PANEL, 26))
    + G(1, card(30, 132, 400, 76, ['Ada’s module uses', 'continuous assessment'], PANEL, 26))
    + G(2, card(30, 224, 400, 76, ['So Ada’s course is CCMAS?'], '#5b2bb0', 27, AMB))
    + G(3, C(690, 178, 160, '#5b2bb0') + T(690, 52, 'continuous assessment', 24, PALE) + C(640, 220, 74, LAV) + T(640, 229, 'CCMAS', 28, DEEP, 'middle', 800), .1)
    + G(4, C(770, 130, 30, AMB) + T(770, 141, 'Ada', 24, DEEP, 'middle', 800) + T(230, 342, '✗ Invalid', 44, BAD, 'middle', 800), .2)
    + move(5, 'could something else give the same result?'),
  task: ['“All CCMAS-aligned courses require continuous assessment. Ada’s economics module uses continuous assessment. Therefore Ada is studying a CCMAS-aligned course.” Valid or not?', ['Invalid: other courses can use continuous assessment too', 'Valid: the module has the feature that is required', 'Valid: every economics course must follow CCMAS', 'Invalid: we were not told what Ada thinks of the course'], 'This is affirming the consequent. Having the result does not prove the cause.'],
  more: [
    ['All nurses wear uniforms. Bola wears a uniform. So Bola is a nurse.', ['Does not follow: many others wear uniforms', 'Follows: Bola has what every nurse has', 'Follows: uniforms are made only for nurses', 'Does not follow: nurses never wear uniforms'], 'Police officers and pupils wear uniforms too.'],
    ['All squares have four sides. This shape is a square. So it has four sides.', ['Follows: every square has four sides', 'Does not follow: rectangles have four sides', 'Does not follow: the shape may be a circle', 'It is only a personal opinion about shapes'], 'The shape is inside the group, so it has what the whole group has.'],
    ['If it rains, the pitch is wet. The pitch is wet. What can be said?', ['Rain is possible but not proven', 'It has certainly rained today', 'It has certainly not rained today', 'The pitch is never wet otherwise'], 'Someone may have watered the pitch.']] },

{ n: 4, title: 'Percentage of how many?', tag: 'Data and denominators', skill: 'analytical',
  say: [
    ['A school reports that its distinction rate rose from ten percent to twenty percent after adding Saturday mock tests.'],
    ['Last year two hundred candidates took part. Ten percent of them is twenty students.'],
    ['This year only fifteen took part. Twenty percent of fifteen is just three students.'],
    ['So the percentage doubled, while the number of distinctions fell from twenty to three.'],
    ['A small group that chose to come may already be the keenest. That is selection bias.'],
    ['Your key move: ask, percentage of how many, and who is in the group?']],
  svg: () => {
    const dots = (x0, y0, cols, total, lit, gap, r) => Array.from({length: total}, (_, i) => C(x0 + (i % cols) * gap, y0 + Math.floor(i / cols) * gap, r, i < lit ? OK : '#6b4bb5')).join('');
    return G(0, card(90, 14, 780, 60, ['Distinction rate: 10% → 20%  🎉'], PANEL, 30))
      + G(1, dots(70, 120, 20, 200, 20, 21, 7) + T(270, 360 - 12, 'last year: 20 of 200', 28, PALE))
      + G(2, dots(640, 150, 5, 15, 3, 48, 17) + T(736, 348, 'this year: 3 of 15', 28, PALE))
      + G(3, card(380, 360, 500, 58, ['Rate up, distinctions down: 20 → 3'], '#5b2bb0', 26, AMB), 0, 4)
      + G(4, card(80, 362, 800, 58, ['15 volunteers are not the same group as 200'], '#5b2bb0', 27, AMB), 0, 5)
      + move(5, 'percentage of how many, and who?');
  },
  task: ['A school says its distinction rate rose from 10% to 20% after adding Saturday mock tests, but only 15 candidates took part this year against 200 last year. What is the main flaw?', ['The groups differ in size and make-up, so the rates do not compare', 'Twenty per cent is not really double ten per cent, so it is wrong', 'Mock tests can never have any effect on an examination result', 'The school ought to have reported letter grades and not a rate'], '15 candidates, perhaps volunteers, cannot be compared fairly with 200. A few students swing the percentage.'],
  more: [
    ['A tutor says 100% of his students passed. He taught two. What is the best response?', ['Two students are too few to judge him by', 'He is clearly the finest tutor in the town', 'A 100% rate shows every new student will pass', 'The pass mark must have been set too low'], 'With very small numbers, a percentage tells us little.'],
    ['Complaints at Shop A rose from 1 to 3, and at Shop B from 100 to 150. Which rose by the larger percentage?', ['Shop A, which rose by 200%', 'Shop B, which rose by 50 complaints', 'Shop B, which rose by 150%', 'Both rose by the same percentage'], 'A rise from 1 to 3 is 200%; from 100 to 150 is 50%.'],
    ['Only volunteers used a new study app, and they scored higher. What else might explain it?', ['Volunteers may already be keener students', 'The app is bound to have raised every score', 'Students who did not volunteer cannot sit exams', 'Higher scores caused the app to be written'], 'People who choose to join often differ from those who do not.']] },

{ n: 5, title: 'Stop the scam', tag: 'Digital safety', skill: 'life',
  say: [
    ['A text message says your JAMB profile is suspended.', 'A text message says your Jamb profile is suspended.'],
    ['It sends you to a page that looks official, and asks for your one time password to unlock your registration.'],
    ['Three warning signs. It rushes you, the address is a look-alike, and it wants your secret code.'],
    ['Close the link. Never give your code to anyone.'],
    ['Then check for yourself. Type the official address, jamb dot gov dot n g, or go to an accredited centre.', 'Then check for yourself. Type the official address, jamb dot gov dot N G, or go to an accredited centre.'],
    ['Your key move: when a message rushes you, stop and check another way.']],
  svg: () => R(60, 14, 320, 410, '#0d0620') + R(76, 44, 288, 350, '#2b1763')
    + G(0, R(92, 62, 256, 96, PALE) + T(220, 96, 'URGENT!', 28, '#b01a35', 'middle', 800) + T(220, 126, 'JAMB profile', 23, DEEP) + T(220, 150, 'suspended', 23, DEEP))
    + G(1, R(92, 174, 256, 40, PANEL) + T(220, 201, 'jamb-unlock-portal.com', 20, '#9fc6ff') + R(92, 232, 256, 52, '#fff') + T(220, 265, 'Enter your OTP', 23, '#5b4a80') + R(140, 298, 160, 46, '#d6304b') + T(220, 328, 'UNLOCK', 24, '#fff'))
    + ['It rushes you', 'Look-alike address', 'Asks for your code'].map((t, i) => G(2, card(440, 40 + i * 84, 470, 66, ['⚠  ' + t], '#5b2bb0', 28, AMB), i * .25, 3)).join('')
    + G(3, cross(220, 220) + card(440, 60, 470, 90, ['Close the link.', 'Never share an OTP.'], BAD, 30, DEEP), 0, 5)
    + G(4, card(440, 176, 470, 100, ['Check yourself:', 'jamb.gov.ng or an accredited centre'], OK, 24, DEEP), 0, 5)
    + G(5, card(420, 150, 500, 110, ['Key move: rushed?', 'Stop and check another way.'], LAV, 28, DEEP)),
  task: ['A text says your NIN/JAMB profile is suspended and links to a look-alike portal asking for your OTP to “unlock registration”. What is the best immediate action?', ['Close the link and check through official channels', 'Enter the OTP quickly before the profile is lost', 'Reply and ask the sender to prove who they are', 'Forward the link to friends to ask if it is real'], 'Urgency, an outside link and a request for a code are classic phishing signs. Never share an OTP.'],
  more: [
    ['Which of these web addresses is JAMB’s own?', ['jamb.gov.ng', 'jamb-portal-unlock.com', 'jamb.gov.ng.verify-id.net', 'jamb-gov.ng.free-score.org'], 'Government sites end in .gov.ng. Read the very end of the address, before any slash.'],
    ['A caller says he is from your bank and asks for the code just sent to your phone. What do you do?', ['End the call and ring the bank’s own number', 'Read him the code, since he knows your name', 'Give him half of the code to be careful', 'Ask him to send a text message to confirm'], 'A real bank does not need your code.'],
    ['Which is the clearest warning sign in a message?', ['It rushes you and asks for a secret code', 'It arrives while you are still at school', 'It uses your first name in a polite way', 'It is a little longer than two lines'], 'Pressure plus a request for a secret is the pattern to watch for.']] },

{ n: 6, title: 'Linked is not caused', tag: 'Cause and correlation', skill: 'critical',
  say: [
    ['Students who drink energy drinks before CBT mocks score lower, on average, than students who drink water.', 'Students who drink energy drinks before C.B.T mocks score lower, on average, than students who drink water.'],
    ['It is tempting to say the drinks lower the scores.'],
    ['But who reaches for an energy drink? Perhaps someone who slept badly, feels anxious, or crammed all night.'],
    ['That hidden factor could bring both the drink and the low score.'],
    ['So all we can say is that the two are linked. It does not prove one causes the other.'],
    ['Your key move: when two things move together, look for a third.']],
  svg: () => G(0, R(110, 190, 130, 110, AMB) + R(290, 100, 130, 200, OK) + L('M80 300 H450', DIM, 5) + T(175, 336, 'energy drink', 24) + T(355, 336, 'water', 24) + T(265, 60, 'average mock score', 26, DIM))
    + G(1, card(500, 40, 420, 70, ['Drink → low score?'], '#5b2bb0', 30, AMB), 0, 4)
    + G(2, card(510, 150, 400, 96, ['Late night · anxiety', 'last-minute cramming'], LAV, 27, DEEP))
    + G(3, L('M630 250 L600 282 m0 -18 v18 h18', BAD, 6) + L('M790 250 L820 282 m-18 0 h18 v-18', BAD, 6) + card(490, 288, 210, 56, ['energy drink'], AMB, 27, DEEP) + card(720, 288, 210, 56, ['low score'], BAD, 27, DEEP))
    + G(4, card(500, 40, 420, 70, ['Linked, not proved'], OK, 30, DEEP))
    + move(5, 'look for a third factor'),
  task: ['Students who drink energy drinks before CBT mocks score lower on average than students who drink water. What can you conclude?', ['There is a link, but no proof that the drinks lower scores', 'The drinks lower scores, so banning them will raise marks', 'Low scores are what make students choose energy drinks', 'The drinks have nothing whatever to do with the scores'], 'This is an association. Lack of sleep, anxiety or cramming may explain both.'],
  more: [
    ['Where more firefighters attend a fire, there is more damage. What is the best explanation?', ['Bigger fires bring more firefighters and do more damage', 'Firefighters are the cause of most of the damage', 'Damage is what leads people to become firefighters', 'Sending fewer firefighters would always cut damage'], 'The size of the fire drives both.'],
    ['Which study would best show that a revision method raises scores?', ['Give similar students the method or not by chance, then compare', 'Ask the top students which revision method they like best', 'Count how many students have ever heard of the method', 'Compare one very good school with one struggling school'], 'Choosing by chance makes the two groups alike apart from the method.'],
    ['Pupils with more books at home read better. What may also explain this?', ['Homes with many books may give more help with reading', 'Books improve reading just by being on a shelf', 'Good readers are not able to own any books', 'Nothing else could possibly explain the link'], 'A third factor, support at home, may bring both.']] },

{ n: 7, title: 'Where do the two hours go?', tag: 'Choosing with limited time', skill: 'problem',
  say: [
    ['You have two spare hours before a practical exam. Both topics count equally.'],
    ['On a familiar topic you already score eighty five percent.'],
    ['On a core topic you score forty percent.'],
    ['The strong topic has only fifteen marks left to win. The weak one has sixty.'],
    ['So the next hours usually earn the most on the forty percent topic, as long as no other pass mark is at risk.'],
    ['Your key move: put your time where the next hour earns the most.']],
  svg: () => G(0, card(310, 14, 340, 62, ['⏱  2 spare hours'], PANEL, 30))
    + G(1, R(180, 100, 200, 210, 'none', `stroke="${DIM}" stroke-width="4"`) + R(180, 131, 200, 179, LAV) + T(280, 236, '85%', 46, DEEP, 'middle', 800) + T(280, 342, 'familiar topic', 26))
    + G(2, R(580, 100, 200, 210, 'none', `stroke="${DIM}" stroke-width="4"`) + R(580, 226, 200, 84, AMB) + T(680, 282, '40%', 46, DEEP, 'middle', 800) + T(680, 342, 'core topic', 26))
    + G(3, T(280, 123, '15 to win', 24, BAD, 'middle', 700) + T(680, 172, '60 to win', 34, OK, 'middle', 800))
    + G(4, L('M470 170 H556 m-22 -20 l24 20 l-24 20', OK, 12) + T(480, 226, '2 hours', 30, OK, 'middle', 800))
    + move(5, 'spend time where it earns most'),
  task: ['You have 2 spare hours before a practical exam. You already score 85% on a familiar topic and 40% on a core topic, and both count equally. Where should the 2 hours go?', ['To the core topic on 40%, where there is most to gain', 'To the familiar topic, so that it is certain to be 100%', 'To neither, since two hours cannot change a score', 'To a new topic that will not be examined at all'], 'Gains are usually largest where mastery is lowest, provided no other pass mark is in danger.'],
  more: [
    ['You score 90% in English and 45% in Chemistry. Each counts equally, and you have one free evening. What do you do?', ['Revise Chemistry, where more marks can be gained', 'Revise English, because you enjoy it far more', 'Revise neither and hope for the best on the day', 'Copy your best English essay out once again'], 'There is much more room to improve in Chemistry.'],
    ['One topic you barely know is worth 30 marks; another is worth 5. One hour is left. What do you do?', ['Study the 30-mark topic first', 'Study the 5-mark topic, as it is short', 'Spend the hour planning next term', 'Give each topic exactly half the hour'], 'The same hour can earn far more on the bigger topic.'],
    ['You need at least 40% in Section B, where you now score 30%. You score 70% in Section A. Where should you work?', ['On Section B until you clear the minimum', 'On Section A until you reach full marks', 'On neither, and add the two marks together', 'Only on the questions that you happen to like'], 'A minimum you have not reached comes first, whatever your total.']] },

{ n: 8, title: 'Find the missing step', tag: 'Hidden assumptions', skill: 'critical',
  say: [
    ['Someone says, because AI tutors can explain calculus clearly, students no longer need to practise algebra by hand.'],
    ['Look at the gap between the reason and the conclusion.'],
    ['Understanding an explanation is one thing. Doing it quickly, on your own, is another.'],
    ['The argument assumes they are the same. That is the missing premise.'],
    ['And in the exam hall there is no tutor, while later topics still build on algebra.'],
    ['Your key move: ask what must be true for the word because to work.']],
  svg: () => G(0, card(30, 50, 330, 130, ['AI tutors explain', 'calculus clearly'], PANEL, 30) + card(600, 50, 330, 130, ['No need to practise', 'algebra by hand'], PANEL, 30))
    + G(1, L('M366 115 H594', AMB, 6, 'stroke-dasharray="16 14"') + T(480, 96, 'because…?', 28, AMB))
    + G(2, card(110, 214, 330, 76, ['“I understand it”'], '#5b2bb0', 30) + T(480, 265, '≠', 56, BAD, 'middle', 800) + card(520, 214, 330, 76, ['“I can do it”'], '#5b2bb0', 30))
    + G(3, card(120, 306, 720, 46, ['Missing premise: understanding = being able to do'], OK, 26, DEEP), 0, 5)
    + G(4, card(160, 366, 640, 52, ['Exam hall: no tutor. Next topics: still algebra.'], PANEL, 25), 0, 5)
    + move(5, 'what must be true for “because” to work?'),
  task: ['“Because AI tutors can explain calculus clearly, students no longer need to practise algebra by hand.” Which premise is missing?', ['That understanding an explanation means you can do it yourself', 'That AI tutors cost less than employing a human teacher', 'That calculus is a harder subject to learn than algebra', 'That every student owns the same make of mobile phone'], 'The argument treats comprehension as fluent performance under exam conditions.'],
  more: [
    ['“He reads about swimming every day, so he can swim.” This assumes that', ['knowing about a skill is the same as doing it', 'every swimming pool is the same depth all over', 'reading is a much harder thing than swimming', 'he owns a costume that is suitable for swimming'], 'Reading is not practice.'],
    ['“Phones have calculators, so mental arithmetic is useless.” This assumes that', ['a phone is always to hand when numbers matter', 'calculators are all manufactured in Nigeria', 'arithmetic is far older than any mobile phone', 'every student in the class enjoys mathematics'], 'In an exam hall or a market queue, it may not be.'],
    ['“She scored full marks on a practice test, so she will pass.” This assumes that', ['the exam will test the same things in similar conditions', 'the practice test was printed on the usual kind of paper', 'she was the only person who sat the practice test', 'practice tests are always harder than real examinations'], 'If the exam differs, the practice score may not carry over.']] },

{ n: 9, title: 'The leaked question bank', tag: 'Ethics and integrity', skill: 'life',
  say: [
    ['Two days before the exam, a classmate offers you a leaked reasoning question bank, in exchange for your study notes.'],
    ['You know it can disqualify you. What is the other risk?'],
    ['Offers like this are often fake. If you learn their answers, you learn their mistakes.'],
    ['Then the real wording is different, and the shortcut you memorised leads you wrong.'],
    ['Refuse, keep your notes, and tell a trusted adult.'],
    ['Your key move: ask what an offer costs you, even if nobody finds out.']],
  svg: () => G(0, card(40, 40, 300, 120, ['“Leaked bank”', '48 hours to go'], '#5b2bb0', 30, AMB) + L('M356 100 H456 m-22 -18 l24 18 l-24 18', LAV, 8) + L('M456 140 H356 m22 -18 l-24 18 l24 18', DIM, 8) + T(406, 196, 'for your notes', 24, DIM))
    + G(1, card(500, 40, 420, 90, ['Risk 1: disqualification'], PANEL, 30, BAD))
    + G(2, card(500, 150, 420, 90, ['Risk 2: wrong answers,', 'wrong habits'], PANEL, 30, AMB))
    + G(3, card(60, 270, 380, 70, ['memorised: “choose B”'], PALE, 28, DEEP) + T(480, 315, '→', 44, DIM) + card(520, 270, 380, 70, ['new wording: B is wrong'], BAD, 28, DEEP), 0, 4)
    + G(4, tick(110, 304) + card(170, 268, 700, 74, ['Refuse. Keep your notes. Tell a trusted adult.'], OK, 28, DEEP))
    + move(5, 'what does it cost, even unseen?'),
  task: ['A classmate offers a “leaked CBT reasoning bank” 48 hours before the exam in exchange for your study notes. Apart from disqualification, what is a key risk?', ['It may train wrong methods and leave you unready', 'Your classmate may end up with a higher mark than you', 'You would have more pages to read in the two days', 'Your study notes may be returned in the wrong order'], 'Unverified banks can teach faulty methods, and you are exposed when the wording changes.'],
  more: [
    ['What is the best reply to such an offer?', ['Refuse, and tell a teacher or the exam body', 'Accept, but promise to read it only once', 'Share it with everyone so that it is fair', 'Sell your notes for money instead of papers'], 'Taking or passing on leaked material is malpractice.'],
    ['Why can memorised answers fail you in a reasoning test?', ['A small change of wording can change the right answer', 'Examiners never ask about the same topic twice', 'Memory stops working inside a computer hall', 'Reasoning questions do not have right answers'], 'Reasoning items test the method, so the details matter.'],
    ['Which is an honest way to use a study partner?', ['Working through practice questions together beforehand', 'Copying your partner’s answers during the examination', 'Buying your partner’s list of leaked exam questions', 'Letting your partner sit one paper using your name'], 'Learning together before the exam is honest.']] },

{ n: 10, title: 'What do we gain, what do we lose?', tag: 'Policy trade-offs', skill: 'critical',
  say: [
    ['A polytechnic replaces two written exams with one capstone project.'],
    ['What could improve? The project can test whether students apply their skills to a real job.'],
    ['What could get worse? In a group, some may do most of the work while others ride along.'],
    ['Marking can also become a matter of taste.'],
    ['A clear marking guide, agreed in advance, and a record of each person’s work, reduce that cost.'],
    ['Your key move: name one gain and one cost before you judge any change.']],
  svg: () => G(0, card(40, 24, 330, 76, ['2 written exams'], PANEL, 30) + L('M392 62 H540 m-22 -18 l24 18 l-24 18', LAV, 8) + card(580, 24, 340, 76, ['1 capstone project'], '#5b2bb0', 30))
    + L('M480 300 V168 M430 320 H530', DIM, 10) + L('M200 170 H760', PALE, 10)
    + G(1, L('M200 172 v34', DIM, 4) + card(60, 206, 290, 90, ['Gain: applied', 'skills are tested'], OK, 28, DEEP))
    + G(2, L('M760 172 v34', DIM, 4) + card(610, 206, 290, 90, ['Cost: uneven', 'group work'], AMB, 28, DEEP))
    + G(3, card(610, 306, 290, 46, ['Cost: subjective marks'], BAD, 24, DEEP), 0, 5)
    + G(4, card(60, 366, 840, 52, ['Reduce the cost: a rubric and each person’s record'], PANEL, 27), 0, 5)
    + move(5, 'one gain and one cost, then judge'),
  task: ['A polytechnic replaces two written exams with one capstone project. What is one likely trade-off?', ['Applied skill is tested better, but fair grading is harder', 'Students learn nothing, though marking takes no time', 'Every student gets one mark, so nobody can complain', 'Writing improves, but practical skill is never tested'], 'A project shows applied skill, but group effort can be uneven and marking subjective without a tight rubric.'],
  more: [
    ['A school moves all homework online. Which is a likely trade-off?', ['Faster feedback, but pupils without data are left behind', 'No gain of any kind, and no cost of any kind either', 'Every pupil learns faster, with no exception at all', 'Teachers are no longer needed, so the school closes'], 'A fair answer names both a gain and who might lose.'],
    ['What would most reduce unfair marks in a group project?', ['A shared rubric and a record of each person’s work', 'Giving the top mark to whoever speaks the most', 'Letting one member decide the marks for everybody', 'Keeping the marking rules secret until the end'], 'Clear rules and evidence of effort make marking fairer.'],
    ['A town closes one road to make a walkway. Which states the trade-off fairly?', ['Safer walking, but longer journeys for some drivers', 'Safer walking, with no effect on anyone at all', 'Longer journeys for drivers, and no benefit', 'Drivers gain, while walkers lose their safety'], 'It names who gains and who pays.']] }
];
})();
