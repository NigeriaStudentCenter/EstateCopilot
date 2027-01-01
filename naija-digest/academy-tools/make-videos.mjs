// Makes the lesson videos from lessons.js and tasks.js in the academy's private server folder
// (EXAM_SERVER, default ~/code/exam-academy-api). Videos go there, because students pay for them; posters go on the website.
// After a change, run its make/build.js and publish the server.
//   node academy-tools/make-videos.mjs                     everything not yet made
//   node academy-tools/make-videos.mjs week-2 task-17      only these (made again if they exist)
//   SHOTS=dir node academy-tools/make-videos.mjs  still pictures of every step, no video
// Needs Chrome, ffmpeg and an Azure Speech key (SPEECH_KEY, SPEECH_REGION) in the environment
// or in the file named by SPEECH_ENV.
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const here = import.meta.dirname;
const site = path.join(here, '../public/exam-academy');
const server = process.env.EXAM_SERVER || path.join(os.homedir(), 'code/exam-academy-api');
const media = path.join(server, 'media');
const window = {};
for (const f of ['lessons.js', 'tasks.js']) new Function('window', fs.readFileSync(path.join(server, 'lessons', f), 'utf8'))(window);
const nameOf = l => l.id || 'week-' + l.n;
const only = process.argv.slice(2);
const lessons = [...window.LESSONS, ...window.TASKS].filter(l => only.length ? only.includes(nameOf(l)) : !fs.existsSync(path.join(media, nameOf(l) + '.mp4')));
const SHOTS = process.env.SHOTS;

const envFile = process.env.SPEECH_ENV || path.join(os.homedir(), 'code/Claude Project/deck2video/.env');
const env = { ...process.env };
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
  const m = line.match(/^(SPEECH_KEY|SPEECH_REGION)=["']?([^"'\s]+)/);
  if (m) env[m[1]] ??= m[2];
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'lesson-video-'));
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let spokeAt = 0;
async function speak(text, file){
  /* the free voice tier allows 20 requests a minute */
  await new Promise(r => setTimeout(r, Math.max(0, spokeAt + 3100 - Date.now())));
  spokeAt = Date.now();
  const ssml = `<speak version='1.0' xml:lang='en-NG'><voice name='en-NG-EzinneNeural'><prosody rate='-4%'>${xml(text)}</prosody></voice></speak>`;
  for (let attempt = 0; attempt < 8; attempt++){
    const res = await fetch(`https://${env.SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: 'POST', body: ssml,
      headers: { 'Ocp-Apim-Subscription-Key': env.SPEECH_KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm', 'User-Agent': 'lesson-narration' } });
    if (res.ok) return fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    if (res.status !== 429) throw new Error('speech ' + res.status);
    await new Promise(r => setTimeout(r, 5000 * (attempt + 1)));
  }
  throw new Error('speech: too many requests');
}
const seconds = file => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
const ffmpeg = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });

/* ---------- the drawing page ---------- */
const page = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@600;700;800&family=Source+Sans+3:wght@400;600;700&display=block">
<style>
body{margin:0;width:1280px;height:720px;background:#240f52;color:#f2ecff;font-family:"Source Sans 3",sans-serif;overflow:hidden}
header{display:flex;align-items:center;gap:14px;height:76px;padding:0 44px;background:#1b0b40;font:800 27px "Schibsted Grotesk",sans-serif}
header span{margin-left:auto;font-weight:600;font-size:22px;color:#c3b4e6}
svg.stage{display:block;margin:12px auto 0;width:1124px;height:515px}
svg text{font-family:"Source Sans 3",sans-serif}
.cap{position:absolute;left:0;right:0;bottom:0;height:104px;display:flex;align-items:center;justify-content:center;padding:0 70px;background:#150a30;font-size:29px;line-height:1.28;text-align:center}
.title{position:absolute;inset:76px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px;background:#240f52}
.title small{font:700 28px "Schibsted Grotesk";color:#b794ff}.title h1{font:800 66px/1.12 "Schibsted Grotesk";margin:18px 0}.title p{font-size:32px;color:#c3b4e6;margin:0}
</style>
<header><svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#b794ff"/><circle cx="20" cy="20" r="11.5" fill="#ece2ff"/><circle cx="21" cy="21" r="5.5" fill="#240f52"/></svg>Exam Academy<span id="week"></span></header>
<svg class="stage" viewBox="0 0 960 440" id="stage"></svg><div class="cap" id="cap"></div>
<div class="title" id="title"><small id="k"></small><h1 id="h"></h1><p id="t"></p></div>`;

/* step < 0 shows the title card; t is the time since the step began */
const drawFn = `window.draw = (step, t) => {
  for (const e of document.querySelectorAll('#stage [data-on]')){
    const on = +e.dataset.on, off = e.dataset.off === undefined ? 99 : +e.dataset.off;
    const shown = step >= on && step < off;
    e.style.display = shown ? '' : 'none';
    if (!shown) continue;
    const q = step === on ? Math.max(0, Math.min(1, (t - +e.dataset.d) / .45)) : 1;
    const k = 1 - Math.pow(1 - q, 3);
    e.style.opacity = k;
    e.style.transform = 'translateY(' + (1 - k) * 18 + 'px)';
  }
};`;

const profile = fs.mkdtempSync(path.join(work, 'chrome-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=9378', '--user-data-dir=' + profile, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
process.on('exit', () => { chrome.kill(); try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 }); } catch {} });
for (let i = 0; i < 50 && !target; i++){
  await sleep(300);
  try { target = (await (await fetch('http://127.0.0.1:9378/json')).json()).find(x => x.type === 'page'); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0;
const pending = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending[m.id]){ pending[m.id](m.result); delete pending[m.id]; } };
const cdp = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const run = async expression => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'page error');
  return r.result?.value;
};
await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
const pageFile = path.join(work, 'page.html');
fs.writeFileSync(pageFile, page);
await cdp('Page.navigate', { url: 'file://' + pageFile });
await sleep(2500);
await run(drawFn);
const shot = async file => fs.writeFileSync(file, Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 95 })).data, 'base64'));

fs.mkdirSync(path.join(site, 'videos'), { recursive: true });
fs.mkdirSync(media, { recursive: true });
const FPS = 25, LEAD = 1.6, GAP = .45, TAIL = 1.4;
for (const l of lessons){
  const name = nameOf(l), label = l.id ? `Week ${l.n} · Task ${l.k} of 10` : l.n ? `Week ${l.n} of 10` : 'Start here';
  await run(`document.getElementById('week').textContent=${JSON.stringify(label)};
    document.getElementById('k').textContent=${JSON.stringify(label + ' · ' + l.tag)};
    document.getElementById('h').textContent=${JSON.stringify(l.title)};
    document.getElementById('t').textContent='Watch, then try the task yourself.';
    document.getElementById('stage').innerHTML=${JSON.stringify(l.svg())};
    document.fonts.ready.then(()=>1)`);
  const frames = [];
  const frame = async duration => { const f = path.join(work, `${name}_${frames.length}.jpg`); await shot(f); frames.push([f, duration]); return f; };

  await run(`document.getElementById('title').style.display='';document.getElementById('cap').textContent=''`);
  await sleep(150);
  const titleShot = await frame(LEAD);
  await run(`document.getElementById('title').style.display='none'`);

  if (SHOTS){
    fs.mkdirSync(SHOTS, { recursive: true });
    for (let s = 0; s < l.say.length; s++){
      await run(`draw(${s}, 9);document.getElementById('cap').textContent=${JSON.stringify(l.say[s][0])}`);
      await sleep(40);
      await shot(path.join(SHOTS, `${name}-${s}.jpg`));
    }
    continue;
  }

  const audio = [path.join(work, `${name}_lead.wav`)];
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(LEAD), audio[0]]);
  for (let s = 0; s < l.say.length; s++){
    const [caption, spoken] = l.say[s];
    const raw = path.join(work, `${name}_s${s}.wav`), padded = path.join(work, `${name}_p${s}.wav`);
    await speak(spoken || caption, raw);
    const length = seconds(raw) + (s === l.say.length - 1 ? TAIL : GAP);
    ffmpeg(['-i', raw, '-af', 'apad', '-t', length.toFixed(3), padded]);
    audio.push(padded);
    await run(`document.getElementById('cap').textContent=${JSON.stringify(caption)}`);
    const moving = Math.min(Math.ceil(1.5 * FPS), Math.floor(length * FPS) - 1);
    for (let i = 0; i < moving; i++){ await run(`draw(${s}, ${i / FPS})`); await frame(1 / FPS); }
    await run(`draw(${s}, 9)`);
    await frame(length - moving / FPS);
  }

  const list = path.join(work, `${name}_frames.txt`), sound = path.join(work, `${name}_audio.txt`);
  fs.writeFileSync(list, frames.map(([f, d]) => `file '${f}'\nduration ${d.toFixed(4)}`).join('\n') + `\nfile '${frames.at(-1)[0]}'\n`);
  fs.writeFileSync(sound, audio.map(f => `file '${f}'`).join('\n'));
  const out = path.join(media, name + '.mp4');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-f', 'concat', '-safe', '0', '-i', sound,
    '-vf', `fps=${FPS},format=yuv420p`, '-c:v', 'libx264', '-crf', l.id ? '27' : '24', '-preset', 'slow', '-c:a', 'aac', '-b:a', l.id ? '48k' : '64k', '-shortest', '-movflags', '+faststart', out]);
  if (!l.id) ffmpeg(['-i', titleShot, '-q:v', '4', path.join(site, 'videos', name + '.jpg')]);
  /* frames are only needed until the video is written */
  for (const f of fs.readdirSync(work)) if (f.startsWith(name + '_')) fs.rmSync(path.join(work, f));
  console.log(`${name}: ${seconds(out).toFixed(1)}s, ${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} MB`);
}
ws.close();
chrome.kill();
await sleep(300);
fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
process.exit(0);
