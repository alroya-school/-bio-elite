/* BIO ELITE — النواة: التخزين، الصلاحيات، التوجيه، الأسئلة، الرسوم، التصدير */
window.APP = (() => {
const D = window.BIO;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const now = () => Date.now();
const pct = (c, n) => n ? Math.round(c / n * 100) : 0;
const fmtDate = ts => ts ? new Date(ts).toLocaleDateString('ar-AE', {day: 'numeric', month: 'short'}) : '—';
const fmtFull = ts => ts ? new Date(ts).toLocaleString('ar-AE', {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '—';
const LS = {get(k, d) { try { const v = localStorage.getItem('bioelite:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('bioelite:' + k, JSON.stringify(v)); } catch (e) {} }};

/* ───────── الحالة ───────── */
const S = {
  mode: 'loading',          // loading | cloud | local
  db: null, user: null, uid: null,
  isTeacher: false, asStudent: LS.get('asStudent', false),
  localRole: LS.get('localRole', 'student'),
  canWrite: true,
  grade: LS.get('grade', null),
  P: null,                  // تقدم الطالبة الحالية
  assign: null,             // المسار الذي حددته المعلمة
  custom: {units: [], lessons: [], questions: [], exams: [], videos: {}, hidden: {}},
  comm: {challenge: {}, qweek: {}, approved: {}, hidden: {}, teams: []},
  roster: {classes: [], groups: [], students: []},
  impact: {pre: null, post: null, manual: {}, log: [], need: ''},
  allP: [],                 // لوحة المعلمة: تقدم جميع الطالبات
  posts: [],
  demo: null,               // بيانات توضيحية في لوحة المعلمة (تُفعّل تلقائياً ما دامت لا توجد بيانات حقيقية)
  sample: null, downloads: null
};
const blankP = () => ({code: '', grade: S.grade, pts: 0, lessons: {}, sims: {}, answers: {}, att: [], errs: [], badges: {}, act: [], draft: null, upd: now()});
const role = () => (S.mode === 'cloud' ? (S.isTeacher && !S.asStudent ? 'teacher' : 'student') : (S.localRole === 'teacher' && !S.asStudent ? 'teacher' : 'student'));
const teacherCapable = () => S.mode === 'cloud' ? S.isTeacher : S.localRole === 'teacher';

/* ───────── المحتوى المدمج ───────── */
function C() {
  const cu = S.custom;
  const units = [...D.UNITS, ...(cu.units || [])];
  const lessons = [...D.LESSONS.map(l => Object.assign({}, l, (cu.edits || {})[l.id] || {})), ...(cu.lessons || [])];
  const questions = [...D.Q, ...(cu.questions || [])].filter(q => !(cu.hidden || {})[q.id]);
  return {units, lessons, questions, exams: cu.exams || [], videos: cu.videos || {}};
}
const unitsOf = g => C().units.filter(u => +u.g === +g).sort((a, b) => a.n - b.n);
const lessonsOf = u => C().lessons.filter(l => l.u === u);
const lessonById = id => C().lessons.find(l => l.id === id);
const unitById = id => C().units.find(u => u.id === id);
const qById = id => C().questions.find(q => q.id === id);
const qUnit = q => (lessonById(q.l) || {}).u;
const qGrade = q => (unitById(qUnit(q)) || {}).g;
const qsOfGrade = g => C().questions.filter(q => +qGrade(q) === +g);

/* ───────── التخزين ───────── */
let saveT = null, saving = false, dirty = false;
function saveP(immediate) {
  if (!S.P || S.P._demo) return;
  S.P.upd = now();
  dirty = true;
  clearTimeout(saveT);
  saveT = setTimeout(flush, immediate ? 0 : 900);
}
async function flush() {
  if (!dirty || saving) return;
  saving = true; dirty = false;
  const body = JSON.parse(JSON.stringify(S.P));
  try {
    if (S.mode === 'cloud' && S.canWrite) await S.db.doc('progress/' + S.uid).set(body);
    else LS.set('P:' + (S.mode === 'cloud' ? S.uid : 'local'), body);
  } catch (e) {
    if (e && e.code === 'invalid_argument') { S.canWrite = false; LS.set('P:' + S.uid, body); banner('لا تملكين صلاحية الحفظ في قاعدة بيانات المنصة؛ يُحفظ تقدمك على هذا الجهاز فقط. اطلبي من المعلمة مشاركة المنصة معك بصلاحية «مساهمة».'); }
    else if (e && e.code === 'quota_exceeded') toast('امتلأت سعة قاعدة البيانات؛ أبلغي المعلمة.');
    else dirty = true;
  }
  saving = false;
  if (dirty) saveT = setTimeout(flush, 1500);
}
window.addEventListener('pagehide', () => { if (dirty) flush(); });

async function writeShared(path, body) {
  if (S.mode === 'cloud') {
    try { await S.db.doc(path).set(JSON.parse(JSON.stringify(body))); return true; }
    catch (e) { toast(e && e.code === 'invalid_argument' ? 'ليست لديك صلاحية التعديل هنا.' : 'تعذّر الحفظ، حاولي مرة أخرى.'); return false; }
  }
  LS.set('doc:' + path, body); return true;
}
const saveCustom = () => writeShared('content/custom', S.custom);
const saveComm = () => writeShared('content/community', S.comm);
const saveRoster = () => writeShared('admin/roster', S.roster);
const saveImpact = () => writeShared('admin/impact', S.impact);

async function loadTeacherData() {
  if (S.mode === 'cloud') {
    try {
      const [r, im, ps] = await Promise.all([S.db.doc('admin/roster').get(), S.db.doc('admin/impact').get(), S.db.collection('progress').get()]);
      if (r.exists) S.roster = Object.assign({classes: [], groups: [], students: []}, r.data());
      if (im.exists) S.impact = Object.assign({pre: null, post: null, manual: {}, log: [], need: ''}, JSON.parse(JSON.stringify(im.data())));
      S.allP = ps.docs.map(d => Object.assign({_id: d.id}, d.data())).filter(p => p.code || (p.att || []).length);
      if (S.demo == null) S.demo = !S.allP.length;
    } catch (e) { toast('تعذّر تحميل بيانات الطالبات.'); }
  } else {
    S.roster = LS.get('doc:admin/roster', S.roster);
    S.impact = LS.get('doc:admin/impact', S.impact);
    const me = LS.get('P:local', null);
    S.allP = me && (me.code || (me.att || []).length) ? [Object.assign({_id: 'local'}, me)] : [];
    if (S.demo == null) S.demo = !S.allP.length;
  }
}
async function loadPosts() {
  if (S.mode === 'cloud') {
    try { const s = await S.db.collection('posts').get(); S.posts = s.docs.map(d => Object.assign({_id: d.id}, d.data())); } catch (e) { S.posts = []; }
  } else { const m = LS.get('doc:posts/local', null); S.posts = m ? [Object.assign({_id: 'local'}, m)] : []; }
}
async function savePosts(mine) {
  if (S.mode === 'cloud') { try { await S.db.doc('posts/' + S.uid).set(mine); return true; } catch (e) { toast('تعذّر نشر المشاركة.'); return false; } }
  LS.set('doc:posts/local', mine); return true;
}
async function setAssign(studentId, body) {
  if (S.mode === 'cloud') { try { await S.db.doc('progress/' + studentId + '/t/assign').set(body); return true; } catch (e) { return false; } }
  LS.set('doc:assign', body); return true;
}

async function boot(render) {
  S.mode = 'loading';
  let db = null, user = null;
  try { [db, user] = await Promise.all([window.claude ? claude.use('db') : null, window.claude ? claude.use('user') : null]); } catch (e) {}
  try { S.sample = window.claude ? await claude.use('sample') : null; } catch (e) { S.sample = null; }
  try { S.downloads = window.claude ? await claude.use('downloads') : null; } catch (e) { S.downloads = null; }
  S.db = db; S.user = user;
  let id = null;
  if (db && user) { try { id = await user.id(); } catch (e) {} }
  if (db && id) {
    S.mode = 'cloud'; S.uid = id;
    try { S.isTeacher = !!(await user.canEdit()); } catch (e) { S.isTeacher = false; }
    try { const w = await user.can('data.write'); if (w === false) S.canWrite = false; } catch (e) {}
    const t = setTimeout(() => banner('تعذّر الوصول إلى قاعدة البيانات حتى الآن؛ قد تكون البيانات المعروضة غير محدّثة.'), 10000);
    try {
      const [cu, cm, me, as] = await Promise.all([db.doc('content/custom').get(), db.doc('content/community').get(), db.doc('progress/' + id).get(), db.doc('progress/' + id + '/t/assign').get()]);
      if (cu.exists) S.custom = Object.assign(S.custom, JSON.parse(JSON.stringify(cu.data())));
      if (cm.exists) S.comm = Object.assign(S.comm, JSON.parse(JSON.stringify(cm.data())));
      S.P = me.exists ? Object.assign(blankP(), JSON.parse(JSON.stringify(me.data()))) : (LS.get('P:' + id, null) || blankP());
      if (as.exists) S.assign = as.data();
    } catch (e) { S.P = LS.get('P:' + id, null) || blankP(); }
    clearTimeout(t);
    if (!S.canWrite && !S.isTeacher) banner('صلاحيتك على المنصة «عرض فقط»، لذا يُحفظ تقدمك على هذا الجهاز. اطلبي من المعلمة مشاركة المنصة معك بصلاحية «مساهمة».');
    // متابعة تحديثات المحتوى الذي تنشره المعلمة
    db.doc('content/community').onSnapshot(s => { if (s.exists) { S.comm = Object.assign(S.comm, JSON.parse(JSON.stringify(s.data()))); } }, () => {});
  } else {
    S.mode = 'local';
    S.custom = Object.assign(S.custom, LS.get('doc:content/custom', {}));
    S.comm = Object.assign(S.comm, LS.get('doc:content/community', {}));
    S.P = Object.assign(blankP(), LS.get('P:local', {}));
    S.assign = LS.get('doc:assign', null);
    banner('تُحفظ بياناتك وتقدّمك في هذا المتصفح وعلى هذا الجهاز فقط.');
  }
  if (S.P && !S.grade && S.P.grade) S.grade = S.P.grade;
  if (teacherCapable()) await loadTeacherData();
  render();
}

/* ───────── واجهة عامة ───────── */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2800); }
function banner(t) { const b = $('#banner'); b.textContent = t; b.hidden = false; }
function modal(html, onMount) { $('#mbody').innerHTML = html; $('#modal').hidden = false; if (onMount) onMount($('#mbody')); }
function closeModal() { $('#modal').hidden = true; $('#mbody').innerHTML = ''; }
$('#mclose').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ───────── النقاط والشارات والأخطاء ───────── */
const BADGES = [
  {id: 'first-lesson', t: 'أول درس', d: 'أكملتِ أول درس في المكتبة', test: P => Object.keys(P.lessons).length >= 1},
  {id: 'five-lessons', t: 'قارئة مثابرة', d: 'أكملتِ 5 دروس', test: P => Object.keys(P.lessons).length >= 5},
  {id: 'first-sim', t: 'عالمة المختبر', d: 'أنهيتِ أول تجربة افتراضية', test: P => Object.keys(P.sims).length >= 1},
  {id: 'three-sims', t: 'مستكشفة', d: 'أنهيتِ 3 تجارب افتراضية', test: P => Object.keys(P.sims).length >= 3},
  {id: 'first-exam', t: 'خطوة التحدي', d: 'أنجزتِ أول اختبار', test: P => P.att.length >= 1},
  {id: 'ninety', t: 'تميّز', d: 'حصلتِ على 90% أو أكثر في اختبار', test: P => P.att.some(a => pct(a.score, a.max) >= 90)},
  {id: 'fixer', t: 'طبيبة الأخطاء', d: 'عالجتِ 5 أخطاء في عيادة الأخطاء', test: P => P.errs.filter(e => e.fixed).length >= 5},
  {id: 'fifty-q', t: 'متدربة نشيطة', d: 'أجبتِ عن 50 سؤالاً', test: P => Object.keys(P.answers).length >= 50},
  {id: 'pts300', t: '300 نقطة', d: 'جمعتِ 300 نقطة تعلّم', test: P => P.pts >= 300}
];
const LEVELS = [[0, 'مستكشفة'], [100, 'باحثة'], [250, 'محللة'], [500, 'عالمة'], [900, 'عالمة متميزة']];
const levelOf = pts => { let i = 0; LEVELS.forEach((l, k) => { if (pts >= l[0]) i = k; }); const nx = LEVELS[i + 1]; return {i, name: LEVELS[i][1], next: nx ? nx[0] : null, base: LEVELS[i][0]}; };
function addPts(n, what) {
  const P = S.P; P.pts = (P.pts || 0) + n;
  if (what) { P.act.unshift({t: what, ts: now()}); P.act = P.act.slice(0, 30); }
  BADGES.forEach(b => { if (!P.badges[b.id] && b.test(P)) { P.badges[b.id] = now(); setTimeout(() => toast('شارة جديدة: ' + b.t), 400); } });
  saveP();
}
function recordAnswer(q, ok, ctx) {
  const P = S.P;
  P.answers[q.id] = [ok ? 1 : 0, now()];
  if (!ok) P.errs.push({q: q.id, e: q.err, l: q.l, ts: now(), fixed: 0, ctx: ctx || 'تدريب'});
  else P.errs.forEach(e => { if (!e.fixed && e.l === q.l && e.e === q.err && e.q !== q.id) e.fixed = now(); });
  if (P.errs.length > 300) P.errs = P.errs.slice(-300);
  addPts(ok ? 5 : 1);
}
function lessonDone(lid) { if (!S.P.lessons[lid]) { S.P.lessons[lid] = now(); addPts(15, 'أكملتِ درس: ' + ((lessonById(lid) || {}).t || '')); } }
function simDone(id, title) { if (!S.P.sims[id]) { S.P.sims[id] = now(); addPts(20, 'أنهيتِ تجربة: ' + title); } }

/* إتقان الوحدات والمهارات من إجابات الطالبة */
function mastery(P, g) {
  const by = {u: {}, sk: {}, lv: {}};
  Object.entries(P.answers || {}).forEach(([id, v]) => {
    const q = qById(id); if (!q) return; if (g && +qGrade(q) !== +g) return;
    const u = qUnit(q);
    [[by.u, u], [by.sk, q.sk], [by.lv, q.lv]].forEach(([m, k]) => { m[k] = m[k] || {c: 0, n: 0}; m[k].n++; m[k].c += v[0]; });
  });
  return by;
}
function suggestPath(P, g) {
  const m = mastery(P, g); let c = 0, n = 0;
  Object.values(m.u).forEach(x => { c += x.c; n += x.n; });
  (P.att || []).filter(a => +a.g === +g).slice(-3).forEach(a => { c += a.score; n += a.max; });
  if (n < 5) return {path: null, p: null, n};
  const p = pct(c, n);
  return {path: p < 60 ? 'found' : p < 85 ? 'master' : 'excel', p, n};
}
const PATHS = {found: {t: 'مسار التأسيس', c: '#4890E0', d: 'شرح مبسّط، أنشطة قصيرة، أسئلة متدرجة، وتدريبات علاجية.'}, master: {t: 'مسار الإتقان', c: '#6D5DFC', d: 'أسئلة تطبيقية، ربط المفاهيم، تحليل الرسوم والجداول، وتفسير الظواهر.'}, excel: {t: 'مسار التميّز', c: '#4A43C9', d: 'أسئلة تفكير عليا، تجارب غير مألوفة، مواقف علمية معقّدة، وتحديات إثرائية.'}};

/* ───────── الأسئلة: عرض وتصحيح ───────── */
const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];
function seeded(arr, seed) { const a = arr.map((v, i) => [v, i]); let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function qMeta(q) {
  const l = lessonById(q.l);
  return `<div class="qmeta"><span class="pill navy">${esc(D.LEVELS[q.lv] || '')}</span><span class="pill">${esc(D.SKILLS[q.sk] || '')}</span>${l ? `<span class="pill">${esc(l.t)}</span>` : ''}${q.src === 'pdf' ? '<span class="pill em">من ملف المراجعة</span>' : q.src === 't' ? '<span class="pill em">أضافته المعلمة</span>' : '<span class="pill gold">مُعدّ للمنصة</span>'}${q.enrich ? '<span class="pill gold">إثرائي</span>' : ''}</div>`;
}
const TYPE_NAME = {mcq: 'اختيار من متعدد', tf: 'صح وخطأ مع التصحيح', match: 'توصيل', order: 'ترتيب المراحل'};
function qBody(q, ans, locked) {
  let h = `<div class="qtext">${esc(q.q)}</div>`;
  if (q.fig) h += `<div class="fig" style="min-height:0"><svg viewBox="0 0 420 230" role="img" aria-label="رسم بياني للسؤال" style="position:static;height:auto;direction:ltr">${FIG[q.fig] ? FIG[q.fig]() : ''}</svg></div>`;
  if (q.type === 'mcq') {
    h += `<div class="opts">${q.o.map((o, i) => `<button class="opt${ans === i ? ' sel' : ''}" data-a="${i}" ${locked ? 'disabled' : ''}><span class="k">${KEYS[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
  } else if (q.type === 'tf') {
    const v = ans && ans.v;
    h += `<div class="row"><button class="opt${v === true ? ' sel' : ''}" style="width:auto;flex:1" data-tf="1" ${locked ? 'disabled' : ''}><span class="k">✓</span>صحيحة</button><button class="opt${v === false ? ' sel' : ''}" style="width:auto;flex:1" data-tf="0" ${locked ? 'disabled' : ''}><span class="k">✗</span>خاطئة</button></div>`;
    if (v === false && q.corr) h += `<p class="sm" style="margin:12px 0 6px"><b>اختاري التصحيح المناسب للعبارة:</b></p><div class="opts">${q.corr.map((c, i) => `<button class="opt${ans.c === i ? ' sel' : ''}" data-c="${i}" ${locked ? 'disabled' : ''}><span class="k">${i + 1}</span><span>${esc(c)}</span></button>`).join('')}</div>`;
  } else if (q.type === 'match') {
    const rights = seeded(q.pairs.map(p => p[1]), q.id);
    h += q.pairs.map((p, i) => `<div class="mrow"><b>${esc(p[0])}</b><select data-m="${i}" ${locked ? 'disabled' : ''} aria-label="اختيار مقابل ${esc(p[0])}"><option value="">— اختاري —</option>${rights.map(([r, ri]) => `<option value="${ri}" ${ans && ans[i] === ri ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>`).join('');
  } else if (q.type === 'order') {
    const ord = ans || seeded(q.items, q.id).map(x => x[1]);
    h += `<div data-ord="${esc(JSON.stringify(ord))}">${ord.map((ix, k) => `<div class="ord"><b>${k + 1}</b><span>${esc(q.items[ix])}</span><button data-up="${k}" ${locked || k === 0 ? 'disabled' : ''} aria-label="أعلى">▲</button><button data-dn="${k}" ${locked || k === ord.length - 1 ? 'disabled' : ''} aria-label="أسفل">▼</button></div>`).join('')}</div>`;
  }
  return h;
}
function isAnswered(q, a) {
  if (a == null) return false;
  if (q.type === 'tf') return a.v === true || (a.v === false && (!q.corr || a.c != null));
  if (q.type === 'match') return Array.isArray(a) && q.pairs.every((_, i) => a[i] != null);
  return true;
}
function grade(q, a) {
  if (!isAnswered(q, a)) return false;
  if (q.type === 'mcq') return a === q.a;
  if (q.type === 'tf') return q.a ? a.v === true : (a.v === false && (!q.corr || a.c === q.ca));
  if (q.type === 'match') return q.pairs.every((_, i) => a[i] === i);
  if (q.type === 'order') return a.every((v, i) => v === i);
  return false;
}
function feedback(q, a) {
  const ok = grade(q, a);
  let h = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}</b>`;
  if (!ok) {
    if (q.type === 'mcq') h += `<div class="sm">الإجابة الصحيحة: <b>${KEYS[q.a]}) ${esc(q.o[q.a])}</b></div>${q.why && q.why[a] ? `<div class="sm">لماذا لم يكن اختيارك صحيحاً؟ ${esc(q.why[a])}</div>` : ''}`;
    if (q.type === 'tf') h += `<div class="sm">العبارة ${q.a ? 'صحيحة' : 'خاطئة'}${q.corr ? '، وتصحيحها: <b>' + esc(q.corr[q.ca]) + '</b>' : ''}</div>`;
    if (q.type === 'match') h += `<div class="sm">${q.pairs.map(p => esc(p[0]) + ' ← ' + esc(p[1])).join(' · ')}</div>`;
    if (q.type === 'order') h += `<ol class="sm" style="margin:6px 0">${q.items.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`;
  }
  h += `<div class="sm" style="margin-top:6px"><b>التفسير العلمي:</b> ${esc(q.x || '')}</div>`;
  if (!ok) { const l = lessonById(q.l); const er = D.ERRORS[q.err]; h += `<div class="sm" style="margin-top:6px">${er ? `<span class="pill red">${esc(er.t)}</span> ` : ''}راجعي مفهوم: <a href="#library" data-open-lesson="${esc(q.l)}">${esc(l ? l.t : '')}</a></div>`; }
  return h + '</div>';
}
/* يركّب سؤالاً تفاعلياً داخل عنصر؛ mode: practice (تغذية فورية) أو exam */
function mountQ(el, q, opts = {}) {
  let ans = opts.ans ?? null, locked = !!opts.locked;
  const draw = () => {
    el.innerHTML = `<div class="qcard">${opts.num ? `<div class="xs mut">سؤال ${opts.num}${opts.total ? ' من ' + opts.total : ''} · ${TYPE_NAME[q.type]}</div>` : ''}${opts.hideMeta ? '' : qMeta(q)}${qBody(q, ans, locked)}${opts.mode === 'practice' && !locked ? `<div class="row" style="margin-top:12px"><button class="btn p" data-check ${isAnswered(q, ans) ? '' : 'disabled'}>تحقّقي من إجابتك</button></div>` : ''}${locked && opts.mode === 'practice' ? feedback(q, ans) : ''}${opts.showFb ? feedback(q, ans) : ''}</div>`;
  };
  draw();
  el.onclick = e => {
    if (locked) { const ol = e.target.closest('[data-open-lesson]'); if (ol) { e.preventDefault(); window.STU && STU.openLesson(ol.dataset.openLesson); } return; }
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.a != null) ans = +t.dataset.a;
    else if (t.dataset.tf != null) ans = {v: t.dataset.tf === '1', c: null};
    else if (t.dataset.c != null) ans = Object.assign({}, ans, {c: +t.dataset.c});
    else if (t.dataset.up != null || t.dataset.dn != null) { const ord = JSON.parse(t.closest('[data-ord]').dataset.ord); const k = +(t.dataset.up ?? t.dataset.dn); const j = t.dataset.up != null ? k - 1 : k + 1; [ord[k], ord[j]] = [ord[j], ord[k]]; ans = ord; }
    else if (t.hasAttribute('data-check')) { locked = true; const ok = grade(q, ans); recordAnswer(q, ok, opts.ctx); draw(); opts.onDone && opts.onDone(ok, ans); return; }
    else return;
    if (q.type === 'order' && ans == null) ans = JSON.parse(el.querySelector('[data-ord]').dataset.ord);
    draw(); opts.onChange && opts.onChange(ans);
  };
  el.onchange = e => {
    const s = e.target.closest('select[data-m]'); if (!s || locked) return;
    ans = Array.isArray(ans) ? ans.slice() : q.pairs.map(() => null);
    ans[+s.dataset.m] = s.value === '' ? null : +s.value;
    draw(); opts.onChange && opts.onChange(ans);
  };
  if (q.type === 'order' && ans == null) { ans = seeded(q.items, q.id).map(x => x[1]); opts.onChange && opts.onChange(ans); }
  return {get: () => ans};
}

/* ───────── رسوم الأسئلة (viewBox 420×230) ───────── */
const ax = (xl, yl) => `<g font-size="11" fill="currentColor" style="color:var(--mut)"><line x1="50" y1="195" x2="400" y2="195" stroke="currentColor"/><line x1="50" y1="20" x2="50" y2="195" stroke="currentColor"/><text x="225" y="222" text-anchor="middle">${xl}</text><text x="14" y="108" text-anchor="middle" transform="rotate(-90 14 108)">${yl}</text></g>`;
const FIG = {
  glucose: () => `${ax('الوقت (ساعات)', 'الجلوكوز في الدم')}<rect x="50" y="95" width="350" height="45" fill="#4890E0" opacity=".14"/><text x="395" y="90" font-size="10" text-anchor="end" fill="#6D5DFC">النطاق الطبيعي</text><path d="M50 120 C90 120 100 118 120 70 C135 40 150 60 175 110 C190 135 210 125 240 118 C260 75 275 60 295 105 C310 128 330 122 400 120" fill="none" stroke="#6D5DFC" stroke-width="3"/><text x="122" y="40" font-size="10" text-anchor="middle">وجبة</text><text x="275" y="52" font-size="10" text-anchor="middle">وجبة</text>`,
  exo: () => `${ax('سير التفاعل', 'الطاقة')}<path d="M60 90 L130 90 C170 90 180 35 210 35 C240 35 255 150 300 150 L395 150" fill="none" stroke="#4A43C9" stroke-width="3" style="stroke:var(--ink)"/><text x="95" y="82" font-size="11" text-anchor="middle">المتفاعلات</text><text x="350" y="142" font-size="11" text-anchor="middle">النواتج</text><line x1="210" y1="35" x2="210" y2="90" stroke="#4890E0" stroke-dasharray="4"/><text x="216" y="66" font-size="10" fill="#4890E0">طاقة التنشيط</text>`,
  endo: () => `${ax('سير التفاعل', 'الطاقة')}<path d="M60 160 L130 160 C170 160 180 40 210 40 C240 40 255 95 300 95 L395 95" fill="none" stroke-width="3" style="stroke:var(--ink)"/><text x="95" y="152" font-size="11" text-anchor="middle">المتفاعلات</text><text x="350" y="87" font-size="11" text-anchor="middle">النواتج</text>`,
  enzyme: () => `${ax('سير التفاعل', 'الطاقة')}<path d="M60 140 L120 140 C160 140 175 30 210 30 C245 30 260 165 300 165 L395 165" fill="none" stroke-width="3" style="stroke:var(--ink)"/><path d="M60 140 L120 140 C160 140 175 95 210 95 C245 95 260 165 300 165 L395 165" fill="none" stroke="#8B7DFF" stroke-width="3" stroke-dasharray="6 4"/><text x="210" y="24" font-size="10" text-anchor="middle">دون إنزيم</text><text x="210" y="88" font-size="10" text-anchor="middle" fill="#6D5DFC">مع إنزيم</text>`,
  temp: () => `${ax('درجة الحرارة °C', 'سرعة التفاعل')}${[0, 20, 40, 60, 80].map(t => `<text x="${50 + t * 4.2}" y="208" font-size="9" text-anchor="middle">${t}</text>`).join('')}<path d="M50 190 C110 185 170 50 205 50 C230 50 245 170 270 192" fill="none" stroke="#6D5DFC" stroke-width="3"/><path d="M180 192 C250 180 310 40 345 40 C365 40 378 150 395 190" fill="none" stroke="#3D7BD9" stroke-width="3"/><text x="205" y="42" font-size="11" text-anchor="middle" fill="#6D5DFC">(أ)</text><text x="345" y="32" font-size="11" text-anchor="middle" fill="#3D7BD9">(ب)</text>`,
  outbreak: () => `${ax('الأسابيع', 'عدد الحالات')}<path d="M50 175 ${Array.from({length: 18}, (_, i) => `L${50 + i * 20} ${175 - (i % 3)}`).join(' ')}" fill="none" stroke="#6D5DFC" stroke-width="3"/><path d="M50 190 L170 188 C200 186 220 40 250 40 C280 40 300 180 330 186 L400 188" fill="none" stroke="#d2475a" stroke-width="3"/><text x="110" y="166" font-size="11" fill="#6D5DFC">(أ)</text><text x="250" y="32" font-size="11" text-anchor="middle" fill="#d2475a">(ب)</text>`,
  immune: () => `${ax('الأيام', 'تركيز الأجسام المضادة')}<path d="M55 190 C90 190 100 150 125 150 C150 150 160 185 200 188 L230 188 C245 188 250 40 275 40 C300 40 320 120 395 140" fill="none" stroke="#6D5DFC" stroke-width="3"/><line x1="70" y1="195" x2="70" y2="175" stroke="#d2475a" stroke-width="2"/><line x1="230" y1="195" x2="230" y2="175" stroke="#d2475a" stroke-width="2"/><text x="70" y="170" font-size="9" text-anchor="middle" fill="#d2475a">تعرّض 1</text><text x="230" y="170" font-size="9" text-anchor="middle" fill="#d2475a">تعرّض 2</text>`
};

/* ───────── رسوم بيانية عامة ───────── */
function lineChart(el, series, o = {}) {
  el.classList.add('chart'); el.innerHTML = '<svg></svg>';
  const s = el.firstChild;
  const draw = () => {
    const W = s.clientWidth || 600, H = s.clientHeight || 240, L = 40, R = 14, T = 14, B = 30;
    const max = o.max ?? Math.max(10, ...series.flatMap(x => x.v.filter(v => v != null)));
    const n = Math.max(2, ...series.map(x => x.v.length));
    const X = i => L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => T + (H - T - B) * (1 - v / max);
    let h = '';
    [0, .25, .5, .75, 1].forEach(f => { const v = Math.round(max * f); h += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${v}${o.unit || ''}</text>`; });
    (o.labels || []).forEach((t, i) => { if (W < 520 && i % 2 && i !== n - 1) return; h += `<text x="${X(i)}" y="${H - 8}" font-size="11" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" fill="currentColor" opacity=".6">${esc(t)}</text>`; });
    series.forEach(sr => {
      const pts = sr.v.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
      if (!pts.length) return;
      h += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${sr.c}" stroke-width="2.5" ${sr.dash ? 'stroke-dasharray="6 4"' : ''}/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${sr.c}"/>`).join('');
    });
    s.innerHTML = h; s.setAttribute('style', 'color:var(--ink);direction:ltr');
  };
  const ro = new ResizeObserver(draw); ro.observe(s); draw();
}
const bars = (rows, o = {}) => rows.length ? rows.map(r => `<div class="brow"><span>${esc(r[0])}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, r[1]))}%;${r[2] ? 'background:' + r[2] : ''}"></i></div><span>${r[3] ?? (Math.round(r[1]) + '%')}</span></div>`).join('') : `<div class="empty sm">${o.empty || 'لا توجد بيانات بعد.'}</div>`;

/* ───────── التصدير ───────── */
const libs = {};
function loadLib(name, url) { return libs[name] || (libs[name] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = () => res(window[name]); s.onerror = () => { libs[name] = null; rej(new Error('lib')); }; document.head.appendChild(s); })); }
async function saveFile(filename, data) {
  if (S.downloads) {
    try { await S.downloads.save({filename, data}); toast('تم تجهيز الملف: ' + filename); return true; }
    catch (e) { if (e && e.code === 'declined') return false; if (e && e.code === 'host_unavailable') { toast('هذا التطبيق لا يحفظ الملفات؛ افتحي المنصة من المتصفح.'); return false; } }
  }
  try { const blob = data instanceof Blob ? data : new Blob([data]); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); toast('تم تجهيز الملف: ' + filename); return true; }
  catch (e) { toast('تعذّر تنزيل الملف في هذا العرض.'); return false; }
}
function toCSV(rows) { return '﻿' + rows.map(r => r.map(c => { const v = String(c ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n'); }
async function exportXLSX(filename, sheets) {
  try {
    const X = await loadLib('XLSX', 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    const wb = X.utils.book_new(); wb.Workbook = {Views: [{RTL: true}]};
    sheets.forEach(([name, rows]) => X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), name.slice(0, 31)));
    const buf = X.write(wb, {type: 'array', bookType: 'xlsx'});
    return saveFile(filename + '.xlsx', new Blob([buf]));
  } catch (e) { toast('تعذّر إنشاء ملف Excel، سيُصدَّر بصيغة CSV.'); return saveFile(filename + '.csv', toCSV(sheets[0][1])); }
}
const docShell = (title, body) => `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:"Almarai",Tahoma,sans-serif;color:#4A43C9;margin:28px;line-height:1.7}h1{color:#6D5DFC;font-size:24px;margin:0 0 4px}h2{font-size:18px;border-bottom:2px solid #4890E0;padding-bottom:4px;margin-top:22px}table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}th,td{border:1px solid #cfe0da;padding:6px 8px;text-align:right}th{background:#e8f4ef}.m{color:#55697a;font-size:12px}.demo{background:#fff2c8;border:1px solid #F2A93B;padding:6px 10px;border-radius:6px;display:inline-block}.bar{height:9px;background:#e3eeea;border-radius:9px}.bar i{display:block;height:9px;background:#6D5DFC;border-radius:9px}</style></head><body><div class="m">BIO ELITE – منصة التميز في الأحياء · مدرسة الرؤية – الحلقة الثانية والثالثة – بنات · إعداد: أ. شيماء الشحي · ${esc(fmtFull(now()))}</div>${body}</body></html>`;
async function exportReport(filename, title, body, fmt) {
  const html = docShell(title, body);
  if (fmt === 'html') return saveFile(filename + '.html', html);
  try {
    const h2p = await loadLib('html2pdf', 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js');
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff;color:#4A43C9;direction:rtl';
    box.innerHTML = html.replace(/^[\s\S]*<body>/, '').replace(/<\/body>[\s\S]*$/, '');
    const st = document.createElement('style'); st.textContent = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace('body{', '.pdfroot{'); box.prepend(st); box.className = 'pdfroot';
    document.body.appendChild(box);
    const blob = await h2p().set({margin: 10, filename: filename + '.pdf', html2canvas: {scale: 2, backgroundColor: '#ffffff'}, jsPDF: {unit: 'mm', format: 'a4'}, pagebreak: {mode: ['css', 'legacy']}}).from(box).outputPdf('blob');
    box.remove();
    return saveFile(filename + '.pdf', blob);
  } catch (e) { toast('تعذّر إنشاء PDF هنا؛ سيُصدَّر تقرير HTML قابل للطباعة.'); return saveFile(filename + '.html', html); }
}

return {D, S, $, $$, esc, uid, now, pct, fmtDate, fmtFull, LS, C, unitsOf, lessonsOf, lessonById, unitById, qById, qUnit, qGrade, qsOfGrade, saveP, flush, writeShared, saveCustom, saveComm, saveRoster, saveImpact, loadTeacherData, loadPosts, savePosts, setAssign, boot, toast, banner, modal, closeModal, BADGES, LEVELS, levelOf, addPts, recordAnswer, lessonDone, simDone, mastery, suggestPath, PATHS, mountQ, grade, isAnswered, feedback, qBody, qMeta, TYPE_NAME, KEYS, seeded, FIG, lineChart, bars, saveFile, toCSV, exportXLSX, exportReport, docShell, role, teacherCapable, blankP};
})();
