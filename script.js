const POOLS = {
  en: [
    'the','be','to','of','and','a','in','that','have','it','for','not','on','with','he','as','you','do','at','this',
    'but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would','there','what',
    'make','can','like','time','no','just','know','take','people','into','year','your','good','some','could','see',
    'other','than','then','now','look','only','come','over','think','also','back','after','use','two','how','work',
    'first','well','way','even','new','want','because','day','most','great','hand','high','place','hold','turn',
    'learn','point','city','play','small','number','always','move','live','night','world','story','left','right','read'
  ],
  uz: [
    'va','bu','bir','uchun','bilan','ham','men','sen','biz','siz','ular','bor','yoq','kabi','lekin','ammo','chunki',
    'agar','yoki','hamma','har','kun','vaqt','yangi','katta','kichik','yaxshi','tez','sekin','oson','qiyin','kitob',
    'soz','matn','fikr','ilm','bilim','ish','hayot','yol','uy','shahar','maktab','dost','inson','xalq','vatan','dunyo',
    'quyosh','osmon','yer','suv','havo','nur','rang','oq','qora','yashil','sariq','qizil','qalam','daftar','stol','eshik',
    'bugun','ertaga','kecha','hozir','doim','kop','kam','mehnat','harakat','maqsad','natija','omad','baxt','ishonch',
    'yozish','oqish','korish','bilish','yashash','ishlash','klaviatura','ekran','telefon','kompyuter','dastur','tugma'
  ],
  code: [
    'const','let','function','return','async','await','import','export','default','interface','type','class','extends',
    'string','number','boolean','null','undefined','true','false','if','else','switch','case','for','while','try','catch',
    'fetch','json','parse','stringify','console','log','length','push','pop','slice','filter','reduce','map','find',
    'trim','split','join','replace','state','effect','props','render','module','server','client','router','query','token'
  ]
};

const QUOTES = [
  { text: 'Simplicity is the ultimate sophistication. Clean code and clear thinking always outlast complexity.', author: 'Leonardo da Vinci', lang: 'en' },
  { text: 'The secret of getting ahead is getting started. Focus on accuracy first and speed will follow.', author: 'Mark Twain', lang: 'en' },
  { text: 'Bilim aql chirogidir. Har kuni ozgina mashq qilish insonni katta marralarga olib chiqadi.', author: "O'zbek maqoli", lang: 'uz' },
  { text: 'Tezlik shoshilishdan emas, balki aniq va xatosiz harakat qilishdan tugiladi.', author: 'TezYoz Hikmati', lang: 'uz' }
];

const state = {
  mode: 'time',
  timeLimit: 30,
  wordLimit: 25,
  lang: 'en',
  punctuation: false,
  numbers: false,
  words: [],
  typedWords: [],
  activeIndex: 0,
  status: 'idle', // idle | running | finished
  startTime: 0,
  timerId: null,
  totalKeys: 0,
  correctKeys: 0,
  secondErrors: 0,
  lastSecond: 0,
  timeline: [],
  quoteAuthor: '',
  lastTabAt: 0,
  lastWordsUsed: []
};

const $ = (id) => document.getElementById(id);
const inputEl = $('typing-input');
const wordsContainer = $('words-container');
const caretEl = $('caret');
const focusOverlay = $('focus-overlay');
const headerEl = $('app-header');
const configBarEl = $('config-bar');

// Mavzuni (Dark / Light) boshqarish
function initTheme() {
  const saved = localStorage.getItem('tezyoz_html_theme');
  const isDark = saved !== 'light';
  document.documentElement.classList.toggle('dark', isDark);
  $('theme-label').textContent = isDark ? "Yorug'" : "Qorong'i";
}

$('theme-toggle').addEventListener('click', (e) => {
  e.currentTarget.blur();
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('tezyoz_html_theme', isDark ? 'dark' : 'light');
  $('theme-label').textContent = isDark ? "Yorug'" : "Qorong'i";
});

// Navigatsiya
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});
$('brand-btn').addEventListener('click', () => switchView('test'));
$('back-test-btn').addEventListener('click', () => switchView('test'));

function switchView(view) {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $('view-test').classList.toggle('hidden', view !== 'test');
  $('view-history').classList.toggle('hidden', view !== 'history');
  if (view === 'history') renderHistory();
  if (view === 'test') resetTest();
}

// Sozlamalar
function renderSubOptions() {
  const sub = $('sub-options');
  const divider = $('sub-divider');
  sub.innerHTML = '';

  if (state.mode === 'quote') {
    divider.classList.add('hidden');
    return;
  }
  divider.classList.remove('hidden');

  const items = state.mode === 'time' ? [15, 30, 60] : [10, 25, 50];
  items.forEach((val) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cfg-btn' + ((state.mode === 'time' ? state.timeLimit : state.wordLimit) === val ? ' active' : '');
    btn.textContent = state.mode === 'time' ? `${val}s` : `${val}`;
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (state.mode === 'time') state.timeLimit = val;
      else state.wordLimit = val;
      renderSubOptions();
      resetTest();
    });
    sub.appendChild(btn);
  });
}

$('btn-punct').addEventListener('click', (e) => {
  e.currentTarget.blur();
  state.punctuation = !state.punctuation;
  e.currentTarget.classList.toggle('active', state.punctuation);
  resetTest();
});

$('btn-num').addEventListener('click', (e) => {
  e.currentTarget.blur();
  state.numbers = !state.numbers;
  e.currentTarget.classList.toggle('active', state.numbers);
  resetTest();
});

$('mode-group').querySelectorAll('.cfg-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    state.mode = btn.dataset.mode;
    $('mode-group').querySelectorAll('.cfg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderSubOptions();
    resetTest();
  });
});

$('lang-group').querySelectorAll('.cfg-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    state.lang = btn.dataset.lang;
    $('lang-group').querySelectorAll('.cfg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    resetTest();
  });
});

// So'zlar yaratish
function generateWords(count) {
  const pool = POOLS[state.lang] || POOLS.en;
  const list = [];
  let startSentence = state.punctuation;

  for (let i = 0; i < count; i++) {
    if (state.numbers && i > 0 && Math.random() < 0.1) {
      list.push(String(Math.floor(10 + Math.random() * 900)));
      startSentence = false;
      continue;
    }
    let w = pool[Math.floor(Math.random() * pool.length)];
    if (state.punctuation && state.lang !== 'code') {
      if (startSentence) {
        w = w[0].toUpperCase() + w.slice(1);
        startSentence = false;
      }
      const r = Math.random();
      if (i === count - 1 || r < 0.12) { w += '.'; startSentence = true; }
      else if (r < 0.22) w += ',';
    }
    list.push(w);
  }
  return list;
}

function buildWordsDOM() {
  wordsContainer.innerHTML = '';
  wordsContainer.appendChild(caretEl);

  state.words.forEach((word, wIdx) => {
    const div = document.createElement('div');
    div.className = 'word';
    div.dataset.index = String(wIdx);
    updateWordElement(div, word, state.typedWords[wIdx] || '', wIdx);
    wordsContainer.appendChild(div);
  });
}

function updateWordElement(wordEl, target, typed, wIdx) {
  wordEl.innerHTML = '';
  const isPast = wIdx < state.activeIndex;
  const isCurrent = wIdx === state.activeIndex;
  wordEl.classList.toggle('word-error', isPast && typed !== target);

  for (let i = 0; i < target.length; i++) {
    const span = document.createElement('span');
    span.className = 'char';
    span.textContent = target[i];
    if (i < typed.length) {
      span.classList.add(typed[i] === target[i] ? 'correct' : 'incorrect');
    } else if (isCurrent) {
      span.classList.add('active-word');
    }
    wordEl.appendChild(span);
  }

  const extras = typed.slice(target.length);
  for (let i = 0; i < extras.length; i++) {
    const span = document.createElement('span');
    span.className = 'char extra';
    span.textContent = extras[i];
    wordEl.appendChild(span);
  }
}

function updateCaretAndScroll() {
  const wordEl = wordsContainer.querySelector(`.word[data-index="${state.activeIndex}"]`);
  if (!wordEl) return;

  const lineH = parseFloat(getComputedStyle(wordEl).lineHeight) || 44;
  const typed = state.typedWords[state.activeIndex] || '';
  const chars = wordEl.querySelectorAll('.char');
  let x = wordEl.offsetLeft;
  let y = wordEl.offsetTop + 8;

  if (chars.length > 0) {
    if (typed.length < chars.length) {
      const c = chars[typed.length];
      x = wordEl.offsetLeft + c.offsetLeft;
      y = wordEl.offsetTop + c.offsetTop + 4;
    } else {
      const last = chars[chars.length - 1];
      x = wordEl.offsetLeft + last.offsetLeft + last.offsetWidth;
      y = wordEl.offsetTop + last.offsetTop + 4;
    }
  }

  caretEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;

  const firstTop = wordsContainer.querySelector('.word')?.offsetTop || 0;
  const offset = Math.max(0, (wordEl.offsetTop - firstTop) - lineH);
  wordsContainer.style.transform = `translate3d(0, -${offset}px, 0)`;
}

function resetTest(customWords = null, customAuthor = '') {
  clearInterval(state.timerId);
  state.timerId = null;

  if (customWords) {
    state.words = [...customWords];
    state.quoteAuthor = customAuthor;
  } else if (state.mode === 'quote') {
    const filtered = QUOTES.filter((q) => state.lang === 'code' || q.lang === state.lang);
    const q = filtered[Math.floor(Math.random() * filtered.length)] || QUOTES[0];
    state.words = q.text.split(/\s+/);
    state.quoteAuthor = q.author;
  } else {
    state.words = generateWords(state.mode === 'words' ? state.wordLimit : 75);
    state.quoteAuthor = '';
  }

  state.typedWords = state.words.map(() => '');
  state.activeIndex = 0;
  state.status = 'idle';
  state.totalKeys = 0;
  state.correctKeys = 0;
  state.secondErrors = 0;
  state.lastSecond = 0;
  state.timeline = [];
  inputEl.value = '';

  $('typing-stage').classList.remove('hidden');
  $('results-stage').classList.add('hidden');
  $('hud-live').classList.add('hidden');
  $('hud-progress').textContent = state.mode === 'time' ? `${state.timeLimit}s` : `0 / ${state.words.length}`;

  if (state.quoteAuthor) {
    $('quote-author').textContent = `Manba: ${state.quoteAuthor}`;
    $('quote-author').classList.remove('hidden');
  } else {
    $('quote-author').classList.add('hidden');
  }

  headerEl.classList.remove('dimmed');
  configBarEl.classList.remove('dimmed');
  caretEl.classList.remove('typing');

  buildWordsDOM();
  requestAnimationFrame(updateCaretAndScroll);
}

function computeCorrectChars() {
  let correct = 0;
  let incorrect = 0;
  let extra = 0;
  let missed = 0;

  for (let w = 0; w <= state.activeIndex && w < state.words.length; w++) {
    const target = state.words[w];
    const typed = state.typedWords[w] || '';
    if (w === state.activeIndex && !typed.length) continue;

    const min = Math.min(target.length, typed.length);
    for (let i = 0; i < min; i++) {
      if (typed[i] === target[i]) correct++;
      else incorrect++;
    }
    if (typed.length > target.length) extra += typed.length - target.length;
    else if (w < state.activeIndex && typed.length < target.length) missed += target.length - typed.length;

    if (w < state.activeIndex && typed === target) correct++;
  }
  return { correct, incorrect, extra, missed };
}

function startRun() {
  if (state.status !== 'idle') return;
  state.status = 'running';
  state.startTime = performance.now();
  $('hud-live').classList.remove('hidden');
  headerEl.classList.add('dimmed');
  configBarEl.classList.add('dimmed');
  caretEl.classList.add('typing');

  state.timerId = setInterval(() => {
    const ms = performance.now() - state.startTime;
    const min = Math.max(ms / 60000, 1 / 120);
    const stats = computeCorrectChars();
    const wpm = Math.max(0, Math.round(stats.correct / 5 / min));
    const raw = Math.max(wpm, Math.round(state.totalKeys / 5 / min));
    const acc = state.totalKeys ? Math.round((state.correctKeys / state.totalKeys) * 100) : 100;

    $('hud-wpm').textContent = wpm;
    $('hud-acc').textContent = `${acc}%`;
    if (state.mode === 'time') {
      $('hud-progress').textContent = `${Math.max(0, Math.ceil(state.timeLimit - ms / 1000))}s`;
    }

    const sec = Math.floor(ms / 1000);
    if (sec > state.lastSecond && sec >= 1) {
      state.lastSecond = sec;
      state.timeline.push({ second: sec, wpm, raw, errors: state.secondErrors });
      state.secondErrors = 0;
    }

    if (state.mode === 'time' && ms >= state.timeLimit * 1000) finishTest();
  }, 100);
}

function finishTest() {
  if (state.status === 'finished') return;
  state.status = 'finished';
  clearInterval(state.timerId);

  headerEl.classList.remove('dimmed');
  configBarEl.classList.remove('dimmed');

  const ms = Math.max(1000, performance.now() - state.startTime);
  const dur = state.mode === 'time' ? state.timeLimit : Math.round((ms / 1000) * 10) / 10;
  const min = Math.max(ms / 60000, 1 / 60);
  const chars = computeCorrectChars();

  const wpm = Math.max(0, Math.round(chars.correct / 5 / min));
  const rawWpm = Math.max(wpm, Math.round(state.totalKeys / 5 / min));
  const acc = state.totalKeys ? Math.min(100, Math.round((state.correctKeys / state.totalKeys) * 100)) : 100;

  if (!state.timeline.length) {
    state.timeline.push({ second: Math.round(dur), wpm, raw: rawWpm, errors: chars.incorrect });
  }

  let cons = 100;
  if (state.timeline.length > 1) {
    const vals = state.timeline.map((p) => p.raw).filter((v) => v > 0);
    if (vals.length > 1) {
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sd = Math.sqrt(vals.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / vals.length);
      cons = Math.max(0, Math.min(100, Math.round(100 - (sd / mean) * 100)));
    }
  }

  state.lastWordsUsed = state.words.slice(0, Math.max(state.activeIndex + 10, state.words.length));

  const modeDetail = state.mode === 'time' ? `${state.timeLimit}s` : state.mode === 'words' ? `${state.wordLimit} so'z` : 'Iqtibos';
  const bestKey = `${modeDetail} · ${state.lang}`;
  const bests = JSON.parse(localStorage.getItem('tezyoz_html_bests') || '{}');
  const isNewBest = !bests[bestKey] || wpm > bests[bestKey];
  if (isNewBest) {
    bests[bestKey] = wpm;
    localStorage.setItem('tezyoz_html_bests', JSON.stringify(bests));
  }

  const hist = JSON.parse(localStorage.getItem('tezyoz_html_history') || '[]');
  hist.unshift({ wpm, rawWpm, acc, modeDetail, lang: state.lang, time: Date.now() });
  localStorage.setItem('tezyoz_html_history', JSON.stringify(hist.slice(0, 40)));

  $('typing-stage').classList.add('hidden');
  $('results-stage').classList.remove('hidden');
  $('res-new-best').classList.toggle('hidden', !isNewBest);
  $('res-wpm').textContent = wpm;
  $('res-acc').textContent = `${acc}%`;
  $('res-raw').textContent = rawWpm;
  $('res-cons').textContent = `${cons}%`;
  $('res-chars').textContent = `${chars.correct}/${chars.incorrect}/${chars.extra}/${chars.missed}`;
  $('res-time').textContent = `${dur}s`;
  $('res-meta').textContent = `${modeDetail} · ${state.lang.toUpperCase()}`;

  renderChart(state.timeline);
}

function renderChart(points) {
  const svg = $('res-chart');
  const W = 640, H = 190, pl = 36, pr = 16, pt = 14, pb = 24;
  const cw = W - pl - pr, ch = H - pt - pb;
  const maxY = Math.max(40, Math.ceil(Math.max(...points.map((p) => Math.max(p.wpm, p.raw))) / 20) * 20);
  const gx = (i) => (points.length <= 1 ? pl + cw / 2 : pl + (i / (points.length - 1)) * cw);
  const gy = (v) => pt + ch - (v / maxY) * ch;

  const wpmD = points.map((p, i) => `${i ? 'L' : 'M'}${gx(i)},${gy(p.wpm)}`).join(' ');
  const rawD = points.map((p, i) => `${i ? 'L' : 'M'}${gx(i)},${gy(p.raw)}`).join(' ');

  svg.innerHTML = `
    <line x1="${pl}" y1="${pt + ch}" x2="${W - pr}" y2="${pt + ch}" stroke="var(--border)" />
    <line x1="${pl}" y1="${pt}" x2="${W - pr}" y2="${pt}" stroke="var(--border)" stroke-dasharray="3 3" />
    <text x="${pl - 6}" y="${pt + 4}" text-anchor="end" fill="var(--muted)" font-size="10">${maxY}</text>
    <text x="${pl - 6}" y="${pt + ch}" text-anchor="end" fill="var(--muted)" font-size="10">0</text>
    ${points.length > 1 ? `<path d="${rawD}" fill="none" stroke="var(--dim)" stroke-width="1.5" stroke-dasharray="4 3" />` : ''}
    ${points.length > 1 ? `<path d="${wpmD}" fill="none" stroke="var(--accent)" stroke-width="2.5" />` : ''}
    ${points.map((p, i) => `<circle cx="${gx(i)}" cy="${gy(p.wpm)}" r="3.5" fill="var(--accent)" />`).join('')}
  `;
}

// Kiritish hodisalari (Kompyuter + Telefon virtual klaviatura)
inputEl.addEventListener('focus', () => focusOverlay.classList.add('hidden'));
inputEl.addEventListener('blur', () => {
  if (state.status !== 'finished') focusOverlay.classList.remove('hidden');
});

inputEl.addEventListener('input', (e) => {
  if (state.status === 'finished') return;
  const val = e.target.value;

  if (val === ' ') {
    e.target.value = '';
    return;
  }

  startRun();

  if (val.includes(' ')) {
    const parts = val.split(' ');
    const typed = parts[0].slice(0, (state.words[state.activeIndex]?.length || 10) + 10);
    const prev = state.typedWords[state.activeIndex] || '';
    const target = state.words[state.activeIndex] || '';

    for (let i = prev.length; i < typed.length; i++) {
      state.totalKeys++;
      if (i < target.length && typed[i] === target[i]) state.correctKeys++;
      else state.secondErrors++;
    }
    state.totalKeys++;
    if (typed === target) state.correctKeys++;
    else state.secondErrors++;

    state.typedWords[state.activeIndex] = typed;
    const wordEl = wordsContainer.querySelector(`.word[data-index="${state.activeIndex}"]`);
    if (wordEl) updateWordElement(wordEl, target, typed, state.activeIndex);

    if (typed.length > 0) {
      if ((state.mode === 'words' || state.mode === 'quote') && state.activeIndex >= state.words.length - 1) {
        e.target.value = '';
        finishTest();
        return;
      }
      state.activeIndex++;

      if (state.mode === 'time' && state.words.length - state.activeIndex < 25) {
        const more = generateWords(40);
        const startIdx = state.words.length;
        state.words.push(...more);
        state.typedWords.push(...more.map(() => ''));
        more.forEach((w, offset) => {
          const div = document.createElement('div');
          div.className = 'word';
          div.dataset.index = String(startIdx + offset);
          updateWordElement(div, w, '', startIdx + offset);
          wordsContainer.appendChild(div);
        });
      }
    }

    const rem = parts.slice(1).join('');
    e.target.value = rem;
    if (rem) state.typedWords[state.activeIndex] = rem;

    const nextEl = wordsContainer.querySelector(`.word[data-index="${state.activeIndex}"]`);
    if (nextEl) updateWordElement(nextEl, state.words[state.activeIndex], state.typedWords[state.activeIndex], state.activeIndex);

    if (state.mode !== 'time') {
      $('hud-progress').textContent = `${Math.min(state.activeIndex, state.words.length)} / ${state.words.length}`;
    }
    updateCaretAndScroll();
    return;
  }

  const target = state.words[state.activeIndex] || '';
  const clamped = val.slice(0, target.length + 10);
  const prev = state.typedWords[state.activeIndex] || '';

  if (clamped.length > prev.length) {
    for (let i = prev.length; i < clamped.length; i++) {
      state.totalKeys++;
      if (i < target.length && clamped[i] === target[i]) state.correctKeys++;
      else state.secondErrors++;
    }
  }

  state.typedWords[state.activeIndex] = clamped;
  const wordEl = wordsContainer.querySelector(`.word[data-index="${state.activeIndex}"]`);
  if (wordEl) updateWordElement(wordEl, target, clamped, state.activeIndex);

  if (state.mode !== 'time') {
    $('hud-progress').textContent = `${Math.min(state.activeIndex + (clamped ? 1 : 0), state.words.length)} / ${state.words.length}`;
  }

  updateCaretAndScroll();

  if ((state.mode === 'words' || state.mode === 'quote') && state.activeIndex === state.words.length - 1 && clamped === target) {
    finishTest();
  }
});

// Kompyuter tezkor tugmalari va oldingi xato so'zga qaytish
window.addEventListener('keydown', (e) => {
  if ($('view-test').classList.contains('hidden') || state.status === 'finished') return;

  if (e.key === 'Tab') {
    e.preventDefault();
    state.lastTabAt = Date.now();
    inputEl.focus();
    return;
  }
  if (e.key === 'Enter' && Date.now() - state.lastTabAt < 1500) {
    e.preventDefault();
    resetTest();
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    resetTest();
    return;
  }

  if (document.activeElement !== inputEl && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Backspace')) {
    if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
    inputEl.focus();
  }

  if (e.key === 'Backspace' && inputEl.value === '' && state.activeIndex > 0) {
    const prevIdx = state.activeIndex - 1;
    if (state.typedWords[prevIdx] !== state.words[prevIdx]) {
      e.preventDefault();
      state.activeIndex = prevIdx;
      inputEl.value = state.typedWords[prevIdx];
      const wordEl = wordsContainer.querySelector(`.word[data-index="${prevIdx}"]`);
      if (wordEl) updateWordElement(wordEl, state.words[prevIdx], state.typedWords[prevIdx], prevIdx);
      updateCaretAndScroll();
    }
  }
});

$('restart-btn').addEventListener('click', (e) => { e.currentTarget.blur(); resetTest(); inputEl.focus(); });
$('next-test-btn').addEventListener('click', () => { resetTest(); inputEl.focus(); });
$('repeat-test-btn').addEventListener('click', () => { resetTest(state.lastWordsUsed, state.quoteAuthor); inputEl.focus(); });

function renderHistory() {
  const hist = JSON.parse(localStorage.getItem('tezyoz_html_history') || '[]');
  const tbody = $('history-body');
  tbody.innerHTML = '';
  $('history-empty').classList.toggle('hidden', hist.length > 0);

  hist.forEach((item) => {
    const tr = document.createElement('tr');
    const date = new Date(item.time).toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    tr.innerHTML = `
      <td><strong class="accent">${item.wpm}</strong></td>
      <td>${item.rawWpm}</td>
      <td>${item.acc}%</td>
      <td>${item.modeDetail}</td>
      <td>${item.lang}</td>
      <td>${date}</td>
    `;
    tbody.appendChild(tr);
  });
}

$('clear-history-btn').addEventListener('click', () => {
  localStorage.removeItem('tezyoz_html_history');
  localStorage.removeItem('tezyoz_html_bests');
  renderHistory();
});

window.addEventListener('resize', updateCaretAndScroll);

// Boshlash
initTheme();
renderSubOptions();
resetTest();