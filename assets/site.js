/* رابط التطبيق على Google Play: ضعه هنا يوم النشر فتتحول كل عبارات «قريبًا» في الموقع إلى زر تحميل.
   مثال: 'https://play.google.com/store/apps/details?id=com.hamishnotes.app' */
const PLAY_URL = '';
/* رابط التطبيق على App Store: مستقل عن الأول، والمتجر الذي لا رابط له يبقى «قريبًا» */
const APP_STORE_URL = '';

const root = document.documentElement;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* التخزين مغلق */ } }
};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const isEn = () => root.lang === 'en';
const T = (ar, en) => (isEn() ? en : ar);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* تبديل ناعم للصفحة كلها، وفوري حيث لا يدعمه المتصفح أو أوقف الزائر الحركة */
function smooth(change, fade) {
  if (!document.startViewTransition || calm.matches) return change();
  root.classList.toggle('fade', !!fade);
  const t = document.startViewTransition(change);
  t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => root.classList.remove('fade'));
}

/* ---------- اللغة ---------- */
function applyLang(l) {
  root.lang = l;
  root.dir = l === 'ar' ? 'rtl' : 'ltr';
  $('#lang').setAttribute('aria-label', l === 'ar' ? 'English' : 'العربية');
  $('#lang').lang = l === 'ar' ? 'en' : 'ar';
  const t = $('title');
  if (t.dataset[l]) document.title = t.dataset[l];
  $$('[data-label-ar]').forEach(e => e.setAttribute('aria-label', l === 'ar' ? e.dataset.labelAr : e.dataset.labelEn));
  const fixed = new URLSearchParams(location.search).has('lang'); // لغة محددة في العنوان: تبقى مع التنقل
  $$('a[data-in]').forEach(a => {
    const u = new URL(a.getAttribute('href'), location.href);
    if (fixed) u.searchParams.set('lang', l); else u.searchParams.delete('lang');
    a.href = u.href;
  });
  document.dispatchEvent(new Event('langchange'));
}
$('#lang').addEventListener('click', () => {
  const l = isEn() ? 'ar' : 'en';
  store.set('lang', l);
  const u = new URL(location.href);
  u.searchParams.set('lang', l);
  history.replaceState(null, '', u);
  smooth(() => applyLang(l));
});

/* ---------- المظهر ---------- */
$('#theme').addEventListener('click', () => {
  const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
  smooth(() => { root.dataset.theme = t; }, true);
  store.set('theme', t);
});

/* ---------- رابط المتجر ---------- */
const STORES = [['Google Play', 'Google Play', PLAY_URL], ['App Store', 'the App Store', APP_STORE_URL]];
if (PLAY_URL || APP_STORE_URL) $$('[data-play]').forEach(e => {
  const made = STORES.map(([ar, en, url]) => {
    const n = document.createElement(url ? 'a' : 'span');
    n.className = url ? 'btn white' : 'soon';
    if (url) n.href = url;
    n.innerHTML = url
      ? `<span data-lang="ar">حمّله من ${ar}</span><span data-lang="en">Get it on ${en}</span>`
      : `<span data-lang="ar">قريبًا على ${ar}</span><span data-lang="en">Coming soon to ${en}</span>`;
    return n;
  });
  e.replaceWith(...made);
});

/* ---------- الدفتر الحي ---------- */
const paper = $('#paper');
if (paper) {
  const LABELS = {
    '#FFEB3B': ['تعريف', 'Definition'],
    '#69F0AE': ['مفهوم', 'Concept'],
    '#FF80AB': ['ملاحظة امتحان', 'Exam note'],
    '#FFAB40': ['مهم', 'Important']
  };
  const state = { ar: { marks: [], strokes: [], undo: [] }, en: { marks: [], strokes: [], undo: [] } };
  const cur = () => state[root.lang];
  let tool = 'hl', hl = '#FFEB3B', ink = '#1565C0', touched = false, lastNew = null, uid = 0;
  const words = {};

  for (const l of ['ar', 'en']) {
    words[l] = [];
    $$(`.txt[data-lang=${l}] .st`, paper).forEach((st, si) => {
      const parts = st.textContent.trim().split(/\s+/);
      st.textContent = '';
      st.tabIndex = 0;
      st.setAttribute('role', 'button');
      parts.forEach(p => {
        const w = document.createElement('span');
        w.className = 'w';
        w.textContent = p + ' ';
        w.dataset.i = words[l].length;
        words[l].push({ el: w, st: si, stEl: st });
        st.append(w);
      });
    });
  }

  const canvas = $('#ink'), g = canvas.getContext('2d');
  const snapshot = () => { const c = cur(); c.undo.push([c.marks.slice(), c.strokes.slice()]); if (c.undo.length > 60) c.undo.shift(); };

  function paintMarks(extra) {
    const W = words[root.lang];
    W.forEach(w => { w.el.classList.remove('m', 's', 'e'); });
    const all = extra ? [...cur().marks, extra] : cur().marks;
    all.forEach(m => { for (let i = m.a; i <= m.b; i++) { W[i].el.classList.add('m'); W[i].el.style.setProperty('--m', m.color + 'B3'); } });
    // طرفا كل تظليل مستديران، وكذلك أول كل سطر وآخره
    const top = W.map(w => w.el.offsetTop);
    all.forEach(m => { for (let i = m.a; i <= m.b; i++) {
      W[i].el.classList.toggle('s', i === m.a || top[i] !== top[i - 1]);
      W[i].el.classList.toggle('e', i === m.b || top[i] !== top[i + 1]);
    } });
    new Set(W.map(w => w.stEl)).forEach(st => {
      const idx = W.map((w, i) => [w, i]).filter(([w]) => w.stEl === st).map(([, i]) => i);
      st.setAttribute('aria-pressed', all.some(m => m.a <= idx[idx.length - 1] && m.b >= idx[0]));
    });
  }
  const textOf = m => words[root.lang].slice(m.a, m.b + 1).map(w => w.el.textContent).join('').trim().replace(/[.،,]$/, '');

  function paintSummary() {
    const box = $('#sumlist'), c = cur();
    box.replaceChildren();
    if (!c.marks.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = T('ظلّل أي سطر في الصفحة ليظهر نصه هنا.', 'Highlight any line on the page and its text appears here.');
      box.append(p);
    }
    for (const color in LABELS) {
      const ms = c.marks.filter(m => m.color === color).sort((a, b) => a.a - b.a);
      if (!ms.length) continue;
      const h = document.createElement('h3'), i = document.createElement('i');
      i.style.setProperty('--c', color);
      h.append(i, LABELS[color][isEn() ? 1 : 0]);
      const ul = document.createElement('ul');
      ms.forEach(m => {
        const li = document.createElement('li'), go = document.createElement('button'), x = document.createElement('button');
        if (m.id === lastNew) li.className = 'new';
        go.type = x.type = 'button';
        go.textContent = textOf(m);
        go.title = T('انتقال إلى الموضع', 'Go to location');
        go.onclick = () => {
          const W = words[root.lang];
          const r = W[m.a].el.getBoundingClientRect();
          if (r.top < 120 || r.bottom > innerHeight) W[m.a].el.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
          for (let k = m.a; k <= m.b; k++) { const e = W[k].el; e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }
        };
        x.className = 'x';
        x.setAttribute('aria-label', T('حذف التمييز', 'Delete highlight'));
        x.innerHTML = $('#ico-x').innerHTML;
        x.onclick = () => { snapshot(); c.marks = c.marks.filter(n => n !== m); render(); };
        li.append(go, x);
        ul.append(li);
      });
      box.append(h, ul);
    }
    lastNew = null;
  }

  function drawStroke(s, w) {
    g.strokeStyle = s.color;
    g.lineCap = g.lineJoin = 'round';
    const p = s.pts;
    if (p.length === 1) { g.fillStyle = s.color; g.beginPath(); g.arc(p[0][0] * w, p[0][1] * w, 1.8, 0, 7); g.fill(); return; }
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], z = p[i - 2] || a;
      g.lineWidth = b[2];
      g.beginPath();
      g.moveTo((z[0] + a[0]) / 2 * w, (z[1] + a[1]) / 2 * w);
      g.quadraticCurveTo(a[0] * w, a[1] * w, (a[0] + b[0]) / 2 * w, (a[1] + b[1]) / 2 * w);
      g.stroke();
    }
  }
  function paintInk() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3);
    const W = Math.round(r.width * d), H = Math.round(r.height * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, r.width, r.height);
    cur().strokes.forEach(s => drawStroke(s, r.width));
  }
  function render() {
    paintMarks(); paintSummary(); paintInk();
    $('#undo').disabled = !cur().undo.length;
  }

  function addMark(a, b, color = hl) {
    snapshot();
    const c = cur();
    // التظليل الجديد يحل محل ما يقع تحته
    c.marks = c.marks.filter(m => m.b < a || m.a > b);
    c.marks.push({ a, b, color, id: ++uid });
    lastNew = uid;
    render();
  }
  function toggleSentence(i) {
    const W = words[root.lang], st = W[i].st;
    const c = cur(), hit = c.marks.find(m => m.a <= i && m.b >= i);
    if (hit) { snapshot(); c.marks = c.marks.filter(m => m !== hit); render(); return; }
    let a = i, b = i;
    while (a > 0 && W[a - 1].st === st) a--;
    while (b < W.length - 1 && W[b + 1].st === st) b++;
    addMark(a, b);
  }

  /* الهايلايتر: السحب يلتصق بالكلمات، والنقرة تظلّل الجملة */
  const wordAt = (x, y) => { const e = document.elementFromPoint(x, y)?.closest?.('.w'); return e && paper.contains(e) ? +e.dataset.i : -1; };
  let drag = null;
  paper.addEventListener('pointerdown', e => {
    if (tool !== 'hl' || e.button) return;
    const i = wordAt(e.clientX, e.clientY);
    if (i < 0) return;
    touched = true;
    drag = { a: i, b: i, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    const i = wordAt(e.clientX, e.clientY);
    if (i >= 0) drag.b = i;
    if (drag.moved) paintMarks({ a: Math.min(drag.a, drag.b), b: Math.max(drag.a, drag.b), color: hl });
  });
  addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.moved) addMark(Math.min(d.a, d.b), Math.max(d.a, d.b)); else toggleSentence(d.a);
  });
  addEventListener('pointercancel', () => { if (drag) { drag = null; paintMarks(); } });
  paper.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const st = e.target.closest('.st');
    if (!st) return;
    e.preventDefault(); touched = true;
    const f = $('.w', st);
    const c = cur(), a = +f.dataset.i, b = +st.lastElementChild.dataset.i;
    const hit = c.marks.filter(m => m.a <= b && m.b >= a);
    if (hit.length) { snapshot(); c.marks = c.marks.filter(m => !hit.includes(m)); render(); } else addMark(a, b);
  });

  /* القلم والممحاة */
  let stroke = null, last = null, erasing = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, r.width]; };
  function eraseAt(e) {
    const [x, y, w] = at(e), c = cur(), rad = 12 / w;
    const keep = c.strokes.filter(s => !s.pts.some(p => Math.hypot(p[0] - x, p[1] - y) < rad));
    canvas.style.pointerEvents = 'none';
    const i = wordAt(e.clientX, e.clientY);
    canvas.style.pointerEvents = '';
    const marks = c.marks.filter(m => i < m.a || i > m.b);
    if (keep.length === c.strokes.length && marks.length === c.marks.length) return;
    if (!erasing.saved) { snapshot(); erasing.saved = true; }
    c.strokes = keep; c.marks = marks; render();
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    touched = true;
    if (tool === 'eraser') { erasing = { saved: false }; eraseAt(e); return; }
    const [x, y] = at(e);
    snapshot();
    last = { t: e.timeStamp, w: 2.4 };
    stroke = { color: ink, pts: [[x, y, 2.4]] };
    cur().strokes.push(stroke);
    paintInk();
  });
  canvas.addEventListener('pointermove', e => {
    if (erasing) { eraseAt(e); return; }
    if (!stroke) return;
    (e.getCoalescedEvents?.() || [e]).forEach(v => {
      const [x, y, w] = at(v), p = stroke.pts[stroke.pts.length - 1];
      const dist = Math.hypot(x - p[0], y - p[1]) * w;
      if (dist < 1) return;
      // قلم يرسل ضغطًا: العرض يتبع الضغط. غيره: يتبع سرعة الكتابة، كما في التطبيق
      const want = v.pointerType === 'pen' && v.pressure ? 1 + v.pressure * 4.2 : Math.max(1.3, 3.8 - dist / Math.max(1, v.timeStamp - last.t) * 1.3);
      last.w += (want - last.w) * .3; last.t = v.timeStamp;
      stroke.pts.push([x, y, last.w]);
    });
    paintInk();
  });
  const endInk = () => { if (stroke || erasing) { stroke = erasing = null; render(); } };
  canvas.addEventListener('pointerup', endInk);
  canvas.addEventListener('pointercancel', endInk);

  /* الأدوات */
  function setTool(t) {
    tool = t;
    paper.dataset.tool = t;
    $$('[data-tool-btn]').forEach(b => b.setAttribute('aria-pressed', b.dataset.toolBtn === t));
    $$('[data-for]').forEach(b => { b.hidden = b.dataset.for !== t; });
    $('#pbar').hidden = false;
  }
  $$('[data-tool-btn]').forEach(b => b.addEventListener('click', () => { touched = true; setTool(b.dataset.toolBtn); }));
  $$('[data-hl]').forEach(b => b.addEventListener('click', () => { hl = b.dataset.hl; $$('[data-hl]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $$('[data-ink]').forEach(b => b.addEventListener('click', () => { ink = b.dataset.ink; $$('[data-ink]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $('#undo').addEventListener('click', () => { const c = cur(), u = c.undo.pop(); if (u) { [c.marks, c.strokes] = u; render(); } });
  $$('.tape', paper).forEach(t => t.addEventListener('click', () => t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true')));
  setTool('hl');

  /* البداية: جملة مظللة جاهزة، ثم يمر الهايلايتر مرة واحدة على جملة ثانية */
  const range = (l, s) => { const ix = words[l].map((w, i) => (w.st === s ? i : -1)).filter(i => i >= 0); return [ix[0], ix[ix.length - 1]]; };
  for (const l of ['ar', 'en']) { const [a, b] = range(l, 0); state[l].marks.push({ a, b, color: '#FFEB3B', id: ++uid }); }
  function intro() {
    const l = root.lang, [a, b] = range(l, 1);
    const done = () => { cur().marks.push({ a, b, color: '#FF80AB', id: ++uid }); lastNew = uid; render(); };
    if (calm.matches) { ['ar', 'en'].forEach(k => { const [x, y] = range(k, 1); state[k].marks.push({ a: x, b: y, color: '#FF80AB', id: ++uid }); }); render(); return; }
    let i = a;
    const tick = () => {
      if (touched || root.lang !== l) return render();
      if (i > b) return done();
      paintMarks({ a, b: i++, color: '#FF80AB' });
      setTimeout(tick, 75);
    };
    tick();
  }
  document.addEventListener('langchange', render);
  new ResizeObserver(() => { paintMarks(); paintInk(); }).observe(paper);
  document.fonts?.ready.then(() => paintMarks());
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); setTimeout(() => { if (!touched) intro(); }, 700); } }, { threshold: .15 }).observe(paper);
}

/* ---------- تسجيل المحاضرة ---------- */
const rec = $('#rec');
if (rec) {
  const total = 2910, lines = $$('.ln', rec), wave = $('.wave', rec);
  const N = 72, bars = Array.from({ length: N }, (_, i) => {
    const b = document.createElement('i');
    b.style.height = 18 + Math.abs(Math.sin(i * .9) * Math.cos(i * .37)) * 70 + (i % 3) * 4 + '%';
    wave.append(b); return b;
  });
  let pos = 0, playing = false, prev = 0;
  const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function show() {
    bars.forEach((b, i) => b.classList.toggle('p', i / N <= pos / total));
    $('.player time', rec).textContent = fmt(pos);
    let on = -1;
    lines.forEach((l, i) => { if (+l.dataset.t <= pos) on = i; });
    lines.forEach((l, i) => { l.classList.toggle('done', i < on); l.classList.toggle('on', i === on); });
  }
  function frame(t) {
    if (!playing) return;
    pos += Math.min(100, t - prev) / 1000 * (calm.matches ? 1 : 60); // المعاينة أسرع من الواقع
    prev = t;
    if (pos >= total) { pos = total; play(false); }
    show();
    requestAnimationFrame(frame);
  }
  function play(p) { playing = p; rec.classList.toggle('playing', p); $('.pp', rec).setAttribute('aria-pressed', p); if (p) { prev = performance.now(); requestAnimationFrame(frame); } }
  lines.forEach(l => l.addEventListener('click', () => { pos = +l.dataset.t; show(); if (!playing) play(true); }));
  $('.pp', rec).addEventListener('click', () => { if (pos >= total) pos = 0; play(!playing); });
  new IntersectionObserver(es => { if (!es[0].isIntersecting && playing) play(false); }).observe(rec);
  pos = 754; show();
}

/* ---------- البطاقات ---------- */
const flip = $('#flip');
if (flip) {
  const deck = [
    [['ما الذي يحرّك دورة الماء؟', 'حرارة الشمس'], ['What drives the water cycle?', 'Heat from the sun']],
    [['كيف تتكوّن الغيوم؟', 'يبرد بخار الماء ويتكاثف قطرات صغيرة'], ['How do clouds form?', 'Water vapor cools and condenses into tiny droplets']],
    [['أين يذهب ماء المطر؟', 'إلى الأنهار والبحار، وجزء منه إلى باطن الأرض'], ['Where does rainwater go?', 'To rivers and the sea, and some of it underground']]
  ];
  let k = 0;
  const grades = $('#grades'), q = $('#q'), a = $('#a');
  const turn = on => {
    flip.classList.toggle('turned', on);
    grades.inert = !on;
    $('.front', flip).setAttribute('aria-hidden', on);
    $('.back', flip).setAttribute('aria-hidden', !on);
  };
  const fill = () => { const c = deck[k][isEn() ? 1 : 0]; q.textContent = c[0]; a.textContent = c[1]; $('#cardn').textContent = `${k + 1} / ${deck.length}`; };
  flip.addEventListener('click', () => turn(!flip.classList.contains('turned')));
  $$('button', grades).forEach(b => b.addEventListener('click', () => {
    turn(false); flip.focus({ preventScroll: true });
    setTimeout(() => { k = (k + 1) % deck.length; fill(); }, calm.matches ? 0 : 230);
  }));
  document.addEventListener('langchange', () => { turn(false); fill(); });
  turn(false); fill();
}

/* ---------- المؤقت ---------- */
const timer = $('#timer');
if (timer) {
  const full = 25 * 60, C = 2 * Math.PI * 45, arc = $('.t1', timer), btn = $('button', timer);
  let left = 18 * 60 + 42, id = 0;
  arc.style.strokeDasharray = C;
  const show = () => {
    $('b', timer).textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    arc.style.strokeDashoffset = C * (1 - left / full);
    btn.textContent = id ? T('إيقاف مؤقت', 'Pause') : T('متابعة', 'Resume');
  };
  btn.addEventListener('click', () => {
    if (id) { clearInterval(id); id = 0; } else id = setInterval(() => { left = left ? left - 1 : full; show(); }, 1000);
    show();
  });
  document.addEventListener('langchange', show); show();
}

/* ---------- الأغلفة: نفس الرسم والمقاسات في التطبيق (Covers.kt) ---------- */
const big = $('#cover');
if (big) {
  const COLORS = ['#1265DB', '#2F7A7A', '#2F5D50', '#6B4A7A', '#7A2E3B', '#C8664A', '#D9A53A', '#33373F'];
  const NAMES = [['مسطّح', 'Flat', 'flat'], ['بملصق', 'Label', 'label'], ['بشريط مطاطي', 'Elastic band', 'band'], ['بفاصل', 'Bookmark', 'ribbon'], ['كلاسيكي', 'Classic', 'classic'], ['إطار', 'Frame', 'frame'], ['مخيط', 'Stitched', 'stitch'], ['قماشي', 'Cloth', 'cloth']];
  const dk = (h, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const lum = h => [1, 3, 5].reduce((s, i, k) => { const v = parseInt(h.substr(i, 2), 16) / 255; return s + (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][k]; }, 0);
  const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt() + ';');
  const face = (w, h, l, r, y = 0) => `M${l} ${y}H${w - r}Q${w} ${y} ${w} ${y + r}V${y + h - r}Q${w} ${y + h} ${w - r} ${y + h}H${l}Q0 ${y + h} 0 ${y + h - l}V${y + l}Q0 ${y} ${l} ${y}Z`;
  let n = 0;
  function cover(kind, c, title) {
    const id = 'c' + n++, flat = ['flat', 'label', 'band', 'ribbon'].includes(kind);
    const H = flat ? 214 : 206, f = flat ? face(164, 214, 3, 11) : face(164, 206, 7, 22);
    let s = `<svg viewBox="0 0 168 218" aria-hidden="true"><defs><clipPath id="${id}"><path d="${f}"/></clipPath>
<linearGradient id="${id}g" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".16"/></linearGradient>
<linearGradient id="${id}s"><stop stop-opacity=".1"/><stop offset=".7" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".28"/></linearGradient></defs>`;
    if (!flat) s += `<path d="${face(164, 206, 7, 22, 8)}" fill="${dk(c, .7)}"/><path d="${face(162, 206, 7, 22, 5)}" fill="#F4EFE3"/>`;
    s += `<path d="${f}" fill="${c}"/>${flat ? '' : `<path d="${f}" fill="url(#${id}g)"/>`}<g clip-path="url(#${id})">`;
    if (flat) s += `<path d="M0 0H16V214H0Z" fill="${dk(c, .8)}"/><path d="M16.8 0V214" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>`;
    else if (kind === 'cloth') s += `<path d="M0 0H40V206H0Z" fill="#1F2340" fill-opacity=".55"/><path d="M0 0H40V206H0Z" fill="url(#${id}s)"/><path d="M40 0V206" stroke="#fff" stroke-opacity=".3"/>`;
    else s += `<path d="M0 0H24V206H0Z" fill="${dk(c, .86)}"/><path d="M0 0H24V206H0Z" fill="url(#${id}s)"/><path d="M24.5 0V206" stroke="#fff" stroke-opacity=".25"/>`;
    if (kind === 'label') s += '<rect x="34" y="34" width="112" height="48" rx="5" fill="#F7F3EA"/><rect x="38" y="38" width="104" height="40" rx="3" fill="none" stroke="#000" stroke-opacity=".13" stroke-width=".8"/>';
    if (kind === 'band') s += '<path d="M142 0h7V214h-7Z" fill="#181D26"/><path d="M142 0h1.4V214H142Z" fill="#fff" fill-opacity=".12"/>';
    if (kind === 'ribbon') s += `<path d="M118 0H132V52L125 45L118 52Z" fill="${lum(c) > .3 && parseInt(c.substr(1, 2), 16) > 204 ? '#2D5B8C' : '#E8523A'}"/>`;
    s += '</g><g stroke="#fff" fill="none" stroke-linecap="round">';
    if (kind === 'classic') s += `<path d="M38 ${H - 58}H146" stroke-opacity=".7"/><path d="M38 ${H - 54}H146" stroke-opacity=".4"/>`;
    if (kind === 'cloth') s += `<path d="M52 ${H - 66}H146M52 ${H - 30}H146" stroke-opacity=".55"/>`;
    if (kind === 'frame') s += `<rect x="34" y="10" width="120" height="${H - 20}" rx="14" stroke-opacity=".45"/><path d="M44 ${H - 56}H138" stroke-opacity=".45"/>`;
    if (kind === 'stitch') s += `<path d="M36 9H140Q154 9 154 23V${H - 23}Q154 ${H - 9} 140 ${H - 9}H36" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="5 4" stroke-linecap="butt"/><path d="M44 ${H - 56}H138" stroke-opacity=".5"/>`;
    s += '</g>';
    if (title) {
      const y = { label: 63, cloth: H - 43, classic: H - 30, frame: H - 32, stitch: H - 32 }[kind] || H - 31;
      const x = kind === 'label' ? 90 : ['frame', 'stitch', 'band'].includes(kind) ? 134 : 146;
      const room = x - (kind === 'label' ? 44 : kind === 'cloth' ? 52 : 36);
      const size = Math.min(15, (kind === 'label' ? 98 : room) / Math.max(4, title.length) * 1.75);
      s += `<text x="${x}" y="${y}" direction="ltr" text-anchor="${kind === 'label' ? 'middle' : 'end'}" font-family="Almarai" font-weight="700" font-size="${size.toFixed(1)}" fill="${kind === 'label' || lum(c) > .55 ? '#1E2A44' : '#fff'}">${esc(title)}</text>`;
    }
    return s + `<path d="${f}" fill="none" stroke="#000" stroke-opacity=".12"/></svg>`;
  }
  let color = COLORS[0], kind = 'flat';
  const sw = $('#sw'), shelf = $('#shelf');
  // يذوب الرسم القديم فوق الجديد في مكانه
  const swap = (el, html, soft) => {
    const old = el.querySelector('svg:not(.ghost)');
    el.innerHTML = html;
    if (!soft || !old || calm.matches) return;
    old.classList.add('ghost');
    el.append(old);
    old.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease' }).onfinish = () => old.remove();
  };
  const paint = soft => {
    swap(big, cover(kind, color, T('جغرافيا', 'Geography')), soft);
    $$('button', sw).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color));
    $$('button', shelf).forEach(b => {
      if (b.dataset.shown !== color) swap(b, cover(b.dataset.k, color, ''), soft);
      b.dataset.shown = color;
      b.setAttribute('aria-pressed', b.dataset.k === kind);
      const nm = NAMES.find(x => x[2] === b.dataset.k)[isEn() ? 1 : 0];
      b.setAttribute('aria-label', nm); b.title = nm;
    });
    $$('button', sw).forEach((b, i) => b.setAttribute('aria-label', T('لون ', 'Color ') + (i + 1)));
  };
  COLORS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.style.setProperty('--c', c); b.onclick = () => { if (color !== c) { color = c; paint(true); } }; sw.append(b); });
  NAMES.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = x[2]; b.onclick = () => { if (kind !== x[2]) { kind = x[2]; paint(true); } }; shelf.append(b); });
  document.addEventListener('langchange', () => paint());
  paint();
}

/* ---------- فهرس الصفحات القانونية ---------- */
const spy = $$('.toc a');
if (spy.length) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) spy.forEach(a => (a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }), { rootMargin: '-15% 0px -75% 0px' });
  $$('.doc section[id]').forEach(s => io.observe(s));
}

/* ---------- الشريط العلوي: يختفي عند النزول ويعود عند الصعود ---------- */
const bar = $('.top');
{
  let last = scrollY, turn = last, queued = false, keys = false;
  const update = () => {
    queued = false;
    const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)); // دون ارتداد الحافة في Safari
    const blue = $('.hero,.page');
    bar.classList.toggle('off', !!blue && blue.getBoundingClientRect().bottom < bar.offsetHeight + 44);
    if ((y > last) !== (last > turn)) turn = last;
    last = y;
    if (y < 160 || keys || turn - y > 24) bar.classList.remove('up');
    else if (y - turn > 24) bar.classList.add('up');
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  // مع لوحة المفاتيح يبقى ظاهرًا
  addEventListener('keydown', e => { if (e.key === 'Tab') { keys = true; bar.classList.remove('up'); } });
  for (const t of ['pointerdown', 'wheel', 'touchstart']) addEventListener(t, () => { keys = false; }, { passive: true });
  update();
}

/* ---------- الأسئلة و«عرض الكل»: فتح وإغلاق بارتفاع متدرج ---------- */
document.addEventListener('click', e => {
  const box = e.target.closest('summary')?.parentElement;
  if (!box || calm.matches || !box.animate) return;
  e.preventDefault();
  const from = box.offsetHeight, opening = !box.open || box.classList.contains('closing');
  box.getAnimations().forEach(a => a.cancel());
  box.open = !opening;
  box.open = opening;
  const to = box.offsetHeight;
  box.open = true;
  box.classList.toggle('closing', !opening);
  box.style.overflow = 'clip';
  box.animate({ height: [from + 'px', to + 'px'] }, { duration: Math.min(420, 240 + Math.abs(to - from) / 3), easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => {
    box.open = opening;
    box.style.overflow = '';
    box.classList.remove('closing');
  };
});

/* ---------- الأقسام: ترتفع قليلًا إلى مكانها عند الوصول إليها، ونصها ظاهر دائمًا ---------- */
function rise() {
  if (calm.matches) return;
  const list = $$('.sec .head,.sec .row>div,.stage.wide,.sec .list,.own ul,.launch .wrap,.group .row>div,.papers,.steps,.faq').filter(e => e.getBoundingClientRect().top > innerHeight);
  const go = (e, soft) => {
    if (!e.classList.contains('rise')) return;
    if (soft) { e.classList.add('rising'); setTimeout(() => e.classList.remove('rising'), 800); }
    e.classList.remove('rise');
    io.unobserve(e);
  };
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return;
    list.slice(0, list.indexOf(x.target)).forEach(e => go(e, e.getBoundingClientRect().bottom > 0));
    go(x.target, true);
  }));
  list.forEach(e => { e.classList.add('rise'); io.observe(e); });
}
rise();

/* تجهيز الصفحة التالية عند الاقتراب من رابطها، فينتقل التبويب فورًا */
if (HTMLScriptElement.supports?.('speculationrules')) {
  const r = document.createElement('script');
  r.type = 'speculationrules';
  r.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: 'a[data-in]' }, eagerness: 'moderate' }] });
  document.head.append(r);
}

applyLang(isEn() ? 'en' : 'ar');
$('.tabs [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
