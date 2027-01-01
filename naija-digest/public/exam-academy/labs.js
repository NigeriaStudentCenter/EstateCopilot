/* Virtual practicals: set up, take readings, read the graph, answer. */
(() => {
'use strict';
const pages = window.XAPages ||= {};
const r = (a, b) => a + Math.random() * (b - a);
const S = (body, h = 220) => `<svg viewBox="0 0 360 ${h}" role="img" aria-label="Apparatus" fill="none" stroke="currentColor" stroke-width="2" font-size="14">${body}</svg>`;
const T = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="currentColor" stroke="none">${s}</text>`;

/* points with a best straight line */
function graph(pts, xl, yl){
  if (pts.length < 2) return '<p class="small">Take at least two readings to draw the graph.</p>';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(0, ...xs), x1 = Math.max(...xs) * 1.08, y0 = Math.min(0, ...ys), y1 = Math.max(0.1, ...ys) * 1.12;
  const X = x => 60 + (x - x0) / (x1 - x0) * 420, Y = y => 250 - (y - y0) / (y1 - y0) * 220;
  const n = pts.length, sx = xs.reduce((a, b) => a + b), sy = ys.reduce((a, b) => a + b), sxx = xs.reduce((a, b) => a + b * b, 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), c = (sy - m * sx) / n;
  const ticks = (lo, hi) => [0, .25, .5, .75, 1].map(f => lo + (hi - lo) * f);
  return `<div class="chart"><svg viewBox="0 0 500 300" role="img" aria-label="${yl} against ${xl}">${ticks(y0, y1).map(v => `<line x1="60" x2="480" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="54" y="${Y(v) + 5}" text-anchor="end">${+v.toPrecision(2)}</text>`).join('')}${ticks(x0, x1).map(v => `<text x="${X(v)}" y="270" text-anchor="middle">${+v.toPrecision(2)}</text>`).join('')}
    <line x1="${X(Math.min(...xs))}" y1="${Y(m * Math.min(...xs) + c)}" x2="${X(Math.max(...xs))}" y2="${Y(m * Math.max(...xs) + c)}" class="tl"/>${pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5"/>`).join('')}<text x="270" y="294" text-anchor="middle">${xl}</text><text x="12" y="16">${yl}</text></svg></div>`;
}

const LABS = [
  {id: 'pendulum', subject: 'Physics', title: 'Simple pendulum', aim: 'Find the acceleration due to gravity, g.', cols: ['Length L (m)', 'Time for 20 swings (s)', 'Period T (s)', 'T² (s²)'],
   plot: {x: 0, y: 3, xl: 'L (m)', yl: 'T² (s²)'},
   setup(box, add){
     box.innerHTML = `<label>String length: <output>0.50</output> m<input type="range" min="20" max="120" step="10" value="50"></label><div class="bench"></div><button type="button">Release and time 20 swings</button>`;
     const s = box.querySelector('input'), bench = box.querySelector('.bench');
     const draw = () => { const L = s.value / 100; box.querySelector('output').textContent = L.toFixed(2); const len = 40 + L * 130; bench.innerHTML = S(`<path d="M60 20 H300"/><g class="swing" style="transform-origin:180px 20px;animation-duration:${(2 * Math.PI * Math.sqrt(L / 9.8)).toFixed(2)}s"><line x1="180" y1="20" x2="180" y2="${20 + len}"/><circle cx="180" cy="${20 + len + 10}" r="10" fill="currentColor"/></g>${T(240, 40, 'retort clamp')}`); };
     s.oninput = draw; draw();
     box.querySelector('button').onclick = () => { const L = s.value / 100, t = 20 * 2 * Math.PI * Math.sqrt(L / 9.8) + r(-.2, .2), p = t / 20; add([+L.toFixed(2), +t.toFixed(1), +p.toFixed(3), +(p * p).toFixed(3)]); };
   },
   ask: () => [{q: 'Use your graph. What value of g do you get, in m/s²? (g = 4π² ÷ gradient)', num: 9.8, tol: .5, why: 'The gradient of T² against L is 4π²/g, about 4.03, which gives g ≈ 9.8 m/s².'},
     {q: 'Why do you time 20 swings rather than one?', o: ['It reduces the error in the period', 'It makes the pendulum faster', 'It changes g', 'It makes the string longer'], why: 'A reaction-time error is shared over 20 periods.'},
     {q: 'When the length is made four times longer, the period becomes', o: ['two times longer', 'four times longer', 'half as long', 'sixteen times longer'], why: 'T depends on the square root of L.'}]},
  {id: 'ohm', subject: 'Physics', title: 'Ohm’s law circuit', aim: 'Find the resistance of resistor X.', cols: ['Current I (A)', 'Voltage V (V)', 'V ÷ I (Ω)'], plot: {x: 0, y: 1, xl: 'I (A)', yl: 'V (V)'},
   setup(box, add){
     const R = Math.round(r(4, 12));
     box.innerHTML = `<label>Rheostat setting<input type="range" min="1" max="30" value="20"></label><div class="bench"></div><button type="button">Record ammeter and voltmeter</button>`;
     const s = box.querySelector('input'), bench = box.querySelector('.bench'), now = () => { const I = 6 / (R + +s.value); return [I, I * R]; };
     const draw = () => { const [I, V] = now(); bench.innerHTML = S(`<path d="M40 60 H100 M140 60 H200 M260 60 H320 V180 H180 M160 180 H40 V60"/><circle cx="120" cy="60" r="20"/>${T(120, 66, 'A')}<rect x="200" y="48" width="60" height="24"/>${T(230, 40, 'X')}<path d="M200 60 V110 H210 M250 110 H260 V60"/><circle cx="230" cy="110" r="20"/>${T(230, 116, 'V')}<path d="M160 165 V195 M180 172 V188"/>${T(170, 212, '6 V')}<rect x="60" y="168" width="70" height="24"/>${T(95, 158, 'rheostat')}${T(120, 106, I.toFixed(2) + ' A')}${T(292, 116, V.toFixed(2) + ' V')}`); };
     s.oninput = draw; draw();
     box.querySelector('button').onclick = () => { const [I, V] = now(), i = +(I + r(-.004, .004)).toFixed(2), v = +(V + r(-.03, .03)).toFixed(2); add([i, v, +(v / i).toFixed(2)]); };
     return {R};
   },
   ask: c => [{q: 'What is the resistance of X, in ohms?', num: c.R, tol: c.R * .07, why: `The gradient of V against I is the resistance, ${c.R} Ω.`},
     {q: 'How is the ammeter connected?', o: ['In series with X', 'In parallel with X', 'Across the battery only', 'Not connected to the circuit'], why: 'The same current must flow through it.'},
     {q: 'A straight V–I line through the origin shows that X', o: ['obeys Ohm’s law', 'is a diode', 'has no resistance', 'gets very hot'], why: 'V is proportional to I.'}]},
  {id: 'titration', subject: 'Chemistry', title: 'Acid–base titration', aim: 'Find the concentration of the sodium hydroxide. Flask: 25.0 cm³ NaOH with phenolphthalein. Burette: 0.100 mol/dm³ HCl.', cols: ['Run', 'Titre (cm³)'],
   setup(box, add){
     const end = +r(20, 27).toFixed(1); let v = 0, run = 1;
     box.innerHTML = `<div class="bench"></div><div class="row">${[5, 1, .1].map(a => `<button type="button" class="alt" data-add="${a}">Add ${a} cm³</button>`).join('')}<button type="button" id="rec">Record titre</button><button type="button" class="alt" id="new">Fresh flask</button></div>`;
     const draw = () => { const pink = v < end - .05; box.querySelector('.bench').innerHTML = S(`<rect x="168" y="10" width="24" height="110"/><rect x="169" y="${11 + v * 3}" width="22" height="${108 - v * 3}" fill="currentColor" fill-opacity=".18" stroke="none"/><path d="M180 120 V132"/><path d="M165 138 V160 L130 205 H230 L195 160 V138 Z"/><path d="M148 182 L130 205 H230 L212 182 Z" fill="${pink ? '#e8479a' : '#cfe3ff'}" fill-opacity="${pink ? '.85' : '.5'}" stroke="none"/>${T(240, 60, 'burette: ' + v.toFixed(1) + ' cm³', 'start')}${T(240, 196, pink ? 'pink' : 'colourless', 'start')}`); };
     box.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { v = Math.min(36, +(v + +b.dataset.add).toFixed(1)); draw(); });
     box.querySelector('#new').onclick = () => { v = 0; draw(); };
     box.querySelector('#rec').onclick = () => { if (v < end - .05){ add(null, 'The solution is still pink: you have not reached the end point.'); return; } if (v > end + .45){ add(null, 'You overshot the end point by too much. Take a fresh flask and go drop by drop near the end.'); return; } add([run++, +v.toFixed(1)]); v = 0; draw(); };
     draw();
     return {end};
   },
   ask: c => [{q: 'What is your average titre, in cm³? (use runs that agree)', num: c.end + .05, tol: .3, why: `The end point is about ${c.end.toFixed(1)} cm³.`},
     {q: 'What is the concentration of the NaOH in mol/dm³? (to 3 decimal places)', num: 0.1 * c.end / 25, tol: .0025, why: `0.100 × ${c.end.toFixed(1)} ÷ 25 = ${(0.1 * c.end / 25).toFixed(3)} mol/dm³.`},
     {q: 'At the end point the indicator changes from', o: ['pink to colourless', 'colourless to pink', 'yellow to red', 'blue to red'], why: 'Phenolphthalein is pink in alkali and colourless once neutral.'}]},
  {id: 'salts', subject: 'Chemistry', title: 'Identify the unknown salt', aim: 'Run tests and name the ions in the salt.', cols: ['Test', 'Observation'],
   setup(box, add){
     const cations = {copper: ['blue-green flame', 'blue precipitate', 'blue precipitate stays'], 'iron(II)': ['no distinct colour', 'dirty green precipitate', 'green precipitate stays'], 'iron(III)': ['no distinct colour', 'reddish-brown precipitate', 'brown precipitate stays'], calcium: ['brick-red flame', 'white precipitate', 'white precipitate stays'], zinc: ['no distinct colour', 'white precipitate', 'white precipitate dissolves'], ammonium: ['no distinct colour', 'no precipitate', 'no precipitate']};
     const names = Object.keys(cations), cat = names[Math.random() * names.length | 0], an = ['chloride', 'sulphate'][Math.random() * 2 | 0];
     const tests = {'Flame test': cations[cat][0], 'A few drops of NaOH': cations[cat][1], 'Excess NaOH': cations[cat][2], 'Warm with NaOH, hold damp red litmus': cat === 'ammonium' ? 'litmus turns blue: pungent gas' : 'no change', 'Dilute HNO₃ then AgNO₃': an === 'chloride' ? 'white precipitate' : 'no precipitate', 'Dilute HCl then BaCl₂': an === 'sulphate' ? 'white precipitate' : 'no precipitate'};
     box.innerHTML = `<p>Your unknown salt is ready in six test tubes.</p><div class="row">${Object.keys(tests).map(t => `<button type="button" class="alt">${t}</button>`).join('')}</div>`;
     box.querySelectorAll('button').forEach(b => b.onclick = () => { add([b.textContent, tests[b.textContent]]); b.disabled = true; });
     return {cat, an, names};
   },
   ask: c => [{q: 'The cation (metal or ammonium ion) is', o: [c.cat, ...c.names.filter(x => x !== c.cat).sort(() => Math.random() - .5).slice(0, 3)], why: `The tests point to ${c.cat}.`},
     {q: 'The anion is', o: [c.an, c.an === 'chloride' ? 'sulphate' : 'chloride', 'carbonate', 'nitrate'], why: c.an === 'chloride' ? 'White precipitate with silver nitrate shows chloride.' : 'White precipitate with barium chloride in acid shows sulphate.'},
     {q: 'Why is nitric acid added before silver nitrate?', o: ['To remove ions such as carbonate that would also precipitate', 'To make the solution warm', 'To supply chloride ions', 'To dissolve the test tube'], why: 'It stops false positives.'}]},
  {id: 'foodtests', subject: 'Biology', title: 'Food tests', aim: 'Find which nutrients are in samples A, B and C.', cols: ['Sample', 'Reagent', 'Observation'],
   setup(box, add){
     const foods = ['starch', 'reducing sugar', 'protein', 'fat'].sort(() => Math.random() - .5);
     const samples = {A: [foods[0]], B: [foods[1], foods[2]], C: [foods[3]]};
     const tests = {'Iodine solution': ['starch', 'blue-black', 'stays brown-yellow'], 'Benedict’s solution, heated': ['reducing sugar', 'brick-red precipitate', 'stays blue'], 'Biuret test': ['protein', 'purple', 'stays pale blue'], 'Ethanol then water': ['fat', 'white emulsion', 'stays clear']};
     box.innerHTML = `<div class="row"><label>Sample<select id="s"><option>A</option><option>B</option><option>C</option></select></label><label>Reagent<select id="g">${Object.keys(tests).map(t => `<option>${t}</option>`).join('')}</select></label><button type="button">Test</button></div>`;
     box.querySelector('button').onclick = () => { const s = box.querySelector('#s').value, g = box.querySelector('#g').value, [food, yes, no] = tests[g]; add([s, g, samples[s].includes(food) ? yes : no]); };
     return {samples};
   },
   ask: c => { const all = ['starch', 'reducing sugar', 'protein', 'fat']; const q = k => { const right = c.samples[k].join(' and '); const wrong = [...all, 'starch and protein', 'protein and fat', 'reducing sugar and starch'].filter(x => x !== right && x.split(' and ').sort().join() !== c.samples[k].slice().sort().join()); return {q: `Sample ${k} contains`, o: [right, ...wrong.sort(() => Math.random() - .5).slice(0, 3)], why: `Only the tests for ${right} were positive.`}; }; return [q('A'), q('B'), q('C')]; }},
  {id: 'osmosis', subject: 'Biology', title: 'Osmosis in potato', aim: 'Find the sugar concentration that matches potato cell sap.', cols: ['Sucrose (mol/dm³)', 'Mass before (g)', 'Mass after (g)', 'Change (%)'], plot: {x: 0, y: 3, xl: 'sucrose (mol/dm³)', yl: 'change in mass (%)'},
   setup(box, add){
     const iso = +r(.28, .45).toFixed(2), done = new Set();
     box.innerHTML = `<p>Put a potato cylinder in a solution, leave it 40 minutes, blot and weigh.</p><div class="row">${[0, .2, .4, .6, .8, 1].map(c => `<button type="button" class="alt" data-c="${c}">${c.toFixed(1)} mol/dm³</button>`).join('')}</div>`;
     box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = +b.dataset.c; if (done.has(c)) return; done.add(c); b.disabled = true; const m = +r(4.6, 5.4).toFixed(2), change = (iso - c) * 24 + r(-.5, .5), after = +(m * (1 + change / 100)).toFixed(2); add([c, m, after, +((after - m) / m * 100).toFixed(1)]); });
     return {iso};
   },
   ask: c => [{q: 'From your graph, at what concentration is there no change in mass? (mol/dm³)', num: c.iso, tol: .07, why: `The line crosses zero near ${c.iso} mol/dm³.`},
     {q: 'Water moved into the potato in pure water by', o: ['osmosis', 'active transport', 'transpiration', 'evaporation'], why: 'Through partially permeable cell membranes.'},
     {q: 'Why are the cylinders blotted before weighing?', o: ['To remove surface liquid that would add to the mass', 'To add sugar', 'To kill the cells', 'To make them longer'], why: 'Only water inside the tissue should count.'}]},
  {id: 'germination', subject: 'Agric', title: 'Seed germination test', aim: 'Compare two batches of maize seed before planting.', cols: ['Batch', 'Day', 'Germinated (of 50)'],
   setup(box, add){
     const final = {'Last season’s seed': Math.round(r(22, 32)), 'New certified seed': Math.round(r(43, 48))}, day = {};
     box.innerHTML = `<p>Fifty seeds of each batch are on damp cotton wool. Count each day.</p><div class="row">${Object.keys(final).map(k => `<button type="button" class="alt">${k}</button>`).join('')}</div><div class="bench"></div>`;
     box.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.textContent; day[k] = Math.min(6, (day[k] || 0) + 1); const n = Math.round(final[k] * [0, 0, .15, .55, .85, .95, 1][day[k]]); box.querySelector('.bench').innerHTML = S(Array.from({length: 50}, (_, i) => { const x = 40 + (i % 10) * 31, y = 30 + Math.floor(i / 10) * 38, up = (i * 37) % 50 < n; return `<circle cx="${x}" cy="${y}" r="7" ${up ? 'fill="currentColor"' : ''}/>${up ? `<path d="M${x} ${y - 7} q8 -10 2 -18" stroke="#1d8a4c"/>` : ''}`; }).join(''), 210); add([k, day[k], n]); if (day[k] === 6) b.disabled = true; });
     return {final};
   },
   ask: c => [{q: 'Germination percentage of the new certified seed on day 6 (%)', num: c.final['New certified seed'] * 2, tol: .5, why: `${c.final['New certified seed']} of 50 is ${c.final['New certified seed'] * 2}%.`},
     {q: 'Germination percentage of last season’s seed on day 6 (%)', num: c.final['Last season’s seed'] * 2, tol: .5, why: `${c.final['Last season’s seed']} of 50 is ${c.final['Last season’s seed'] * 2}%.`},
     {q: 'A farmer who must use the old seed should', o: ['sow more seed per stand', 'sow less seed', 'keep the seed dry in the field', 'plant it deeper than usual'], why: 'A higher seed rate makes up for seeds that will not grow.'}]},
  {id: 'soil', subject: 'Agric', title: 'Soil drainage and water holding', aim: 'Find out which soil is sandy, which is clay and which is loam.', cols: ['Soil', 'First drop after (s)', 'Water drained in 10 min (cm³)', 'Water held (cm³)'],
   setup(box, add){
     const kinds = [['sandy', 8, 72], ['clay', 160, 18], ['loam', 45, 45]].sort(() => Math.random() - .5), map = {X: kinds[0], Y: kinds[1], Z: kinds[2]};
     box.innerHTML = `<p>Pour 100 cm³ of water onto equal amounts of dry soil in a funnel.</p><div class="row">${Object.keys(map).map(k => `<button type="button" class="alt">Soil ${k}</button>`).join('')}</div>`;
     box.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.textContent.slice(-1), [, t, d] = map[k], got = Math.round(d + r(-3, 3)); add([k, Math.round(t * r(.9, 1.1)), got, 100 - got]); b.disabled = true; });
     return {map};
   },
   ask: c => { const find = kind => Object.keys(c.map).find(k => c.map[k][0] === kind), opt = right => [`Soil ${right}`, ...Object.keys(c.map).filter(k => k !== right).map(k => `Soil ${k}`), 'None of them']; return [
     {q: 'Which is the sandy soil?', o: opt(find('sandy')), why: 'Sand drains fastest and holds least.'},
     {q: 'Which is the clay soil?', o: opt(find('clay')), why: 'Clay drains slowly and holds most.'},
     {q: 'Which is best for most crops?', o: opt(find('loam')), why: 'Loam drains well yet holds enough water.'}]; }}
];

pages.labs = el => {
  el.innerHTML = band(head('Virtual practicals', 'Set up the apparatus, take your own readings, then answer the questions a practical paper would ask.')
    + ['Physics', 'Chemistry', 'Biology', 'Agric'].map(s => `<h2 class="gap">${s}</h2><div class="grid">${LABS.filter(l => l.subject === s).map(l => tile('#lab/' + l.id, esc(l.title), esc(l.aim))).join('')}</div>`).join(''));
};
pages.lab = async (el, id) => {
  const lab = LABS.find(l => l.id === id);
  if (!lab) return pages.labs(el);
  el.innerHTML = band(head(esc(lab.title), 'One moment…'));
  if (LABS.find(l => l.subject === lab.subject) !== lab && !await API.open()){ el.innerHTML = enrolFirst(esc(lab.title)); return; }
  el.innerHTML = band(`<p><a href="#labs">Virtual practicals</a> · ${lab.subject}</p><h1>${esc(lab.title)}</h1><p>${esc(lab.aim)}</p>
    <div class="two"><div class="rig"></div><div><h2>Readings</h2><div class="scroll"><table><thead><tr>${lab.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody></tbody></table></div><p class="why no" id="warn" hidden aria-live="polite"></p><button type="button" class="alt" id="clear">Clear readings</button>${lab.plot ? '<div id="plot"></div>' : ''}</div></div>`)
    + band('<h2>Questions</h2><form id="qs"></form>', 'soft');
  let rows = [];
  const draw = () => {
    $('tbody', el).innerHTML = rows.map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
    if (lab.plot) $('#plot', el).innerHTML = graph(rows.map(row => [row[lab.plot.x], row[lab.plot.y]]), lab.plot.xl, lab.plot.yl);
  };
  const add = (row, warning) => { const w = $('#warn', el); w.hidden = !warning; if (warning) w.textContent = warning; if (row){ rows.push(row); draw(); } };
  const context = lab.setup($('.rig', el), add) || {};
  $('#clear', el).onclick = () => { rows = []; draw(); };
  draw();
  const qs = lab.ask(context).map(q => q.o ? {...q, opts: mix(q.o)} : q), form = $('#qs', el);
  form.innerHTML = qs.map((q, i) => `<fieldset class="q"><legend><b>${i + 1}. ${esc(q.q)}</b></legend>${q.o ? `<div class="opts">${q.opts.map((o, k) => `<label class="opt"><input type="radio" name="p${i}" value="${k}"> ${esc(o)}</label>`).join('')}</div>` : `<input type="text" inputmode="decimal" name="p${i}" aria-label="Your answer" style="max-width:220px">`}<div class="fb"></div></fieldset>`).join('') + '<button type="submit">Hand in my practical</button><p class="why" id="score" hidden aria-live="polite"></p>';
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (rows.length < 2){ const s = $('#score', el); s.hidden = false; s.className = 'why no'; s.textContent = 'Take your readings first.'; return; }
    let right = 0;
    qs.forEach((q, i) => {
      const field = $$('fieldset', form)[i], value = new FormData(form).get('p' + i);
      const good = q.o ? value != null && q.opts[value] === q.o[0] : value != null && value.trim() !== '' && Math.abs(Number(value.replace(',', '.').replace('%', '')) - q.num) <= q.tol;
      right += good;
      $('.fb', field).innerHTML = `<p class="why ${good ? '' : 'no'}"><b>${good ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</p>`;
      $$('input', field).forEach(x => x.disabled = true);
    });
    $('[type=submit]', form).hidden = true;
    const s = $('#score', el); s.hidden = false; s.className = 'why'; s.innerHTML = `<b>Practical marked: ${right} of ${qs.length}.</b> <a href="#labs">Another practical</a>`;
    await saveResult({kind: 'lab', label: `Practical: ${lab.title}`, score: `${right} of ${qs.length}`, right, of: qs.length, answers: [], topics: {}});
  };
};
})();
