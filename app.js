{
const app = document.getElementById('app'), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a, f = x => x) => { const s = new Set(); return a.filter(x => !s.has(f(x)) && s.add(f(x))); };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };

/* ---------- 저장 ---------- */
const KEY = 'my-phonics-world-2', NEW = () => ({ done: {}, at: {}, cards: {}, ph: {}, days: [], stars: 0 });
let S = { ...NEW(), name: '', size: 'normal', rate: .85, vo: 'human', tv: 'f', guide: 1, level: 3 };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const applySize = () => document.documentElement.dataset.size = S.size;
const WORDS = {}; LESSONS.forEach(l => l.words.forEach(w => WORDS[w.w] ??= w));
const GAP = [0, 1, 3, 7, 14, 30]; // 맞힐수록 뜸하게 다시 나오는 간격(일)
const meet = w => { if (WORDS[w] && !S.cards[w]) { S.cards[w] = { b: 0, d: today() + 1 }; save(); } };
const mark = (w, ok) => {
  if (!WORDS[w]) return; const c = S.cards[w] || { b: 0, d: 0 };
  if (ok && c.b && c.d > today()) return;
  c.b = ok ? Math.min(5, c.b + 1) : 0; c.d = today() + GAP[c.b]; S.cards[w] = c; save();
};
const markPh = (p, ok) => { const c = S.ph[p] ||= [0, 0]; c[ok ? 0 : 1]++; if (c[0] + c[1] > 12) { c[0] *= .7; c[1] *= .7; } save(); }; // 최근 결과에 무게
const due = () => Object.keys(S.cards).filter(w => WORDS[w] && S.cards[w].d <= today()).sort((a, b) => S.cards[a].b - S.cards[b].b);
const met = () => Object.keys(S.cards).filter(w => WORDS[w]).map(w => WORDS[w]);

/* ---------- 소리 ---------- */
const URLS = {}, audio = new Audio(); let token = 0;
const stop = () => { token++; audio.pause(); try { speechSynthesis.cancel(); } catch {} };
/* ---------- 그림: 기기마다 다른 이모지 대신 앱에 든 그림(pics.js)을 보여 줌. 그림이 없으면 기기 이모지가 그대로 나옴 ---------- */
if (window.EMO) {
  const re = new RegExp('(' + Object.keys(EMO).sort((a, b) => b.length - a.length).map(k => [...k].map(c => c + '\uFE0F?').join('')).join('|') + ')', 'u'), url = {};
  const paint = t => {
    const p = t.parentNode; if (!p || p.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.tagName) || !re.test(t.data)) return;
    const box = document.createElement('x-e');
    t.data.split(re).forEach((s, i) => {
      if (!(i % 2)) { if (s) box.append(s); return; }
      const k = s.replace(/\uFE0F/g, ''), im = new Image(); im.className = 'em'; im.alt = s; im.draggable = false; im.src = url[k] ||= 'data:image/webp;base64,' + EMO[k]; box.append(im);
    });
    t.replaceWith(box.childNodes.length > 1 ? box : box.firstChild);
  };
  const walk = n => { if (n.nodeType === 3) return paint(n); if (n.nodeType !== 1) return; const w = document.createTreeWalker(n, 4), a = []; while (w.nextNode()) a.push(w.currentNode); a.forEach(paint); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.isConnected && walk(n)))).observe(document.body, { childList: true, subtree: true }); walk(document.body);
}
const voice = lang => { try { const v = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang)); return v.find(x => /natural|google|samsung|aria|jenny/i.test(x.name)) || v[0]; } catch {} };
// 소리 파일 받기: 고른 선생님 → 영어 소리 → 다른 선생님 차례로 두 개씩. 끊기면 다시 받고, 받는 동안 화면 위에 알림
const LOAD = { n: 0, all: 0, busy: true, bad: [] }, tch = () => S.tv === 'm' ? 'm' : 'f';
const loadBar = () => {
  const b = $('#sndbar'); if (!b) return;
  b.hidden = !LOAD.busy && !LOAD.bad.length;
  b.innerHTML = LOAD.busy ? `<b>소리를 받고 있어요 (${LOAD.n}/${LOAD.all})</b><span>다 받으면 이 알림이 사라져요. 와이파이를 켜 두세요.</span><i style="width:${LOAD.n / LOAD.all * 100}%"></i>` : '<b>소리를 다 받지 못했어요</b><span>인터넷 연결을 확인해 주세요.</span><button id="sndre">다시 받기</button>';
  if ($('#sndre')) $('#sndre').onclick = () => fetchAll(LOAD.bad);
};
const getJs = f => new Promise(r => { const e = document.createElement('script'); e.src = f; e.onload = () => r(true); e.onerror = () => { e.remove(); r(false); }; document.body.append(e); });
const fetchAll = async list => {
  LOAD.busy = true; LOAD.bad = []; const q = [...list]; loadBar();
  const run = async () => { while (q.length) { const f = q.shift(); let ok = false; for (let k = 0; k < 4 && !ok; k++) { if (k) await new Promise(r => setTimeout(r, 1500 * k)); ok = await getJs(f); } ok ? LOAD.n++ : LOAD.bad.push(f); loadBar(); } };
  await Promise.all([run(), run()]); LOAD.busy = false; loadBar();
};
const FILES = [`teach_${tch()}.js`, ...Array.from({ length: window.WEB || 0 }, (_, i) => `sound${i + 1}.js`), `teach_${tch() === 'm' ? 'f' : 'm'}.js`];
LOAD.all = FILES.length; const loaded = fetchAll(FILES);
const until = async ok => { while (!ok() && LOAD.busy) if (!await pause(100)) return false; return true; }; // 필요한 소리가 올 때까지 기다림
const FILL = { shn: 'shun', el: 'ull', pic: 'pick', nic: 'nick', et: 'it', ho: 'hoe', tel: 'tell', cof: 'cough', doc: 'dock', tor: 'ter' }; // 녹음이 없는 조각은 기기 음성으로
const file = async (n, rate = 1) => {
  if (window.WEB && !await until(() => window.PACK?.[n])) return false;
  if (window.WEB && !window.PACK?.[n]) return n[0] === 'p' && !FILL[n.slice(2)] ? pause(300) : tts(FILL[n.slice(2)] || n.slice(2), 'en-US', rate * .85);
  return play(n, rate);
};
const play = (n, rate) => new Promise(res => {
  const me = token; let t; const end = () => { clearTimeout(t); res(me === token); };
  audio.onended = audio.onerror = end; t = setTimeout(end, 9000);
  const pk = window.PACK?.[n]; // 웹 게시용 묶음이 있으면 그것을 사용
  audio.src = pk ? (URLS[n] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(pk), c => c.charCodeAt(0))], { type: 'audio/wav' }))) : `audio/${n}.wav`;
  audio.preservesPitch = true; audio.defaultPlaybackRate = audio.playbackRate = rate; audio.play().catch(end);
});
const tts = (text, lang, rate) => new Promise(res => {
  const me = token, v = voice(lang); if (!v) return res(me === token);
  const u = new SpeechSynthesisUtterance(text), t = setTimeout(() => res(me === token), 12000);
  u.voice = v; u.lang = v.lang; u.rate = rate; u.onend = u.onerror = () => { clearTimeout(t); res(me === token); }; speechSynthesis.speak(u);
});
// 여우 선생님의 한국어: 녹음(teach_f.js 여자, teach_m.js 남자)을 틀고, 없거나 못 틀면 기기 목소리로 읽음
const SAYNO = Object.fromEntries(Object.keys(window.SAY || {}).map((t, i) => [t, i])), TURL = {};
const ko = async t => {
  t = t.trim(); if (!t) return true;
  const me = token, i = SAYNO[t], v = tch(), dev = () => tts(window.SAY?.[t] || t, 'ko', .95);
  if (i === undefined) return dev();
  if (!await until(() => window.TEACH?.[v])) return false;
  const b = window.TEACH?.[v]?.[i]; if (!b) return dev();
  const r = await new Promise(res => {
    let t; const end = x => () => { clearTimeout(t); res(me === token ? x : 'stop'); };
    audio.onended = end('ok'); audio.onerror = end('bad'); t = setTimeout(end('ok'), 15000);
    audio.src = TURL[v + i] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'audio/ogg' }));
    audio.defaultPlaybackRate = audio.playbackRate = 1; audio.play().catch(e => e.name === 'NotSupportedError' ? end('bad')() : end('ok')());
  });
  return r === 'stop' ? false : r === 'bad' ? dev() : true;
};
const pause = ms => { const me = token; return new Promise(r => setTimeout(() => r(me === token), ms)); };
// play*: 앞 소리를 끊지 않고 이어서 / say*: 앞 소리를 끊고 새로
const human = n => window.CREDITS?.[n]; // 사람이 녹음한 음원인지
const playText = (n, text, slow) => { const r = S.rate * (slow ? .7 : 1); if (human(n) && S.vo === 'human') return file(n, Math.min(1, S.rate + .15) * (slow ? .7 : 1)); return voice('en-US') ? tts(text, 'en-US', r) : file(n, r); };
const playWord = (w, slow) => playText('w_' + w, w, slow), playSeg = s => s.p === '_' ? Promise.resolve(true) : file(s.p[0] === '~' ? 'y_' + s.g : 'p_' + s.p);
const sayWord = (w, slow) => { stop(); return playWord(w, slow); }, saySeg = s => { stop(); return playSeg(s); };
const sayName = g => { stop(); return playText('n_' + g, g.toUpperCase()); };
const saySent = (l, slow) => { stop(); return playText('s_' + l.id, l.sent, slow); };
async function sayBoth(s) { if (await saySeg(s) && await pause(350)) await playWord(s.key); }

/* ---------- 그림 ---------- */
const isV = p => /^(ae|ih|aa|eh|uh|ey|ay|ow|uw|yuw|iy|uu|aw|oy|ao|ar|or|er)$/.test(p);
const cls = s => s.p === '_' ? 'q' : isV(s.p) ? 'v' : '';
const tile = (s, i, x = '') => `<button class="tile ${cls(s)} ${x}" data-i="${i}">${s.g}</button>`;
const pair = g => g.length === 1 ? g.toUpperCase() + ' ' + g : g;
const pic = w => PIC[w] ? `<span class="e" aria-hidden="true">${PIC[w]}</span>` : '';
const SHAPE = { // 입 모양: 너비, 벌림, 이, 혀, 설명
  shut: [62, 0, 0, 0, '두 입술을 붙여요'], bite: [54, 9, 2, 0, '윗니를 아랫입술에 살짝'], tooth: [52, 15, 3, 2, '혀끝을 이 사이로 살짝'],
  tip: [54, 19, 1, 1, '혀끝을 윗잇몸에'], smile: [68, 10, 3, 0, '입꼬리를 옆으로'], hiss: [58, 8, 3, 0, '이를 가볍게 맞대고'], push: [36, 17, 3, 0, '입술을 앞으로 내밀어요'],
  round: [23, 15, 0, 0, '입술을 동그랗게 모아요'], wide: [58, 38, 1, 3, '입을 크게 벌려요'], mid: [54, 23, 1, 3, '턱을 편하게 조금 내려요'], back: [50, 22, 1, 3, '혀 뒤쪽을 올려요'], curl: [36, 18, 1, 4, '혀를 뒤로 당겨요']
};
const MOUTH = { shut: 'm b p', bite: 'f v', tooth: 'th dh', tip: 't d n l el', smile: 'iy ih ey y', hiss: 's z ks', push: 'sh ch j shn', round: 'w uw yuw uu ow kw', wide: 'ae aa ay aw ao', mid: 'eh uh h oy', back: 'k g ng', curl: 'r er ar or' };
function mouth(p) {
  const k = Object.keys(MOUTH).find(k => MOUTH[k].split(' ').includes(p)) || 'mid', [w, h, teeth, tg, cap] = SHAPE[k], id = 'm' + k;
  let inner = '';
  if (h) {
    inner = `<ellipse cx="110" cy="88" rx="${w}" ry="${h}" fill="#6d1f33"/><g clip-path="url(#${id})">`;
    if (tg === 3) inner += `<ellipse cx="110" cy="${88 + h}" rx="${w * .66}" ry="${h * .72}" fill="#ef8495"/>`;
    if (tg === 4) inner += `<path d="M${110 - w * .6} ${88 + h}q${w * .6} -${h * 1.9} ${w * 1.2} 0z" fill="#ef8495"/>`;
    if (tg === 1) inner += `<path d="M${110 - w * .55} ${88 + h}q${w * .1} -${h * 1.7} ${w * .55} -${h * 1.75}t${w * .55} ${h * 1.75}z" fill="#ef8495"/>`;
    if (teeth) inner += `<rect x="${110 - w}" y="${88 - h}" width="${w * 2}" height="${teeth === 3 ? h * .95 : teeth === 2 ? h * 1.7 : h * .5}" fill="#fff"/>` + [-2, -1, 0, 1, 2].map(i => `<path d="M${110 + i * w * .32} ${88 - h}v${teeth === 3 ? h * .95 : h * .5}" stroke="#dfe3ee" stroke-width="2"/>`).join('');
    if (teeth === 3) inner += `<rect x="${110 - w}" y="${88 + h * .1}" width="${w * 2}" height="${h}" fill="#fff"/><path d="M0 ${88 + h * .02}h220" stroke="#a9b0c4" stroke-width="2.5"/>`;
    inner += '</g>'; if (tg === 2) inner += `<ellipse cx="110" cy="93" rx="${w * .5}" ry="10" fill="#ef8495"/><path d="M110 86v12" stroke="#d6667a" stroke-width="2"/>`;
  }
  const W = w + 13, H = h + 15, lips = `M${110 - W} 88Q${110 - W * .5} ${88 - H * 1.25} 110 ${88 - H * .86}Q${110 + W * .5} ${88 - H * 1.25} ${110 + W} 88Q${110 + W * .45} ${88 + H * 1.35} 110 ${88 + H * 1.12}Q${110 - W * .45} ${88 + H * 1.35} ${110 - W} 88z`;
  return `<svg class="mouth" viewBox="0 0 220 168" role="img" aria-label="입 모양: ${cap}"><defs><clipPath id="${id}"><ellipse cx="110" cy="88" rx="${w}" ry="${h}"/></clipPath></defs><rect width="220" height="168" rx="28" fill="#ffe0c7"/><path d="M92 16q18 17 36 0" fill="none" stroke="#e5ac86" stroke-width="5" stroke-linecap="round"/><path d="M${lips.slice(1)}" fill="#e0607a"/><path d="M${110 - W * .4} ${88 + H * .93}q${W * .4} ${H * .22} ${W * .8} 0" fill="none" stroke="#f29aab" stroke-width="4" stroke-linecap="round"/>${inner || `<path d="M${110 - W + 6} 88Q110 95 ${110 + W - 6} 88" fill="none" stroke="#9c2f49" stroke-width="4" stroke-linecap="round"/>`}</svg><b>${cap}</b>`;
}
const confetti = () => { const c = document.createElement('div'); c.className = 'conf'; c.innerHTML = Array.from({ length: 34 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ffdc78', '#ff8fa8', '#6689e8', '#8edbc1'][i % 4]};animation-delay:${Math.random() * .8}s"></i>`).join(''); document.body.append(c); setTimeout(() => c.remove(), 3600); };

/* ---------- 홈 ---------- */
const STICK = [...'🦊🐻🐰🐼🦁🐨🐯🐷🐸🐵🐔🐧🦉🐤🦄🐝🦋🐌🐞🐢🐙🐬🐳🐠🦀🐿🦔🐑🐐🦌🐘🦒🐪🦓🌷🌻🌹🌼🌸🍀🌵🌲🌳🍁🍄🍎🍊🍋🍉🍇🍓🍑🍒🍍🥝🍞🧁🍩🍪🍰🍭🎈🎁🎀🎨🎸🎺🥁⚽🏀🎯🚂🚗🚌✈🚀⛵🏰🌈🌟🎻'];
const HSTICK = [...'🐥🦜🦚🦢🐇🦊🐕🐈🐎🐓🦆🐡🦋🌺🌴🍒🥨🧇🎠🎡🎢🗽🏆👑💎🚇'], stick = l => l.h ? HSTICK[l.n] : STICK[l.n];
const next = () => LESSONS.find(l => !S.done[l.id]), hnext = () => BRIDGE.find(l => !S.done[l.id]), today1 = () => hnext() || next(), doneIn = a => a.filter(l => S.done[l.id]).length;
const pct = m => Math.round(m.lessons.filter(l => S.done[l.id]).length / m.lessons.length * 100);
const rank = () => S.stars >= 600 ? '🧙 소리 마법사' : S.stars >= 250 ? '🦅 단어 여행가' : S.stars >= 60 ? '🌳 소리 탐험가' : '🌱 새싹 탐험가';
const title = l => l.t + (l.part ? ` (${l.part})` : '');
const GAMES = [['listen', '👂', '소리 탐험가', '소리를 듣고 글자 찾기', '#dcefff'], ['match', '🧩', '그림 짝꿍', '그림에 맞는 단어 찾기', '#ffe4ec'], ['build', '🔤', '단어 만들기', '듣고 글자를 차례로 놓기', '#dff5e8'], ['hear', '🐻', '듣고 찾아라', '단어를 듣고 그림 고르기', '#fff4cf'], ['memory', '🃏', '기억력 카드', '단어와 그림 짝 맞추기', '#ebe4ff'], ['same', '🎵', '같은 끝소리', '끝소리가 같은 단어 찾기', '#ffeedd']];
const gameCards = () => GAMES.map(g => `<a class="card play" href="#game-${g[0]}"><span class="ico" style="--c:${g[4]}">${g[1]}</span><span><h3>${g[2]}</h3><p>${g[3]}</p></span></a>`).join('');
// 삼성 브라우저는 화면을 억지로 어둡게 바꾸므로 크롬으로 안내
const samsung = () => /SamsungBrowser/i.test(navigator.userAgent) && !S.sbx;
const chromeTip = () => samsung() ? `<section class="crm" id="crm"><b>크롬에서 열어 주세요</b><p>지금 브라우저에서는 화면이 까맣게 보일 수 있어요. 설치도 크롬에서 해 주세요.</p><div><a class="primary" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">크롬으로 열기</a><button class="soft" id="crc">주소 복사</button><button class="soft" id="crx">닫기</button></div><p class="hint" id="cro" role="status"></p></section>` : '';
const bindTip = () => { if (!$('#crm')) return;
  $('#crx').onclick = () => { S.sbx = 1; save(); $('#crm').remove(); };
  $('#crc').onclick = async () => { const u = location.origin + location.pathname; let ok = true; try { await navigator.clipboard.writeText(u); } catch { ok = false; } if ($('#cro')) $('#cro').textContent = ok ? '복사했어요. 크롬을 열고 주소 칸에 붙여 넣어 주세요.' : '이 주소를 크롬에 적어 주세요: ' + u; };
};
function home() {
  const l = today1(), r = due().length, begun = S.days.length || Object.keys(S.at).length;
  app.innerHTML = `${chromeTip()}<section class="hero"><div><h1>${begun ? '다시 만나 반가워요' : '반가워요'}${S.name ? ', ' + esc(S.name) + '님' : ''}!</h1><p>${l ? `오늘은 <b>${l.m.name}</b>에서 <b>${title(l)}</b>, 5분이면 돼요.` : '모든 여행을 마치셨어요. 게임과 복습으로 기억을 지켜요.'}</p><a class="primary" href="${l ? '#lesson-' + l.id : '#games'}">${l ? S.at[l.id] ? '이어서 하기' : '오늘의 학습 시작' : '게임 하러 가기'} →</a></div><div class="fox" aria-hidden="true">🦊</div></section>
  ${r ? `<div class="head due"><h2>⏰ 잊기 전에 다시 볼 단어 ${r}개</h2><a class="soft" href="#review">3분 복습하기</a></div>` : ''}
  <div class="head"><h2>🧭 한글로 시작하는 영어 읽기</h2><span>아는 한글로 바로 읽어요. 하루 한두 개면 충분해요</span></div>
  <section class="grid steps">${HSTEPS.map((m, i) => `<a class="card mod" href="#step-${m.id}"><span class="ico" style="--c:${m.color}">${m.icon}</span><span class="lv">${i + 1}단계</span><h3>${m.name}</h3><p>${m.sub}</p><div class="progress"><i style="width:${doneIn(m.lessons) / m.lessons.length * 100}%"></i></div><small>${m.lessons.length}개 중 ${doneIn(m.lessons)}개 마침</small></a>`).join('')}</section>
  <div class="head"><h2>🗺️ 파닉스 제대로 배우기</h2><span>알파벳 숲부터 차례로, 소리를 정확하게 익혀요</span></div>
  <section class="grid">${MODULES.map(m => `<a class="card mod" href="#module-${m.id}"><span class="ico" style="--c:${m.color}">${m.icon}</span><span class="lv">${m.level}</span><h3>${m.name}</h3><p>${m.sub}</p><div class="progress"><i style="width:${pct(m)}%"></i></div><small>${m.lessons.length}개 중 ${m.lessons.filter(l => S.done[l.id]).length}개 마침</small></a>`).join('')}</section>
  <div class="head"><h2>🎮 재미있는 소리 게임</h2><span>배운 단어로 놀면서 복습해요</span></div><section class="grid">${gameCards()}</section>
  <div class="head"><h2>🌟 나의 성장</h2><span>${rank()}</span></div>
  <section class="stats"><div class="stat"><b>${S.days.length}일</b><span>공부한 날</span></div><div class="stat"><b>${Object.keys(S.done).length}개</b><span>마친 레슨</span></div><div class="stat"><b>${met().length}개</b><span>만난 단어</span></div><div class="stat"><b>⭐ ${S.stars}</b><span>모은 별</span></div></section>`;
  bindTip();
}
const modulePage = id => list(MODULES[id - 1], next()), stepPage = id => list(HSTEPS[id - 1], hnext());
function list(m, nx) {
  const sub = l => l.words.length ? l.words.map(w => w.w).join(', ') : l.signs ? l.signs.map(x => x.t).join(', ') : l.abbr ? l.abbr.map(x => x.w).join(', ') : l.kind === 'native' ? 'f, v, r, l, th' : l.kind === 'review' ? '배운 단어 모아 풀기' : l.kind === 'abcrev' ? 'A부터 Z까지 확인' : l.letters.map(a => a.key).join(', ');
  app.innerHTML = `<section class="panel"><h1>${m.icon} ${m.name}</h1><p class="lead">${m.sub}. 한 레슨은 5분 정도예요.</p><div class="rows">${m.lessons.map((l, i) => `<a class="lrow ${S.done[l.id] ? 'done' : l === nx ? 'now' : ''}" href="#lesson-${l.id}"><span class="num">${S.done[l.id] ? stick(l) : i + 1}</span><span><b>${title(l)}</b><small>${l === nx ? '지금 할 차례 · ' : ''}${sub(l)}</small></span></a>`).join('')}</div></section><a class="soft" style="background:#fff" href="#home">← 홈으로</a>`;
}

/* ---------- 단계 구성 ---------- */
const CONF = { f: 'p', p: 'f', b: 'v', v: 'b', r: 'l', l: 'r', th: 's', dh: 'd', s: 'sh', z: 'j', j: 'z', ae: 'eh', eh: 'ae', ih: 'iy', iy: 'ih', aa: 'uh', uh: 'aa', sh: 's', ch: 'j' };
const ALLS = uniq([...ABC, ...LESSONS.flatMap(l => l.sounds)], s => s.g + s.p);
const known = n => uniq(LESSONS.slice(0, n + 1).flatMap(l => l.sounds.length ? l.sounds : l.letters || []), s => s.g + s.p);
const poolFor = n => uniq(LESSONS.slice(0, n + 1).flatMap(l => l.words), w => w.w);
const START = () => MODULES[1].lessons.slice(0, 10).flatMap(l => l.words);
function which(s, from, n = 3) {
  const same = x => from.some(y => y.g === x.g && y.p === s.p) || x.p === s.p || x.g === s.g; // 같은 소리를 내는 다른 글자는 보기에서 뺌
  const o = uniq(shuffle(from).filter(x => !same(x)), x => x.g).sort((a, b) => (b.p === CONF[s.p]) - (a.p === CONF[s.p]));
  return { k: 'which', s, opts: shuffle([s, ...o.slice(0, n - 1)]) };
}
const TWINS = ['to two']; // 규칙 밖 단어 가운데 소리가 같은 것
const twin = (a, b) => a.w !== b.w && (TWINS.some(t => t.split(' ').includes(a.w) && t.split(' ').includes(b.w)) || (snd(a) === snd(b)));
const snd = w => w.segs.length < 2 ? w.w : w.segs.filter(s => s.p !== '_').map(s => s.p).join(' ');
function wordOpts(w, pool, n, key) {
  const near = x => [...x.w].filter((c, i) => c === w.w[i]).length - Math.abs(x.w.length - w.w.length);
  const c = uniq(shuffle(pool).filter(x => x[key] !== w[key] && !twin(x, w)), x => x[key]); if (key !== 'ko') c.sort((a, b) => near(b) - near(a));
  return shuffle([w, ...c.slice(0, n - 1)]);
}
/* 한글 과정 */
const base = h => h.replace(/[*–]|\(r\)/g, ''), hanEl = p => `<small class="h${/[*(]/.test(HAN[p]) ? ' far' : ''}">${HAN[p] === '쉿' ? '🤫' : HAN[p]}</small>`;
const htile = (s, i, show) => tile(s, i).replace('</button>', `${show ? hanEl(s.p) : '<small class="h">?</small>'}</button>`);
const hpool = n => uniq(BRIDGE.slice(0, n + 1).flatMap(l => l.words), w => w.w);
const hanName = p => { const h = base(HAN[p]), n = JAMO[h] || h; return n; };
const hanAll = g => uniq([...ABC, ...BRIDGE.flatMap(l => l.rules || [])].filter(s => s.g === g).map(s => base(HAN[s.p]))); // 한 글자가 내는 소리 모두
function buildHan(l) {
  const st = [], pool = hpool(l.n);
  if (l.kind === 'abbr') {
    l.abbr.forEach(x => st.push({ k: 'habbr', x }));
    shuffle(l.abbr).slice(0, 3).forEach(x => st.push({ k: 'habq', x, opts: shuffle([x, ...shuffle(l.abbr.filter(y => y !== x)).slice(0, 2)]) })); return st;
  }
  if (l.kind === 'hsign') {
    l.signs.forEach(x => st.push({ k: 'hsign', x }));
    shuffle(l.signs).slice(0, 4).forEach(x => st.push({ k: 'hsignq', x, opts: shuffle([x, ...shuffle(l.signs.filter(y => y !== x)).slice(0, 2)]) })); return st;
  }
  if (l.kind === 'beat') {
    const Q = (w, n) => ({ k: 'beatq', w, n }), A = g => { const a = ABC.find(x => x.key === g); return { w: a.key, ko: a.ko }; };
    l.words.forEach(w => st.push({ k: 'beat', w })); const ws = shuffle(l.words);
    return [...st, ...shuffle([Q(ws[0], 1), Q(ws[1], 1), Q(WORDS.apple, 2), Q(A('lion'), 2)]), { k: 'speak', w: ws[2] }, { k: 'speak', w: ws[3] }];
  }
  if (l.kind === 'native') {
    const G = g => ALLS.find(s => s.g === g), K = 'f p v b r l th s'.split(' ').map(G), W = w => WORDS[w];
    l.sounds.split(' ').forEach(g => st.push({ k: 'sound', s: G(g) })); shuffle(l.sounds.split(' ')).slice(0, 3).forEach(g => st.push(which(G(g), K)));
    l.pairs.split(',').forEach(p => { const a = p.split(' ').map(W); shuffle(a).forEach(w => st.push({ k: 'hear', w, pool: a })); });
    l.say.split(' ').forEach(w => st.push({ k: 'speak', w: W(w) })); return st;
  }
  const items = l.letters || l.rules, all = uniq(BRIDGE.slice(0, l.n + 1).flatMap(x => x.letters || x.rules || []), s => HAN[s.p]);
  items.forEach(s => st.push(l.letters ? { k: 'hcard', s } : { k: 'hrule', s }));
  if (all.length > 2) shuffle(items).slice(0, 3).forEach(s => st.push({ k: 'hpick', s, opts: shuffle([s, ...uniq(shuffle(all).filter(x => !hanAll(s.g).includes(base(HAN[x.p]))), x => base(HAN[x.p])).sort((x, y) => (isV(y.p) === isV(s.p)) - (isV(x.p) === isV(s.p))).slice(0, 2)]) }));
  const fresh = new Set(items.map(s => s.p));
  l.words.forEach(w => st.push({ k: 'hread', w, show: l.letters ? () => true : s => fresh.has(s.p) || s.p === '_' }));
  const ws = shuffle(l.words), at = i => ws[i % ws.length], hq = w => ({ k: 'hhan', w, opts: wordOpts(w, pool, 3, 'han') });
  st.push(hq(at(0)), { k: 'mean', w: at(1), pool }, hq(at(2)), { k: 'hear', w: at(3), pool }, { k: 'speak', w: at(0) }); return st;
}
function build(l) {
  if (l.h) return buildHan(l);
  const st = [], K = known(l.n);
  if (l.kind === 'abc') {
    l.letters.forEach(s => st.push({ k: 'letter', s }));
    shuffle(l.letters).slice(0, 2).forEach(s => st.push({ k: 'name', s, opts: shuffle([s, ...shuffle(ABC.slice(0, Math.max(6, ABC.indexOf(l.letters.at(-1)) + 1)).filter(x => x !== s)).slice(0, 2)]) }));
    shuffle(l.letters).slice(0, 2).forEach(s => st.push({ k: 'small', s, opts: shuffle([s, ...shuffle(ABC.filter(x => x !== s)).slice(0, 2)]) }));
    shuffle(l.letters).slice(0, 3).forEach(s => st.push(which(s, K.length > 4 ? K : ABC.slice(0, 6))));
    return st;
  }
  if (l.kind === 'abcrev') return shuffle(ABC).slice(0, 12).map((s, i) => i % 3 === 2 ? which(s, ABC) : { k: i % 3 ? 'small' : 'name', s, opts: shuffle([s, ...shuffle(ABC.filter(x => x !== s)).slice(0, 2)]) });
  const pool = uniq([...poolFor(l.n), ...START().slice(0, 12)], w => w.w);
  if (l.kind === 'review') shuffle(l.pool).slice(0, 11).forEach((w, i) => st.push({ k: ['mean', 'hear', 'make'][w.segs.length < 2 ? i % 2 : i % 3], w, pool }));
  else {
    if (l.part !== 2) { if (l.note) st.push({ k: 'note', l }); l.sounds.forEach(s => st.push({ k: 'sound', s })); }
    if (l.sounds.length && K.length > 2) shuffle(uniq(l.sounds, s => s.p)).slice(0, 2).forEach(s => st.push(which(s, K)));
    l.words.forEach(w => st.push({ k: l.kind === 'sight' ? 'sight' : 'blend', w }));
    const ws = shuffle(l.words); if (l.kind !== 'sight') st.push({ k: 'make', w: ws[0] });
    st.push({ k: 'hear', w: ws[1], pool }, { k: 'mean', w: ws[2], pool }, { k: 'mean', w: ws[3], pool }, { k: 'speak', w: ws[0] });
  }
  if (l.sent) st.push({ k: 'sent', l });
  return st;
}

/* ---------- 진행 ---------- */
let run = null, rec = null;
const BACKBTN = '<button class="soft" id="back">이전</button>';
function start(steps, o) { run = { i: 0, right: 0, asked: 0, told: {}, ...o, steps }; document.body.classList.add('study'); step(); }
function step() { stop(); rec?.kill(); const s = run.steps[run.i]; VIEW[s.k](s); }
function frame(text, body, foot = '') {
  const p = Math.round(run.i / run.steps.length * 100);
  app.innerHTML = `<div class="lesson"><div class="bar"><a class="soft" href="${run.exit || '#home'}">나가기</a><div class="progress" role="progressbar" aria-label="진행" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(4, p)}%"></i></div><b>⭐ ${S.stars}</b></div><div class="guide"><span class="f" aria-hidden="true">🦊</span><button class="bubble" id="g">${text}</button></div><div class="stage">${body}</div><div class="foot">${foot}</div></div>`;
  $('#g').onclick = () => { stop(); ko($('#g').textContent); }; scrollTo(0, 0);
}
// 여우 선생님이 한국어로 말한 뒤 영어 소리를 들려줌. 같은 안내는 한 레슨에 한 번만 말함
async function tell(then, key, extra = '') {
  const el = $('#g'); stop();
  if (S.guide && !run.told[key]) { run.told[key] = 1; if (!await ko(el.textContent) || extra && (!await pause(250) || !await ko(extra)) || !el.isConnected || !await pause(200)) return; }
  if (then && el.isConnected) then();
}
function nav(txt = '다음') {
  $('.foot').innerHTML = (run.i ? BACKBTN : '') + `<button class="primary" id="next">${txt} →</button>`; $('#next').onclick = advance;
  if (run.i) $('#back').onclick = () => { run.i--; step(); };
}
function advance() { run.i++; if (run.lesson) { S.at[run.lesson.id] = run.i; save(); } run.i < run.steps.length ? step() : finish(); }
const NOPE = '<button class="soft" id="nope">🤔 모르겠어요</button>'; let gave = false;
function verdict(ok, detail, o = {}) {
  run.asked++; if (ok) { run.right++; S.stars++; save(); $('.bar b').textContent = '⭐ ' + S.stars; }
  if (o.w) mark(o.w, ok); if (o.p) markPh(o.p, ok);
  const f = $('.foot'); f.className = 'foot ' + (ok ? 'ok' : 'no'); f.innerHTML = `<p>${ok ? shuffle(['맞아요! ⭐', '잘하셨어요! ⭐', '정확해요! ⭐'])[0] : gave ? '괜찮아요, 답을 같이 봐요.' : '괜찮아요, 다시 들어 봐요.'} ${detail}</p><button class="primary" id="next">다음 →</button>`;
  $('#say').textContent = $('p', f).textContent; $('.guide .f').textContent = ok ? '🥳' : '🦊'; $('#next').onclick = advance; $('#next').focus({ preventScroll: true }); gave = false;
  const s = run.steps[run.i]; if (!ok && !s.again) run.steps.splice(Math.min(run.steps.length, run.i + 4), 0, { ...s, again: 1 }); // 틀린 문제는 잠시 뒤 한 번 더
}
function choose(text, head, opts, right, html, after) {
  frame(text, `${head}<div class="opts ${opts.length === 4 ? 'four' : ''} ${opts.some(o => html(o).replace(/<[^>]+>/g, '').length > 5) ? 'col' : ''}" style="--n:${opts.length > 4 ? 3 : opts.length}">${opts.map((o, i) => `<button class="opt" data-i="${i}">${html(o)}</button>`).join('')}</div>`, NOPE);
  const done = (ok, b) => { $$('.opt').forEach((x, i) => { x.disabled = true; if (right(opts[i])) x.classList.add('right'); }); if (!ok) b?.classList.add('wrong'); after(ok); };
  $$('.opt').forEach(b => b.onclick = () => done(right(opts[b.dataset.i]), b)); $('#nope').onclick = () => { gave = true; done(false); };
}
const LISTEN = '<button class="listen" id="p" aria-label="소리 다시 듣기">🔊</button>', long = w => w.w.length > 5 || w.segs.length > 4 ? 'long' : '';
const full = w => `<span class="en">${w.w}</span> ${PIC[w.w] || ''} ${w.ko}`, look = w => `${pic(w.w)}<span>${w.ko}</span>`;
async function blend(w, box, done) {
  const ts = $$('.tile', box), off = () => ts.forEach(t => t.classList.remove('on')); stop();
  for (const [i, s] of w.segs.entries()) { if (s.p === '_') continue; off(); ts[i].classList.add('on'); if (!await playSeg(s) || !box.isConnected) return; }
  if (!await pause(250) || !box.isConnected) return;
  ts.forEach(t => t.classList.add('on')); done?.(); await playWord(w.w); off();
}
const soundCard = (s, extra) => `<div class="two"><div class="teach"><button class="big ${isV(s.p) ? 'v' : ''}" id="p" aria-label="${s.g} 소리 듣기">${pair(s.g)}</button><div class="pic" aria-hidden="true">${PIC[s.key] || ''}</div><div class="word">${s.g.includes('–') ? s.key : s.key.replace(s.g, `<em>${s.g}</em>`)}</div></div><div class="teach how">${mouth(s.p)}<p class="tip">${s.tip}</p><div class="row">${extra}<button class="soft" id="k">🔊 단어</button></div></div></div>`;

const VIEW = {
  hcard({ s }) {
    const far = HAN[s.p].includes('*'), n = hanName(s.p);
    frame(`글자 이름은 ‘${NAMES[s.g]}’${s.g === 'z' ? '예요. 우리가 ‘제트’라고 부르는 글자예요.' : ','} 단어 속 소리는 ‘${n}’에 가까워요.`, `<div class="two"><div class="teach"><div class="eq"><button class="big ${isV(s.p) ? 'v' : ''}" id="p" aria-label="${s.g} 소리 듣기">${pair(s.g)}</button><span class="hb">${base(HAN[s.p])}</span></div><p class="tip">이름은 <b>${NAMES[s.g]}${s.g === 'z' ? ' (제트)' : ''}</b>, 소리는 <b>${base(HAN[s.p])}</b></p></div><div class="teach how">${far ? mouth(s.p) + `<p class="tip"><b>한글과 조금 달라요.</b> ${s.tip}</p>` : `<div class="pic" aria-hidden="true">${PIC[s.key] || ''}</div><div class="word">${s.key.replace(s.g, `<em>${s.g}</em>`)}</div><p class="tip">${s.ko}</p>`}<div class="row"><button class="soft" id="nm">🔊 이름</button><button class="soft" id="sn">🔊 소리</button><button class="soft" id="k">🔊 단어</button></div></div></div>`); nav();
    $('#nm').onclick = () => sayName(s.g); $('#sn').onclick = $('#p').onclick = () => saySeg(s); $('#k').onclick = () => sayWord(s.key); tell(() => sayBoth(s), 'H' + s.g);
  },
  hrule({ s }) {
    const w = WORDS[s.key], far = /[*(]/.test(HAN[s.p]);
    frame(s.tip, `<div class="two"><div class="teach"><div class="eq"><button class="big ${isV(s.p) ? 'v' : ''}" id="p" aria-label="${s.g} 소리 듣기">${s.g}</button><span class="hb">${base(HAN[s.p])}</span></div></div><div class="teach how">${far ? mouth(s.p) : `<div class="pic" aria-hidden="true">${PIC[s.key] || ''}</div>`}<div class="word">${s.key}${w?.han ? ` <span class="hw">${w.han}</span>` : ''}</div><div class="row"><button class="soft" id="sn">🔊 소리</button><button class="soft" id="k">🔊 단어</button></div></div></div>`); nav();
    $('#sn').onclick = $('#p').onclick = () => saySeg(s); $('#k').onclick = () => sayWord(s.key); tell(() => sayBoth(s), 'R' + s.g + s.p);
  },
  hpick({ s, opts }) {
    choose('이 글자는 어떤 한글 소리일까요?', `<button class="big ${isV(s.p) ? 'v' : ''}" id="p">${s.g}</button>`, opts, o => o === s, o => `<span class="hp">${base(HAN[o.p])}</span>`, ok => { verdict(ok, `<span class="en">${s.g}</span>는 ‘${base(HAN[s.p])}’ 소리예요.`, { p: s.p }); sayBoth(s); });
    $('#p').onclick = () => saySeg(s); tell(null, 'hpick');
  },
  hread({ w, show }) {
    frame('한글 소리를 이어서 읽어 보세요. 다 읽으셨으면 확인해 볼까요?', `<div class="pic" id="pp" style="visibility:hidden">${PIC[w.w] || '💬'}</div><div class="tiles ${long(w)}">${w.segs.map((s, i) => htile(s, i, show(s))).join('')}</div><p class="ko" id="m"></p><div class="row"><button class="primary" id="b">✨ 읽었어요, 확인</button><button class="soft" id="slow">🐢 천천히</button></div>`); nav();
    const box = $('.tiles'), open = () => { $('#pp').style.visibility = PIC[w.w] ? 'visible' : 'hidden'; $('#m').innerHTML = `<b class="hw">${w.han}</b>${w.han === w.ko ? '' : ' · ' + w.ko}`; $$('.tile', box).forEach((t, i) => $('.h', t).outerHTML = hanEl(w.segs[i].p)); };
    $$('.tile', box).forEach((t, i) => t.onclick = () => { $('.h', t).outerHTML = hanEl(w.segs[i].p); saySeg(w.segs[i]); });
    $('#b').onclick = () => { open(); blend(w, box); }; $('#slow').onclick = () => { open(); sayWord(w.w, 1); }; meet(w.w); tell(null, 'hread');
  },
  hhan({ w, opts }) {
    choose('어떻게 읽을까요?', `<div class="tiles ${long(w)}">${w.segs.map((s, i) => tile(s, i)).join('')}</div><button class="soft" id="hint">💡 한글 힌트</button>`, opts, o => o.w === w.w, o => `<span class="hw">${o.han}</span>`, ok => { verdict(ok, `<span class="en">${w.w}</span> ${PIC[w.w] || ''} ${w.han}`, { w: w.w }); sayWord(w.w); });
    const box = $('.tiles'); $$('.tile', box).forEach((t, i) => t.onclick = () => saySeg(w.segs[i]));
    $('#hint').onclick = () => { $$('.tile', box).forEach((t, i) => $('.h', t) || t.insertAdjacentHTML('beforeend', hanEl(w.segs[i].p))); $('#hint').disabled = true; }; tell(null, 'hhan');
  },
  beat({ w }) {
    const n = w.han.length, c = k => '👏'.repeat(k);
    frame('우리말로는 두 박자지만 영어로는 한 박자예요. ‘으’를 빼고 짧게 끝내 보세요.', `<div class="pic" aria-hidden="true">${PIC[w.w] || ''}</div><div class="beats"><div><small>우리말</small><b class="hw">${w.han}</b><span>${c(n)}</span></div><div class="on"><small>영어</small><b class="en">${w.w}</b><span>👏</span></div></div><div class="row"><button class="soft" id="p">🔊 영어로 듣기</button><button class="soft" id="slow">🐢 천천히</button></div>`); nav();
    $('#p').onclick = () => sayWord(w.w); $('#slow').onclick = () => sayWord(w.w, 1); meet(w.w); tell(() => sayWord(w.w), 'beat');
  },
  beatq({ w, n }) {
    choose('듣고 손뼉을 쳐 보세요. 영어로는 몇 박자일까요?', `<button class="listen" id="p" aria-label="소리 다시 듣기">🔊</button><div class="big w">${w.w}</div>`, [1, 2, 3], o => o === n, o => `<span>${'👏'.repeat(o)}</span><span>${o}박자</span>`, ok => { verdict(ok, `<span class="en">${w.w}</span> ${w.ko}, ${['', '한', '두', '세'][n]} 박자예요.`); sayWord(w.w); }); $('#p').onclick = () => sayWord(w.w); tell(() => sayWord(w.w), 'beatq');
  },
  habbr({ x }) {
    frame('큰 글자만 있는 말은 글자 이름을 차례로 읽어요.', `<div class="tiles">${[...x.w].map((c, i) => `<button class="tile" data-i="${i}">${c}<small class="h">${NAMES[c.toLowerCase()]}</small></button>`).join('')}</div><p class="ko"><b class="hw">${x.han}</b> · ${x.ko}</p><button class="soft" id="p">🔊 이어서 듣기</button>`); nav();
    const ts = $$('.tile'), all = async () => { stop(); for (const [i, c] of [...x.w].entries()) { ts.forEach(t => t.classList.remove('on')); ts[i].classList.add('on'); if (!await playText('n_' + c.toLowerCase(), c) || !ts[i].isConnected) return; } ts.forEach(t => t.classList.remove('on')); };
    ts.forEach((t, i) => t.onclick = () => sayName(x.w[i].toLowerCase())); $('#p').onclick = all; tell(all, 'habbr');
  },
  habq({ x, opts }) { choose('무엇을 뜻할까요?', `<div class="big w">${x.w}</div>`, opts, o => o === x, o => o.ko, ok => verdict(ok, `<span class="en">${x.w}</span> ${x.han}, ${x.ko}`)); tell(null, 'habq'); },
  hsign({ x }) {
    frame('간판을 소리 내어 읽어 보세요.', `<div class="sign bigsign ${x.c}"><span class="en">${x.t}</span></div><p class="ko" id="m"></p><p class="tip" id="tp"></p><div class="row"><button class="primary" id="b">✨ 읽었어요, 확인</button><button class="soft" id="p">🔊 듣기</button></div>`); nav();
    const say = () => { stop(); playText('g_' + x.id, x.t.toLowerCase()); }; $('#p').onclick = say; $('#b').onclick = () => { $('#m').innerHTML = `<b class="hw">${x.han}</b> · ${x.ko}`; $('#tp').textContent = x.tip; say(); }; tell(null, 'hsign');
  },
  hsignq({ x, opts }) { choose('이 간판은 무슨 뜻일까요?', `<div class="sign bigsign ${x.c}"><span class="en">${x.t}</span></div>`, opts, o => o === x, o => o.ko, ok => { verdict(ok, `${x.han}, ${x.ko}`); stop(); playText('g_' + x.id, x.t.toLowerCase()); }); tell(null, 'hsignq'); },
  letter({ s }) {
    frame(`${s.g.toUpperCase()}의 이름과 소리를 들어 보세요.`, soundCard(s, '<button class="soft" id="nm">🔊 이름</button><button class="soft" id="sn">🔊 소리</button>')); nav();
    $('#nm').onclick = () => sayName(s.g); $('#sn').onclick = $('#p').onclick = () => saySeg(s); $('#k').onclick = () => sayWord(s.key);
    tell(async () => { if (await sayName(s.g) && await pause(400) && await playSeg(s) && await pause(400)) playWord(s.key); }, 'L' + s.g, s.tip);
  },
  sound({ s }) {
    frame('소리를 듣고, 입 모양을 따라 해 보세요.', soundCard(s, '<button class="soft" id="sn">🔊 소리</button>')); nav();
    $('#sn').onclick = $('#p').onclick = () => saySeg(s); $('#k').onclick = () => sayWord(s.key); tell(() => sayBoth(s), 'S' + s.g + s.p, s.tip);
  },
  note({ l }) { frame(l.note, `<div class="chips">${l.words.map(w => `<button class="chip" data-w="${w.w}">🔊 ${w.w}</button>`).join('')}</div>`); nav(); $$('.chip').forEach(b => b.onclick = () => sayWord(b.dataset.w)); tell(null, 'note'); },
  name(q) {
    choose('어떤 글자의 이름일까요?', LISTEN, q.opts, o => o.g === q.s.g, o => `<span class="en">${o.g.toUpperCase()}</span>`, ok => { verdict(ok, `이 글자는 <span class="en">${q.s.g.toUpperCase()}</span>예요.`); sayName(q.s.g); });
    $('#p').onclick = () => sayName(q.s.g); tell(() => sayName(q.s.g), 'name');
  },
  small(q) {
    choose('큰 글자의 짝, 작은 글자를 찾아보세요.', `<div class="big">${q.s.g.toUpperCase()}</div>`, q.opts, o => o.g === q.s.g, o => `<span class="en">${o.g}</span>`, ok => { verdict(ok, `<span class="en">${pair(q.s.g)}</span> 짝이에요.`); sayName(q.s.g); }); tell(null, 'small');
  },
  which(q) {
    choose('어떤 글자의 소리일까요?', LISTEN, q.opts, o => o.g === q.s.g, o => `<span class="en">${o.g}</span>`, ok => { verdict(ok, `<span class="en">${q.s.g}</span>, <span class="en">${q.s.key}</span>의 소리예요.`, { p: q.s.p }); sayBoth(q.s); });
    $('#p').onclick = () => saySeg(q.s); tell(() => saySeg(q.s), 'which');
  },
  blend({ w }) {
    frame('글자를 하나씩 눌러 본 다음, 합쳐 보세요.', `<div class="pic" id="pp" style="visibility:hidden">${PIC[w.w] || '💬'}</div><div class="tiles ${long(w)}">${w.segs.map((s, i) => tile(s, i)).join('')}</div><p class="ko" id="m"></p><div class="row"><button class="primary" id="b">✨ 합쳐 듣기</button><button class="soft" id="slow">🐢 천천히</button></div>`); nav();
    const box = $('.tiles'), show = () => { $('#pp').style.visibility = PIC[w.w] ? 'visible' : 'hidden'; $('#m').textContent = w.ko; };
    $$('.tile', box).forEach(t => t.onclick = () => saySeg(w.segs[t.dataset.i])); $('#b').onclick = () => blend(w, box, show); $('#slow').onclick = () => { show(); sayWord(w.w, 1); }; meet(w.w); tell(null, 'blend');
  },
  sight({ w }) {
    frame('이 단어는 모양째 눈에 익혀요.', `<div class="pic">${PIC[w.w] || ''}</div><div class="big w">${w.w}</div><p class="ko">${w.ko}</p><div class="row"><button class="soft" id="p">🔊 다시 듣기</button><button class="soft" id="slow">🐢 천천히</button></div>`); nav();
    $('#p').onclick = () => sayWord(w.w); $('#slow').onclick = () => sayWord(w.w, 1); meet(w.w); tell(() => sayWord(w.w), 'sight');
  },
  make({ w }) {
    const n = w.segs.length, put = []; let mix = shuffle(w.segs.map((_, i) => i)); if (mix.every((x, i) => x === i)) mix.reverse();
    frame('들리는 단어를 글자로 만들어 보세요.', `<div class="row"><button class="soft" id="p">🔊 다시 듣기</button><button class="soft" id="slow">🐢 천천히</button></div><p class="ko">${PIC[w.w] || ''} ${w.ko}</p><div class="tiles ${long(w)}" id="slots"></div><div class="tiles ${long(w)}" id="bank"></div>`, '<p style="font-weight:400">놓은 글자를 다시 누르면 빠져요</p>' + NOPE);
    const end = ok => { $('#slots').innerHTML = w.segs.map((s, i) => tile(s, i)).join(''); $$('#bank button').forEach(b => { b.disabled = true; b.onclick = null; }); verdict(ok, full(w), { w: w.w }); blend(w, $('#slots')); };
    $('#nope').onclick = () => { gave = true; end(false); };
    const draw = () => {
      $('#slots').innerHTML = w.segs.map((_, i) => put[i] != null ? tile(w.segs[put[i]], i) : '<span class="tile slot">&nbsp;</span>').join('');
      $('#bank').innerHTML = mix.map(i => tile(w.segs[i], i).replace('<button', '<button' + (put.includes(i) ? ' disabled' : ''))).join('');
      $$('#slots button').forEach(b => b.onclick = () => { put.splice(b.dataset.i, 1); draw(); });
      $$('#bank button').forEach(b => b.onclick = () => {
        const s = w.segs[b.dataset.i]; put.push(+b.dataset.i); draw(); if (put.length < n) { saySeg(s); return; }
        const ok = put.map(i => w.segs[i].g).join('') === w.w;
        if (!ok) put.forEach((x, i) => { const q = w.segs[i]; if (w.segs[x].g !== q.g && PHONES[q.p]) markPh(q.p, false); });
        end(ok);
      });
    };
    draw(); $('#p').onclick = () => sayWord(w.w); $('#slow').onclick = () => sayWord(w.w, 1); tell(() => sayWord(w.w), 'make');
  },
  hear({ w, pool, n = 3 }) {
    choose('들리는 단어를 골라 보세요.', LISTEN, wordOpts(w, pool, n, 'w'), o => o.w === w.w, o => `<span class="en">${o.w}</span>`, ok => { verdict(ok, full(w), { w: w.w }); sayWord(w.w); }); $('#p').onclick = () => sayWord(w.w); tell(() => sayWord(w.w), 'hear');
  },
  hearpic({ w, pool, n = 3 }) {
    choose('단어를 듣고 그림을 골라 보세요.', LISTEN, wordOpts(w, pool, n, 'ko'), o => o.w === w.w, o => pic(o.w), ok => { verdict(ok, full(w), { w: w.w }); sayWord(w.w); }); $('#p').onclick = () => sayWord(w.w); tell(() => sayWord(w.w), 'hearpic');
  },
  mean({ w, pool, n = 3 }) {
    choose('소리 내어 읽고, 뜻을 골라 보세요.', `<div class="big w">${w.w}</div>`, wordOpts(w, pool, n, 'ko'), o => o.ko === w.ko, look, ok => { verdict(ok, full(w), { w: w.w }); sayWord(w.w); }); tell(null, 'mean');
  },
  picword({ w, pool, n = 3 }) {
    choose('그림에 맞는 단어를 찾아보세요.', `<div class="pic">${PIC[w.w]}</div><p class="ko">${w.ko}</p>`, wordOpts(w, pool, n, 'w'), o => o.w === w.w, o => `<span class="en">${o.w}</span>`, ok => { verdict(ok, full(w), { w: w.w }); sayWord(w.w); }); tell(null, 'picword');
  },
  same({ w, opts, end }) {
    choose('끝소리가 같은 단어를 찾아보세요.', `<button class="big w" id="p">${w.w}</button>`, opts, o => tail(o) === end, o => `<span class="en">${o.w}</span>`, ok => { const a = opts.find(o => tail(o) === end); verdict(ok, `<span class="en">${w.w}</span>, <span class="en">${a.w}</span> 끝소리가 같아요.`); sayWord(w.w).then(async x => { if (x && await pause(250)) playWord(a.w); }); });
    $('#p').onclick = () => sayWord(w.w); tell(() => sayWord(w.w), 'same');
  },
  speak({ w }) { // 녹음은 기기 안에서만 쓰고 저장하지 않음
    frame('듣고 큰 소리로 따라 해 보세요.', `<div class="pic">${PIC[w.w] || ''}</div><div class="big w">${w.w}</div><div class="row"><button class="soft" id="p">🔊 원래 소리</button><button class="soft rec" id="r">🎙️ 녹음하기</button><button class="soft" id="mine" hidden>👂 내 목소리</button></div><p class="hint" id="h" aria-live="polite">녹음해서 두 소리를 비교해 보세요. 목소리는 저장되지 않아요.</p>`); nav();
    $('#p').onclick = () => sayWord(w.w); $('#r').onclick = () => record($('#r'), $('#mine'), $('#h')); tell(() => sayWord(w.w), 'speak');
  },
  sent({ l }) {
    frame('배운 소리로 문장을 읽어 보세요.', `<div class="sent">${l.sent.split(' ').map(x => `<button>${x}</button>`).join('')}</div><p class="ko" id="m"></p><div class="row"><button class="soft" id="p">🔊 문장 듣기</button><button class="soft" id="slow">🐢 천천히</button><button class="soft" id="ko">뜻 보기</button></div>`); nav('마치기');
    $('#p').onclick = () => saySent(l); $('#slow').onclick = () => saySent(l, 1); $('#ko').onclick = () => $('#m').textContent = l.sentKo;
    $$('.sent button').forEach(b => b.onclick = () => { const t = b.textContent.toLowerCase().replace(/[^a-z]/g, ''), w = t === 'i' ? 'I' : t; WORDS[w] || human('w_' + w) ? sayWord(w) : saySent(l, 1); }); tell(null, 'sent');
  },
  memory({ pairs }) {
    const cs = shuffle(pairs.flatMap(w => [{ w, t: 0 }, { w, t: 1 }])); let open = [], got = 0, tries = 0, lock = false;
    frame('카드를 두 장씩 뒤집어 단어와 그림의 짝을 찾으세요.', `<div class="mem">${cs.map((c, i) => `<button class="mc" data-i="${i}" aria-label="뒤집힌 카드 ${i + 1}">?</button>`).join('')}</div>`, '<p id="tr">짝 0개</p>'); const el = $$('.mc');
    const face = (i, up) => { const c = cs[i]; el[i].classList.toggle('up', up); el[i].innerHTML = up ? c.t ? `<span class="e">${PIC[c.w.w]}</span>` : `<span class="en">${c.w.w}</span>` : '?'; el[i].setAttribute('aria-label', up ? c.t ? c.w.ko + ' 그림' : c.w.w : `뒤집힌 카드 ${i + 1}`); };
    el.forEach((b, i) => b.onclick = async () => {
      if (lock || open.includes(i) || b.classList.contains('got')) return; face(i, true); open.push(i); sayWord(cs[i].w.w); if (open.length < 2) return;
      tries++; const [a, z] = open; open = [];
      if (cs[a].w === cs[z].w) { [a, z].forEach(x => el[x].classList.add('got')); got++; S.stars++; mark(cs[a].w.w, true); run.right++; run.asked++; $('#tr').textContent = `짝 ${got}개`; $('.bar b').textContent = '⭐ ' + S.stars; if (got === pairs.length) { run.note = `${tries}번 만에 모두 찾으셨어요.`; nav('마치기'); $('#back')?.remove(); } }
      else { lock = true; await new Promise(r => setTimeout(r, 1500)); lock = false; if (el[a].isConnected) { face(a, false); face(z, false); } }
    }); tell(null, 'memory');
  }
};
async function record(btn, mine, hint) {
  if (rec?.on) { rec.finish(); return; } stop();
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { hint.textContent = '지금은 마이크를 쓸 수 없어요. 녹음 없이 소리 내어 따라 하셔도 좋아요.'; return; }
  const bits = [], r = new MediaRecorder(st), off = () => { clearTimeout(t); st.getTracks().forEach(x => x.stop()); if (r.state !== 'inactive') r.stop(); me.on = false; };
  const me = rec = { on: true, finish: off, kill() { me.dead = true; off(); rec = null; } }, t = setTimeout(off, 5000);
  if (!btn.isConnected) { me.kill(); return; }
  r.ondataavailable = e => bits.push(e.data);
  r.onstop = () => { if (me.dead || !btn.isConnected) return; btn.classList.remove('on'); btn.textContent = '🎙️ 다시 녹음'; hint.textContent = '원래 소리와 내 목소리를 번갈아 들어 보세요.'; const u = URL.createObjectURL(new Blob(bits, { type: r.mimeType })); mine.hidden = false; mine.onclick = () => { stop(); audio.onended = audio.onerror = null; audio.src = u; audio.defaultPlaybackRate = audio.playbackRate = 1; audio.play(); }; mine.onclick(); };
  r.start(); btn.classList.add('on'); btn.textContent = '⏹ 녹음 끝내기'; hint.textContent = '지금 말해 보세요. 5초 뒤에는 저절로 끝나요.';
}
function finish() {
  stop(); const r = run, l = r.lesson, t = today(); if (!S.days.includes(t)) S.days.push(t);
  const first = l && !S.done[l.id]; if (l) { S.done[l.id] = 1; delete S.at[l.id]; S.stars += 3; } save();
  const ws = uniq(r.steps.filter(s => s.w).map(s => s.w), w => w.w), nx = l && (l.h ? BRIDGE[l.n + 1] : LESSONS[l.n + 1]);
  app.innerHTML = `<div class="lesson"><div class="stage"><div class="sticker">${l ? stick(l) : '🏆'}</div><h1 style="font-size:2.1rem">${l ? first ? '새 스티커를 받으셨어요!' : '한 번 더 해내셨어요!' : '참 잘하셨어요!'}</h1><p class="tip">${r.note || (r.asked ? `${r.asked}문제 중 ${r.right}문제를 맞히셨어요.` : '')} 지금까지 모은 별은 ${S.stars}개예요.</p>${ws.length ? `<div class="chips">${ws.slice(0, 12).map(w => `<button class="chip" data-w="${w.w}">${PIC[w.w] || '🔊'} ${w.w}</button>`).join('')}</div>` : ''}<div class="row">${nx ? `<a class="primary" href="#lesson-${nx.id}">다음 레슨 →</a>` : l?.h ? '<a class="primary" href="#games">게임 하러 가기 →</a>' : r.again ? '<button class="primary" id="ag">한 번 더 →</button>' : ''}<a class="soft" href="#home">오늘은 여기까지</a></div></div></div>`;
  $$('.chip').forEach(b => b.onclick = () => sayWord(b.dataset.w)); if ($('#ag')) $('#ag').onclick = r.again; confetti(); run = null; scrollTo(0, 0);
  if (S.guide) ko('참 잘하셨어요!');
}

/* ---------- 게임 ---------- */
const tail = w => { const i = w.segs.findIndex(s => isV(s.p)); return i < 0 ? '' : w.segs.slice(i).filter(s => s.p !== '_').map(s => s.p).join(' '); };
function game(type) {
  const n = S.level, words = uniq([...met(), ...(met().length < 16 ? START() : [])], w => w.w), pics = words.filter(w => PIC[w.w]), again = () => { stop(); game(type); }, o = { again, exit: '#games' };
  if (type === 'memory') { const p = uniq(shuffle(pics), w => w.ko).slice(0, n === 3 ? 4 : n === 4 ? 6 : 8); return start([{ k: 'memory', pairs: p }], o); }
  if (type === 'listen') { const d = LESSONS.filter(l => S.done[l.id]).at(-1), K = d ? known(Math.max(d.n, 1)) : ABC.slice(0, 8); return start(uniq(shuffle(K), s => s.p).slice(0, 8).map(s => which(s, K, n)), o); }
  if (type === 'same') {
    const g = {}; words.filter(w => w.segs.length > 1).forEach(w => tail(w) && (g[tail(w)] ||= []).push(w));
    const q = shuffle(Object.keys(g).filter(k => g[k].length > 1)).slice(0, 8).map(end => { const [w, a] = shuffle(g[end]); return { k: 'same', w, end, opts: shuffle([a, ...shuffle(words.filter(x => tail(x) && tail(x) !== end)).slice(0, n - 1)]) }; }); return start(q, o);
  }
  const src = type === 'build' ? words.filter(w => w.segs.length > 1) : pics, k = { match: 'picword', build: 'make', hear: 'hearpic' }[type];
  start(uniq(shuffle(src), w => w.ko).slice(0, 8).map(w => ({ k, w, pool: pics, n })), o);
}
const picker = (k, a) => `<div class="pick" data-k="${k}">${a.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(S[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const bindPick = after => $$('.pick button').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.k; S[k] = typeof S[k] === 'number' ? +b.dataset.v : b.dataset.v; save(); applySize(); $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); after?.(k); });
function games() { app.innerHTML = `<section class="panel"><h1>🎮 소리 게임</h1><p class="lead">배운 단어가 늘수록 새로운 문제가 나와요.</p><div class="set"><h3>난이도</h3>${picker('level', [[3, '🌱 쉬움'], [4, '🌿 보통'], [6, '🌳 어려움']])}</div></section><section class="grid">${gameCards()}</section>`; bindPick(); }
function review() {
  const d = due(), ws = (d.length ? d.map(w => WORDS[w]) : shuffle(met())).slice(0, 10); if (!ws.length) { location.hash = 'home'; return; }
  const pool = uniq([...met(), ...START()], w => w.w); start(ws.map((w, i) => ({ k: ['mean', 'hear', 'make'][w.segs.length < 2 ? i % 2 : i % 3], w, pool })), { again: due().length > 10 ? review : null });
}

/* ---------- 간판 · 소리표 · 성장 ---------- */
function signs() {
  app.innerHTML = `<section class="panel"><h1>✈️ 여행 간판 거리</h1><p class="lead">먼저 소리 내어 읽어 보고, 간판을 눌러 확인하세요.</p></section>${SIGNS.map(([t, a], i) => `<div class="head"><h2>${['🚏', '🛍️', '🛫', '🏢', '🧳'][i]} ${t}</h2></div><section class="signs">${a.map((s, j) => `<button class="sign ${s[3]}" data-n="${i}_${j}"><span class="en">${s[0]}</span><span class="k"><em>눌러서 확인하기</em></span></button>`).join('')}</section>`).join('')}`;
  $$('.sign').forEach(b => b.onclick = () => { const [i, j] = b.dataset.n.split('_'), s = SIGNS[i][1][j]; $('.k', b).innerHTML = `<b>${s[1]}</b><i class="hw">${SIGNKO[i][j]}</i><small>${s[2]}</small>`; stop(); playText('g_' + b.dataset.n, s[0].toLowerCase()); });
}
function sounds() {
  const G = [['알파벳', ABC], ['두 글자 이상 자음', ALLS.filter(s => s.g.length > 1 && !isV(s.p))], ['긴 모음과 모음 짝', ALLS.filter(s => (s.g.length > 1 || s.g === 'y') && isV(s.p))]];
  app.innerHTML = `<section class="panel"><h1>🔤 소리표</h1><p class="lead">누르면 글자 소리와 대표 단어가 이어서 나와요. 분홍 칸은 모음이에요. 한글은 가장 가까운 소리이고, 점선이 있으면 한글과 꽤 달라요.</p>${G.map(([t, a], i) => `<h2>${t}</h2><div class="chart">${a.map((s, j) => `<button class="${isV(s.p) ? 'v' : ''}" data-n="${i}_${j}"><span class="en">${pair(s.g)}</span><b class="hc${/[*(]/.test(HAN[s.p]) ? ' far' : ''}">${base(HAN[s.p])}</b>${pic(s.key)}<small>${s.key}</small></button>`).join('')}</div>`).join('')}</section>`;
  $$('.chart button').forEach(b => b.onclick = () => { const [i, j] = b.dataset.n.split('_'); sayBoth(G[i][1][j]); });
}
function growth() {
  const ph = Object.entries(S.ph).filter(([p]) => PHONES[p]).map(([p, [a, b]]) => ({ s: ALLS.find(s => s.p === p), r: a / (a + b), n: a + b })).filter(x => x.s && x.n >= 1), weak = ph.filter(x => x.r < .75).sort((a, b) => a.r - b.r).slice(0, 6), good = ph.filter(x => x.r >= .75 && x.n >= 2);
  const chips = a => a.map(x => `<button class="chip" data-p="${x.s.p}">🔊 ${x.s.g}</button>`).join('');
  app.innerHTML = `<section class="panel"><h1>🌱 나의 성장</h1><p class="lead">${rank()} · 별 ${S.stars}개 · 공부한 날 ${S.days.length}일</p>
  <h2>더 들어 볼 소리</h2>${weak.length ? `<div class="chips l">${chips(weak)}</div><p style="margin-top:.8rem"><button class="primary" id="w">이 소리만 연습하기 →</button></p>` : `<p class="lead">${ph.length ? '지금은 특별히 약한 소리가 없어요.' : '문제를 풀면 헷갈리는 소리를 찾아 드려요.'}</p>`}
  ${good.length ? `<h2>자신 있는 소리</h2><div class="chips l">${chips(good)}</div>` : ''}
  ${[['한글로 읽기 스티커', BRIDGE], ['파닉스 스티커', LESSONS]].map(([t, a]) => `<h2>${t} (${doneIn(a)} / ${a.length})</h2><div class="album">${a.map(l => S.done[l.id] ? `<span>${stick(l)}</span>` : `<span class="no">${l.n + 1}</span>`).join('')}</div>`).join('')}</section>
  <section class="panel" id="set"><h2>⚙️ 설정</h2><div class="set"><h3>소리가 안 들리나요?</h3><button class="soft" id="stb">🔊 소리 확인</button><p class="hint" id="sto" role="status">누르면 여우 선생님이 말해요.</p></div><div class="set"><h3><label for="nm">부르는 이름</label></h3><input id="nm" maxlength="12" autocomplete="off" placeholder="예: 영숙" value="${esc(S.name)}"></div>
  <div class="set"><h3>글자 크기</h3>${picker('size', [['normal', '보통'], ['big', '크게'], ['huge', '아주 크게']])}</div>
  <div class="set"><h3>영어 빠르기</h3>${picker('rate', [[1, '보통'], [.85, '조금 천천히'], [.7, '천천히']])}</div>
  <div class="set"><h3>영어 목소리</h3>${picker('vo', [['human', '녹음된 목소리 (권장)'], ['device', '기기 목소리']])}<p class="hint">‘녹음된 목소리’는 어느 기기에서나 똑같이 들려요. ‘기기 목소리’는 이 기기에 들어 있는 목소리라 기기마다 달라요. <a href="#credits" style="text-decoration:underline">음원과 그림 출처 보기</a></p></div>
  <div class="set"><h3>여우 선생님의 한국어 안내</h3>${picker('guide', [[1, '켜기'], [0, '끄기']])}</div>
  <div class="set"><h3>여우 선생님 목소리</h3>${picker('tv', [['f', '여자 선생님'], ['m', '남자 선생님']])}<p class="hint">누르면 바로 들어 볼 수 있어요.</p></div></section>
  <section class="panel"><h2>👨‍👩‍👧 가족 메뉴: 기록 옮기기</h2><p class="hint" style="margin:0 0 .7rem">기록은 이 기기에만 저장돼요. 다른 기기로 옮기려면 아래 글자를 복사해 그 기기의 같은 칸에 붙여 넣고 ‘불러오기’를 누르세요.</p><textarea id="bk" aria-label="학습 기록 코드" spellcheck="false">${btoa(encodeURIComponent(JSON.stringify(S)))}</textarea><p class="row" style="justify-content:flex-start;margin-top:.7rem"><button class="soft" id="cp">복사하기</button><button class="soft" id="ld">불러오기</button><button class="soft" id="rs">처음부터 다시</button></p><p class="hint" id="ms" aria-live="polite"></p></section>`;
  $('#stb').onclick = async () => {
    const o = $('#sto'), v = tch(); stop();
    if (!window.TEACH?.[v]) { o.textContent = LOAD.busy ? `아직 소리를 받는 중이에요 (${LOAD.n}/${LOAD.all}). 조금 뒤에 다시 눌러 주세요.` : '소리 파일을 받지 못했어요. 인터넷을 확인하고 앱을 닫았다가 다시 열어 주세요.'; return; }
    let err = ''; const a = audio, f = () => err = 'E' + (a.error?.code || 0); a.addEventListener('error', f);
    const p = a.play; a.play = function () { const r = p.call(this); r.catch(e => err ||= e.name); return r; };
    o.textContent = '지금 말하고 있어요…'; const go = await ko('듣고 큰 소리로 따라 해 보세요.'); delete a.play; a.removeEventListener('error', f);
    if (!o.isConnected || !go) return;
    o.textContent = err ? `이 기기에서 소리를 틀지 못했어요. (알림 번호: ${err})` : '앱은 소리를 끝까지 틀었어요. 안 들렸다면 기기의 음량 단추를 누른 뒤 ‘미디어’ 소리를 올리고, 블루투스 이어폰이 연결되어 있는지 봐 주세요.';
  };
  bindPick(k => { if (k === 'vo' || k === 'rate') sayWord('train'); if (k === 'tv') { stop(); ko('듣고 큰 소리로 따라 해 보세요.'); } }); $('#nm').oninput = e => { S.name = e.target.value.trim(); save(); };
  $$('.chip').forEach(b => b.onclick = () => sayBoth(ALLS.find(s => s.p === b.dataset.p)));
  if (weak.length) $('#w').onclick = () => { const K = uniq([...ph.map(x => x.s), ...ABC], s => s.g + s.p); start(shuffle([...weak, ...weak]).slice(0, 10).map(x => which(x.s, K)), { exit: '#growth' }); };
  const ms = t => $('#ms').textContent = t;
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText($('#bk').value); ms('복사했어요.'); } catch { $('#bk').select(); ms('글자를 골라 두었어요. 길게 눌러 복사하세요.'); } };
  let sure = 0; const twice = (id, q, f) => { if (sure !== id) { sure = id; ms(q); } else { sure = 0; f(); } };
  $('#ld').onclick = () => { let d; try { d = JSON.parse(decodeURIComponent(atob($('#bk').value.trim()))); if (!d.done || !d.cards || !Array.isArray(d.days)) throw 0; } catch { ms('기록 코드가 맞지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요.'); return; } twice(1, '지금 기록이 붙여 넣은 기록으로 바뀌어요. 한 번 더 누르면 불러와요.', () => { S = { ...S, ...NEW(), ...d }; save(); applySize(); growth(); $('#ms').textContent = '불러왔어요.'; }); };
  $('#rs').onclick = () => twice(2, '별, 스티커, 배운 단어가 모두 지워져요. 한 번 더 누르면 지워요.', () => { S = { ...S, ...NEW() }; save(); location.hash = 'home'; });
}

function credits() {
  const c = Object.entries(window.CREDITS || {}).filter(([, x]) => !x[0].startsWith('Kokoro')), by = {}; c.forEach(([n, x]) => (by[x[0]] ||= []).push([n, x])); const nm = n => n.startsWith('n_') ? n.slice(2).toUpperCase() + ' (이름)' : n.startsWith('p_') ? '/' + PHONES[n.slice(2)] + '/' : n.slice(2);
  app.innerHTML = `<section class="panel"><h1>음원과 그림 출처</h1><p class="lead">아래 소리는 Freesound와 위키미디어 공용에 공개된 사람의 녹음이에요. 앞뒤 빈 소리를 자르고, 잡음을 줄이고, 음량을 맞췄어요. L 소리는 low의 첫소리를 잘라 썼어요. CC BY-SA 녹음은 고친 파일도 같은 조건으로 나누고, CC BY-NC 녹음은 돈을 버는 데 쓸 수 없어요. 여기 없는 소리(단어, 문장, 간판, 알파벳 이름, 그리고 낱소리 가운데 b, tion, le)는 사람이 아니라 AI 음성 <a style="text-decoration:underline" href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noopener">Kokoro-82M</a>(af_heart, Apache-2.0)으로 만들었어요. 여우 선생님의 한국어 안내도 AI 음성 <a style="text-decoration:underline" href="https://huggingface.co/Supertone/supertonic-3" target="_blank" rel="noopener">Supertonic 3</a>(Supertone, OpenRAIL-M)으로 만들었어요. 그림은 마이크로소프트가 공개한 <a style="text-decoration:underline" href="https://github.com/microsoft/fluentui-emoji" target="_blank" rel="noopener">Fluent Emoji</a>(MIT, © Microsoft Corporation)의 크기를 줄여 썼어요.</p>${Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([u, a]) => `<h2>${esc(u)}</h2><p>${a.map(([n, x]) => `<a style="text-decoration:underline" href="${esc(x[2])}" target="_blank" rel="noopener">${esc(nm(n))}</a> <small>${esc(x[1])}</small>`).join(', ')}</p>`).join('')}<h2>라이선스 전문</h2><p>${[['CC BY-SA 3.0', 'by-sa/3.0'], ['CC BY-SA 4.0', 'by-sa/4.0'], ['CC BY 4.0', 'by/4.0'], ['CC BY-NC 4.0', 'by-nc/4.0']].map(([t, h]) => `<a style="text-decoration:underline" href="https://creativecommons.org/licenses/${h}/" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p></section>`;
}

/* ---------- 이동 ---------- */
const PAGES = { home, games, signs, sounds, growth, credits, settings: growth };
function route() {
  stop(); rec?.kill(); run = null; document.body.classList.remove('study'); const h = location.hash.slice(1) || 'home'; let m;
  if (m = h.match(/^lesson-(.+)$/)) { const l = [...BRIDGE, ...LESSONS].find(x => x.id === m[1]); if (l) { const st = build(l), i = S.at[l.id] || 0; start(st, { lesson: l, i: i < st.length ? i : 0, exit: (l.h ? '#step-' : '#module-') + l.m.id }); } else home(); }
  else if ((m = h.match(/^module-([1-6])$/))) modulePage(+m[1]);
  else if ((m = h.match(/^step-([1-4])$/))) stepPage(+m[1]);
  else if ((m = h.match(/^game-(\w+)$/)) && GAMES.some(g => g[0] === m[1])) game(m[1]);
  else if (h === 'review') review(); else (PAGES[h] || home)();
  scrollTo(0, 0); if (h === 'settings') $('#set').scrollIntoView(); $$('nav a').forEach(a => a.hash === '#' + (h === 'settings' ? 'growth' : PAGES[h] ? h : 'home') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
const szd = $('#szd'), sizes = () => { $('#szo').innerHTML = [['normal', '보통'], ['big', '크게'], ['huge', '아주 크게']].map(([v, t]) => `<button data-v="${v}" aria-pressed="${S.size === v}">${t}<span aria-hidden="true">${S.size === v ? '✓' : ''}</span></button>`).join(''); $$('#szo button').forEach(b => b.onclick = () => { S.size = b.dataset.v; save(); applySize(); sizes(); $(`#szo [data-v=${S.size}]`).focus(); $$('.pick[data-k=size] button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === S.size)); }); };
$('#szb').onclick = () => { sizes(); szd.showModal(); }; $('#szc').onclick = () => szd.close(); szd.onclick = e => { if (e.target === szd) szd.close(); };
$('.tools a').onclick = () => { if (location.hash === '#settings') $('#set').scrollIntoView(); };
applySize(); try { speechSynthesis.getVoices(); } catch {} addEventListener('hashchange', route); route();
// 처음 여는 기기는 소리를 다 받은 뒤에 저장을 시작해 같은 파일을 두 번 받지 않게 함
if (window.WEB && 'serviceWorker' in navigator && /^http/.test(location.protocol) && !/claude/.test(location.hostname)) (navigator.serviceWorker.controller ? Promise.resolve() : loaded).then(() => navigator.serviceWorker.register('sw.js')).catch(() => {});
}
