/* BIO ELITE — لوحة تحكم المعلمة ونظام قياس أثر التعلم */
window.TCH = (() => {
const A = window.APP, D = A.D, S = A.S, R = STU.routes, {esc, $, $$, pct} = A;
const main = $('#main');
let tab = 'over', tg = 11, focus = null, cls = '';

/* ───────── بيانات توضيحية (لا تُحفظ أبداً) ───────── */
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function makeDemo() {
  const r = rng(2026), out = [];
  [11, 12].forEach(g => {
    const qs = A.qsOfGrade(g).filter(q => !q.sim);
    const real = (S.roster.students || []).filter(s => +s.grade === g);
    const list = real.length ? real.map(s => s.code) : Array.from({length: 14}, (_, i) => `DEMO-${g}-${String(i + 1).padStart(2, '0')}`);
    for (const code of list) {
      const abil = .35 + r() * .55;
      const P = A.blankP(); P.code = code; P.grade = g; P._demo = 1;
      const day = 864e5, t0 = Date.now() - 50 * day;
      const take = (phase, shift, ts) => { const items = [], by = {sk: {}, u: {}, lv: {}}; let sc = 0; A.seeded(qs, code + phase).slice(0, 20).forEach(([q]) => { const p = Math.max(.05, Math.min(.97, abil + shift - (q.lv - 2) * .1 + (r() - .5) * .2)); const ok = r() < p ? 1 : 0; sc += ok; items.push([q.id, ok, null]); [[by.sk, q.sk], [by.u, A.qUnit(q)], [by.lv, q.lv]].forEach(([m, k]) => { m[k] = m[k] || {c: 0, n: 0}; m[k].n++; m[k].c += ok; }); P.answers[q.id] = [ok, ts]; if (!ok) P.errs.push({q: q.id, e: q.err, l: q.l, ts, fixed: r() < .65 ? ts + 5 * day : 0}); }); P.att.push({id: code + phase, ex: 'demo-' + phase, title: phase === 'pre' ? 'الاختبار التشخيصي القبلي' : phase === 'post' ? 'الاختبار البعدي المكافئ' : 'اختبار قصير', kind: 'teacher', phase: phase === 'mid' ? null : phase, g, ts, dur: 1500, score: sc, max: items.length, by, items}); };
      take('pre', 0, t0);
      take('mid', (r() - .4) * .2, t0 + 20 * day);
      take('post', (r() - .35) * .3, t0 + 45 * day);
      A.lessonsOf(A.unitsOf(g)[0].id).concat(A.lessonsOf(A.unitsOf(g)[1].id)).forEach(l => { if (r() < abil + .2) P.lessons[l.id] = t0 + r() * 40 * day; });
      SIMS.LIST.filter(s => s.g === g).forEach(s => { if (r() < abil) P.sims[s.id] = t0 + r() * 40 * day; });
      P.pts = Object.keys(P.answers).length * 4 + Object.keys(P.lessons).length * 15; P.upd = t0 + (30 + r() * 20) * day;
      out.push(P);
    }
  });
  return out;
}
let demoCache = null, demoKey = '';
const studs = g => { if (S.demo) { const k = (S.roster.students || []).map(s => s.code).join(); if (!demoCache || k !== demoKey) { demoKey = k; demoCache = makeDemo(); } } const inCls = p => !cls || (S.roster.students || []).some(s => s.code === p.code && s.classId === cls); return (S.demo ? demoCache : S.allP).filter(p => (!g || +p.grade === +g) && inCls(p)); };
const nameOf = code => { const s = (S.roster.students || []).find(x => x.code === code); return s && s.name ? s.name : ''; };
const label = p => `${nameOf(p.code) ? esc(nameOf(p.code)) + ' · ' : ''}<span class="mut">${esc(p.code || 'بلا رمز')}</span>`;
const demoTag = () => '';
const overall = (p, g) => { const m = A.mastery(p, g); let c = 0, n = 0; Object.values(m.u).forEach(x => { c += x.c; n += x.n; }); return n ? pct(c, n) : null; };
const lastAct = p => Math.max(p.upd || 0, ...(p.att || []).map(a => a.ts));
function weekly(list) { const W = 7 * 864e5, end = Date.now(); return [...Array(8).keys()].map(i => { const a = end - (8 - i) * W, b = a + W; const xs = list.flatMap(p => (p.att || []).filter(t => t.ts >= a && t.ts < b)); return {lab: A.fmtDate(b), v: xs.length ? Math.round(xs.reduce((s, t) => s + pct(t.score, t.max), 0) / xs.length) : null}; }); }
function trend(p) { const at = (p.att || []); if (at.length < 2) return null; const f = at.slice(0, Math.ceil(at.length / 2)), l = at.slice(Math.ceil(at.length / 2)); const av = xs => xs.reduce((s, t) => s + pct(t.score, t.max), 0) / xs.length; return Math.round(av(l) - av(f)); }
function needsHelp(p, g) { const o = overall(p, g); const open = (p.errs || []).filter(e => !e.fixed).length; const idle = (Date.now() - lastAct(p)) / 864e5; const why = []; if (o != null && o < 60) why.push('إتقان ' + o + '%'); if (open >= 8) why.push(open + ' خطأ مفتوح'); if (idle > 14) why.push('غير نشطة ' + Math.round(idle) + ' يوماً'); return why; }

/* ───────── الهيكل ───────── */
const TABS = [['over', 'لوحة التحليلات'], ['classes', 'الصفوف والمجموعات'], ['students', 'الطالبات وحساباتهن'], ['content', 'الدروس والوحدات'], ['qbank', 'إدارة بنك الأسئلة'], ['exams', 'إنشاء الاختبارات'], ['paths', 'مسارات التعلم'], ['one', 'متابعة طالبة'], ['errors', 'الأخطاء الأكثر تكراراً'], ['activity', 'إنجاز الأنشطة'], ['reports', 'تصدير التقارير'], ['comm', 'إدارة المجتمع']];
R.teacher = () => {
  if (S.demo == null) S.demo = !S.allP.length;
  main.innerHTML = `<section class="band" style="padding-bottom:12px"><div class="wrap"><div class="secthead"><div><h2>لوحة تحكم المعلمة</h2><p class="mut">مستقلة عن واجهة الطالبات. رحلتك: تشخيص المستوى ← تحديد الاحتياجات ← تصميم الأنشطة ← متابعة التطبيق ← تحليل النتائج ← قياس الأثر.</p></div>
   <div class="row"><div class="tabs" style="margin:0"><button data-g="11" class="${tg === 11 ? 'on' : ''}">الحادي عشر</button><button data-g="12" class="${tg === 12 ? 'on' : ''}">الثاني عشر</button></div><select id="cls" aria-label="الشعبة" style="width:auto"><option value="">كل الشعب</option>${(S.roster.classes || []).filter(c => +c.grade === tg).map(c => `<option value="${esc(c.id)}" ${cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><label class="row xs mut"><input type="checkbox" id="dm" ${S.demo ? 'checked' : ''}> وضع العرض</label><button class="btn sm" id="rf">تحديث البيانات</button></div></div>
   ${S.demo ? '<p class="xs mut" style="margin:0 0 8px">وضع العرض التوضيحي مفعّل.</p>' : ''}
   ${S.mode === 'local' ? '<div class="callout sm" style="margin-bottom:10px">النسخة المحلية ترى تقدم هذا المتصفح فقط. في النسخة المتصلة تظهر هنا كل طالبة شاركتِ معها المنصة.</div>' : ''}</div></section>
   <section class="band" style="padding-top:0"><div class="wrap side"><div class="vlist">${TABS.map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div id="tb"></div></div></section>`;
  $$('[data-t]', main).forEach(b => b.onclick = () => { tab = b.dataset.t; R.teacher(); });
  $$('[data-g]', main).forEach(b => b.onclick = () => { tg = +b.dataset.g; cls = ''; R.teacher(); });
  $('#cls', main).onchange = e => { cls = e.target.value; R.teacher(); };
  $('#dm', main).onchange = e => { S.demo = e.target.checked; R.teacher(); };
  $('#rf', main).onclick = async () => { await A.loadTeacherData(); A.toast('تم التحديث.'); R.teacher(); };
  V[tab]($('#tb', main));
};
const V = {};

/* لوحة التحليلات */
V.over = el => {
  const ps = studs(tg), g = tg;
  if (!ps.length) { el.innerHTML = `<div class="empty"><h3>لا توجد بيانات طالبات في ${esc(D.GRADES[g].name)} بعد.</h3><p>1) أضيفي الطالبات ورموزهن من «الطالبات وحساباتهن». 2) شاركي رابط المنصة معهن بصلاحية «مساهمة» (Contributor) من زر المشاركة في Claude. 3) تُدخل كل طالبة رمزها عند أول دخول. أو فعّلي «عرض بيانات توضيحية» لتجربة اللوحة.</p></div>`; return; }
  const ov = ps.map(p => overall(p, g)).filter(x => x != null);
  const avg = ov.length ? Math.round(ov.reduce((a, b) => a + b, 0) / ov.length) : 0;
  const dist = {found: 0, master: 0, excel: 0, none: 0}; ps.forEach(p => { const s = A.suggestPath(p, g); dist[s.path || 'none']++; });
  const um = A.unitsOf(g).map(u => { let c = 0, n = 0; ps.forEach(p => { const x = A.mastery(p, g).u[u.id]; if (x) { c += x.c; n += x.n; } }); return [u.t, pct(c, n), null, n ? pct(c, n) + '%' : '—']; });
  const lessonRate = A.unitsOf(g).flatMap(u => A.lessonsOf(u.id)).map(l => { let c = 0, n = 0; ps.forEach(p => Object.entries(p.answers || {}).forEach(([id, v]) => { const q = A.qById(id); if (q && q.l === l.id) { n++; c += v[0]; } })); return [l.t, n ? pct(c, n) : null, n]; }).filter(x => x[1] != null && x[2] >= 3).sort((a, b) => a[1] - b[1]);
  const imp = ps.map(p => [p, trend(p)]).filter(x => x[1] != null && x[1] >= 10).sort((a, b) => b[1] - a[1]);
  const help = ps.map(p => [p, needsHelp(p, g)]).filter(x => x[1].length);
  const wk = weekly(ps);
  el.innerHTML = `${demoTag()}<div class="kpi" style="margin:10px 0 16px"><div class="card"><div class="stat"><b>${ps.length}</b><span>طالبة لها نشاط</span></div></div><div class="card"><div class="stat"><b>${avg}%</b><span>متوسط أداء الطالبات</span></div></div><div class="card"><div class="stat"><b>${ps.reduce((s, p) => s + (p.att || []).length, 0)}</b><span>اختباراً منجزاً</span></div></div><div class="card"><div class="stat"><b>${help.length}</b><span>تحتاج تدخلاً</span></div></div></div>
   <div class="grid g2"><div class="card"><h3>نسبة الإتقان حسب الوحدة</h3>${A.bars(um)}</div>
    <div class="card"><h3>توزيع مستويات الأداء</h3>${A.bars([['تأسيس (<60%)', pct(dist.found, ps.length), '#4890E0', dist.found], ['إتقان (60–84%)', pct(dist.master, ps.length), '#6D5DFC', dist.master], ['تميّز (≥85%)', pct(dist.excel, ps.length), '#4A43C9', dist.excel], ['بيانات غير كافية', pct(dist.none, ps.length), '#B7BBD0', dist.none]])}</div>
    <div class="card"><h3>أكثر المفاهيم صعوبة</h3><p class="xs mut">دروس بنسبة إجابات صحيحة أقل (3 إجابات على الأقل).</p>${A.bars(lessonRate.slice(0, 5).map(x => [x[0], x[1], '#d2475a', x[1] + '%']), {empty: 'لا توجد إجابات كافية.'})}</div>
    <div class="card"><h3>تطور النتائج عبر الزمن</h3><p class="xs mut">متوسط درجات الاختبارات أسبوعياً.</p><div id="wk" style="min-height:200px"></div></div>
    <div class="card"><h3>طالبات تحسّن أداؤهن</h3><p class="xs mut">ارتفاع 10 نقاط أو أكثر بين أول اختباراتها وآخرها.</p>${imp.length ? imp.slice(0, 8).map(([p, d]) => `<div class="row sm" style="margin:6px 0"><button class="btn sm ghost" data-f="${esc(p.code)}">${label(p)}</button><span class="sp"></span><span class="pill em" dir="ltr">+${d}</span></div>`).join('') : '<div class="empty sm">لا يوجد بعد.</div>'}</div>
    <div class="card"><h3>طالبات يحتجن إلى تدخل تعليمي</h3>${help.length ? help.slice(0, 10).map(([p, w]) => `<div class="row sm" style="margin:6px 0"><button class="btn sm ghost" data-f="${esc(p.code)}">${label(p)}</button><span class="sp"></span>${w.map(x => `<span class="pill red">${esc(x)}</span>`).join(' ')}</div>`).join('') : '<div class="empty sm">لا توجد حالات.</div>'}</div></div>`;
  A.lineChart($('#wk', el), [{v: wk.map(w => w.v), c: '#6D5DFC'}], {max: 100, unit: '%', labels: wk.map(w => w.lab)});
  $$('[data-f]', el).forEach(b => b.onclick = () => { focus = b.dataset.f; tab = 'one'; R.teacher(); });
};

/* الصفوف والمجموعات */
V.classes = el => {
  const r = S.roster;
  el.innerHTML = `<div class="grid g2"><form class="card" id="fc"><h3>إضافة صف (شعبة)</h3><label class="f">اسم الصف<input type="text" id="cn" required maxlength="40" placeholder="مثال: 11-أ"></label><label class="f" style="margin-top:8px">المرحلة<select id="cgr"><option value="11">الحادي عشر</option><option value="12">الثاني عشر</option></select></label><button class="btn p" style="margin-top:10px">إضافة</button></form>
   <form class="card" id="fg"><h3>إضافة مجموعة</h3><label class="f">اسم المجموعة<input type="text" id="gn" required maxlength="40" placeholder="مثال: فريق الإنزيمات"></label><label class="f" style="margin-top:8px">الصف<select id="gc">${r.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><button class="btn p" style="margin-top:10px" ${r.classes.length ? '' : 'disabled'}>إضافة</button></form></div>
   <h3 style="margin-top:20px">الصفوف</h3>${r.classes.length ? `<div class="scroll"><table class="stack"><thead><tr><th>الصف</th><th>المرحلة</th><th>المجموعات</th><th class="n">الطالبات</th><th></th></tr></thead><tbody>${r.classes.map(c => `<tr><td>${esc(c.name)}</td><td>${c.grade}</td><td>${r.groups.filter(x => x.classId === c.id).map(x => `<span class="pill">${esc(x.name)} <button class="btn sm ghost" data-dg="${esc(x.id)}" aria-label="حذف المجموعة" style="min-height:24px;padding:0 6px">×</button></span>`).join(' ') || '—'}</td><td class="n">${r.students.filter(s => s.classId === c.id).length}</td><td><button class="btn sm danger" data-dc="${esc(c.id)}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty sm">لا صفوف بعد.</div>'}`;
  $('#fc', el).onsubmit = async e => { e.preventDefault(); r.classes.push({id: A.uid(), name: $('#cn', el).value.trim(), grade: +$('#cgr', el).value}); await A.saveRoster(); V.classes(el); };
  $('#fg', el).onsubmit = async e => { e.preventDefault(); r.groups.push({id: A.uid(), name: $('#gn', el).value.trim(), classId: $('#gc', el).value}); await A.saveRoster(); V.classes(el); };
  $$('[data-dc]', el).forEach(b => b.onclick = () => confirmDo('حذف الصف ومجموعاته؟ لن تُحذف بيانات الطالبات.', async () => { r.classes = r.classes.filter(c => c.id !== b.dataset.dc); r.groups = r.groups.filter(x => x.classId !== b.dataset.dc); await A.saveRoster(); V.classes(el); }));
  $$('[data-dg]', el).forEach(b => b.onclick = async () => { r.groups = r.groups.filter(x => x.id !== b.dataset.dg); await A.saveRoster(); V.classes(el); });
};
function confirmDo(msg, fn) { A.modal(`<h3>تأكيد</h3><p>${esc(msg)}</p><div class="row"><button class="btn p" id="y">نعم</button><button class="btn ghost" id="n">إلغاء</button></div>`, b => { $('#n', b).onclick = A.closeModal; $('#y', b).onclick = () => { A.closeModal(); fn(); }; }); }

/* الطالبات */
V.students = el => {
  const r = S.roster, linked = new Set(S.allP.map(p => p.code));
  const orphan = S.allP.filter(p => p.code && !r.students.some(s => s.code === p.code));
  el.innerHTML = `<form class="card" id="fs"><h3>إضافة طالبة</h3><p class="xs mut">الرمز هو ما تُدخله الطالبة عند أول دخول؛ والاسم يبقى في لوحتك فقط ولا تراه الطالبات الأخريات.</p><div class="grid g3"><label class="f">رمز الطالبة<input type="text" id="sc" required maxlength="20" placeholder="11A-07"></label><label class="f">الاسم (اختياري)<input type="text" id="sn" maxlength="60"></label><label class="f">الصف<select id="scl">${r.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('') || '<option value="">— أضيفي صفاً أولاً —</option>'}</select></label><label class="f">المجموعة<select id="sg"><option value="">بلا مجموعة</option>${r.groups.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label></div><div class="row" style="margin-top:10px"><button class="btn p">إضافة</button><button type="button" class="btn" id="bulk">إضافة مجموعة رموز دفعة واحدة</button></div></form>
   ${orphan.length ? `<div class="callout" style="margin-top:12px"><b>رموز دخلت بها طالبات وليست في قائمتك:</b> ${orphan.map(p => `<button class="btn sm" data-adopt="${esc(p.code)}" data-gr="${p.grade || 11}">${esc(p.code)} +</button>`).join(' ')}</div>` : ''}
   <h3 style="margin-top:18px">قائمة الطالبات (${r.students.length})</h3>${r.students.length ? `<div class="scroll"><table class="stack"><thead><tr><th>الرمز</th><th>الاسم</th><th>الصف</th><th>المجموعة</th><th>الحالة</th><th></th></tr></thead><tbody>${r.students.map((s, i) => `<tr><td>${esc(s.code)}</td><td>${esc(s.name || '—')}</td><td>${esc((r.classes.find(c => c.id === s.classId) || {}).name || '—')}</td><td><select data-sg="${i}" aria-label="المجموعة"><option value="">—</option>${r.groups.filter(g => g.classId === s.classId).map(g => `<option value="${esc(g.id)}" ${s.groupId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></td><td>${linked.has(s.code) ? '<span class="pill em">دخلت المنصة</span>' : '<span class="pill">لم تدخل بعد</span>'}</td><td><button class="btn sm ghost" data-f="${esc(s.code)}">متابعة</button><button class="btn sm danger" data-ds="${i}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty sm">لا طالبات بعد.</div>'}
   <div class="callout em sm" style="margin-top:14px"><b>إدارة الحسابات:</b> تدخل كل طالبة بحساب Claude الخاص بها، ويُربط تقدمها برمزها. لمنح الصلاحية شاركي المنصة مع الطالبات بصلاحية «مساهمة»؛ ولإيقاف وصول طالبة أزيليها من قائمة المشاركة. لا يرى أي طالبة تقدم غيرها.</div>`;
  const add = async (code, name, classId, groupId) => { code = code.trim().toUpperCase().replace(/[^A-Z0-9\-_.]/g, ''); if (!code) return false; if (r.students.some(s => s.code === code)) { A.toast('الرمز ' + code + ' موجود.'); return false; } const c = r.classes.find(x => x.id === classId); r.students.push({code, name: (name || '').trim(), classId: classId || '', groupId: groupId || '', grade: c ? c.grade : tg}); return true; };
  $('#fs', el).onsubmit = async e => { e.preventDefault(); if (await add($('#sc', el).value, $('#sn', el).value, $('#scl', el).value, $('#sg', el).value)) { await A.saveRoster(); V.students(el); } };
  $('#bulk', el).onclick = () => A.modal(`<h3>إضافة رموز دفعة واحدة</h3><p class="sm">اكتبي رمزاً في كل سطر، ويمكن إضافة الاسم بعد فاصلة: <code>11A-01, اسم الطالبة</code></p><textarea id="bt" rows="8"></textarea><label class="f" style="margin-top:8px">الصف<select id="bc">${r.classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><button class="btn p" id="bg" style="margin-top:10px">إضافة</button>`, b => { $('#bg', b).onclick = async () => { let n = 0; for (const line of $('#bt', b).value.split('\n')) { const [c, nm] = line.split(/[,،]/); if (c && await add(c, nm, $('#bc', b).value, '')) n++; } await A.saveRoster(); A.closeModal(); A.toast('أُضيفت ' + n + ' طالبة.'); V.students(el); }; });
  $$('[data-adopt]', el).forEach(b => b.onclick = async () => { const c = r.classes.find(x => +x.grade === +b.dataset.gr); r.students.push({code: b.dataset.adopt, name: '', classId: c ? c.id : '', groupId: '', grade: +b.dataset.gr}); await A.saveRoster(); V.students(el); });
  $$('[data-sg]', el).forEach(s => s.onchange = async () => { r.students[+s.dataset.sg].groupId = s.value; await A.saveRoster(); });
  $$('[data-ds]', el).forEach(b => b.onclick = () => confirmDo('حذف الطالبة من قائمتك؟ يبقى تقدمها محفوظاً في المنصة.', async () => { r.students.splice(+b.dataset.ds, 1); await A.saveRoster(); V.students(el); }));
  $$('[data-f]', el).forEach(b => b.onclick = () => { focus = b.dataset.f; tab = 'one'; R.teacher(); });
};

/* الدروس والوحدات */
V.content = el => {
  const cu = S.custom; cu.edits = cu.edits || {}; cu.videos = cu.videos || {};
  const us = A.unitsOf(tg);
  el.innerHTML = `<div class="callout sm" style="margin-bottom:14px">المحتوى المبدئي مأخوذ من ملفات مراجعة الفصل الأول. يمكنك تعديل أي درس، وإضافة وحدات ودروس للفصول القادمة، وإضافة روابط فيديو — دون تعديل الكود.</div>
   <div class="row" style="margin-bottom:14px"><button class="btn p" id="nu">وحدة جديدة</button><button class="btn" id="nl">درس جديد</button></div>
   ${us.map(u => `<div class="card" style="margin-bottom:12px"><div class="row"><span class="pill em">القسم ${u.n}</span><h3 style="margin:0">${esc(u.t)}</h3>${(cu.units || []).some(x => x.id === u.id) ? `<span class="sp"></span><button class="btn sm danger" data-du="${esc(u.id)}">حذف الوحدة</button>` : ''}</div><div class="scroll" style="margin-top:8px"><table><tbody>${A.lessonsOf(u.id).map(l => `<tr><td><b>${esc(l.t)}</b><div class="xs mut">${(l.points || []).length} نقاط · ${(l.terms || []).length} مصطلحات · ${(cu.videos[l.id] || []).length} فيديو</div></td><td style="white-space:nowrap"><button class="btn sm" data-el="${esc(l.id)}">تعديل</button><button class="btn sm" data-v="${esc(l.id)}">الفيديوهات</button></td></tr>`).join('')}</tbody></table></div></div>`).join('')}`;
  $('#nu', el).onclick = () => A.modal(`<h3>وحدة جديدة – ${esc(D.GRADES[tg].name)}</h3><form id="f" class="grid" style="gap:10px"><label class="f">عنوان الوحدة<input type="text" id="t" required maxlength="80"></label><label class="f">الفكرة الرئيسة<textarea id="i" maxlength="300"></textarea></label><button class="btn p">حفظ</button></form>`, b => { $('#f', b).onsubmit = async e => { e.preventDefault(); cu.units = cu.units || []; cu.units.push({id: 'cu' + A.uid(), g: tg, n: A.unitsOf(tg).length + 1, t: $('#t', b).value.trim(), idea: $('#i', b).value.trim()}); await A.saveCustom(); A.closeModal(); V.content(el); }; });
  $('#nl', el).onclick = () => lessonForm(null, el);
  $$('[data-el]', el).forEach(b => b.onclick = () => lessonForm(b.dataset.el, el));
  $$('[data-du]', el).forEach(b => b.onclick = () => confirmDo('حذف الوحدة ودروسها المضافة؟', async () => { cu.units = cu.units.filter(u => u.id !== b.dataset.du); cu.lessons = (cu.lessons || []).filter(l => l.u !== b.dataset.du); await A.saveCustom(); V.content(el); }));
  $$('[data-v]', el).forEach(b => b.onclick = () => { const id = b.dataset.v; const draw = bx => { const vs = cu.videos[id] || []; bx.innerHTML = `<h3>فيديوهات: ${esc(A.lessonById(id).t)}</h3>${vs.map((v, i) => `<div class="row" style="margin:6px 0"><span>${esc(v.t)}</span><span class="xs mut" style="direction:ltr">${esc(v.url)}</span><span class="sp"></span><button class="btn sm danger" data-dv="${i}">حذف</button></div>`).join('') || '<p class="mut sm">لا فيديوهات.</p>'}<form id="vf" class="grid g2" style="margin-top:10px"><label class="f">العنوان<input type="text" id="vt" required maxlength="80"></label><label class="f">الرابط (https)<input type="url" id="vu" required pattern="https://.*" placeholder="https://"></label><button class="btn p">إضافة</button></form>`; $('#vf', bx).onsubmit = async e => { e.preventDefault(); cu.videos[id] = (cu.videos[id] || []).concat({t: $('#vt', bx).value.trim(), url: $('#vu', bx).value.trim()}); await A.saveCustom(); draw(bx); }; $$('[data-dv]', bx).forEach(d => d.onclick = async () => { cu.videos[id].splice(+d.dataset.dv, 1); await A.saveCustom(); draw(bx); }); }; A.modal('', draw); });
};
function lessonForm(id, el) {
  const cu = S.custom, l = id ? A.lessonById(id) : {u: A.unitsOf(tg)[0].id, t: '', points: [], terms: [], mistakes: [], simple: ''};
  const isCustom = id && (cu.lessons || []).some(x => x.id === id);
  A.modal(`<h3>${id ? 'تعديل درس' : 'درس جديد'}</h3><form id="f" class="grid" style="gap:10px"><label class="f">الوحدة<select id="u" ${id && !isCustom ? 'disabled' : ''}>${A.unitsOf(tg).map(u => `<option value="${esc(u.id)}" ${u.id === l.u ? 'selected' : ''}>${esc(u.t)}</option>`).join('')}</select></label><label class="f">عنوان الدرس<input type="text" id="t" required maxlength="80" value="${esc(l.t)}"></label><label class="f">الملخص البصري (نقطة في كل سطر)<textarea id="p" rows="6">${esc((l.points || []).join('\n'))}</textarea></label><label class="f">الشرح المبسط (لمسار التأسيس)<textarea id="s">${esc(l.simple || '')}</textarea></label><label class="f">المصطلحات (سطر لكل مصطلح: المصطلح: التعريف)<textarea id="tm" rows="4">${esc((l.terms || []).map(t => t[0] + ': ' + t[1]).join('\n'))}</textarea></label><label class="f">الأخطاء الشائعة (سطر لكل خطأ)<textarea id="m">${esc((l.mistakes || []).join('\n'))}</textarea></label><div class="row"><button class="btn p">حفظ</button>${id && !isCustom && cu.edits[id] ? '<button type="button" class="btn" id="rv">استعادة النص الأصلي</button>' : ''}${isCustom ? '<button type="button" class="btn danger" id="del">حذف الدرس</button>' : ''}</div></form>`, b => {
    $('#f', b).onsubmit = async e => { e.preventDefault(); const lines = s => $(s, b).value.split('\n').map(x => x.trim()).filter(Boolean); const body = {t: $('#t', b).value.trim(), points: lines('#p'), simple: $('#s', b).value.trim(), terms: lines('#tm').map(x => { const k = x.indexOf(':'); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : [x, '']; }), mistakes: lines('#m')};
      if (!id) { cu.lessons = cu.lessons || []; cu.lessons.push(Object.assign({id: 'cl' + A.uid(), u: $('#u', b).value}, body)); }
      else if (isCustom) Object.assign(cu.lessons.find(x => x.id === id), body, {u: $('#u', b).value});
      else cu.edits[id] = body;
      await A.saveCustom(); A.closeModal(); V.content(el); };
    const rv = $('#rv', b); if (rv) rv.onclick = async () => { delete cu.edits[id]; await A.saveCustom(); A.closeModal(); V.content(el); };
    const del = $('#del', b); if (del) del.onclick = async () => { cu.lessons = cu.lessons.filter(x => x.id !== id); await A.saveCustom(); A.closeModal(); V.content(el); };
  });
}

/* بنك الأسئلة */
let qf = {l: '', src: ''};
V.qbank = el => {
  const cu = S.custom; cu.hidden = cu.hidden || {};
  const all = [...D.Q, ...(cu.questions || [])].filter(q => +A.qGrade(q) === tg && (!qf.l || q.l === qf.l) && (!qf.src || (qf.src === 'h' ? cu.hidden[q.id] : q.src === qf.src)));
  el.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn p" id="nq">سؤال جديد</button><select id="ql" aria-label="الدرس" style="width:auto"><option value="">كل الدروس</option>${A.unitsOf(tg).flatMap(u => A.lessonsOf(u.id)).map(l => `<option value="${esc(l.id)}" ${qf.l === l.id ? 'selected' : ''}>${esc(l.t)}</option>`).join('')}</select><select id="qs" aria-label="المصدر" style="width:auto"><option value="">كل المصادر</option><option value="pdf" ${qf.src === 'pdf' ? 'selected' : ''}>من ملف المراجعة</option><option value="bio" ${qf.src === 'bio' ? 'selected' : ''}>مُعدّ للمنصة (يحتاج مراجعتك)</option><option value="t" ${qf.src === 't' ? 'selected' : ''}>أضفتِه</option><option value="h" ${qf.src === 'h' ? 'selected' : ''}>مخفي</option></select><span class="sm mut">${all.length} سؤالاً</span></div>
   <div class="scroll"><table class="stack"><thead><tr><th>السؤال</th><th>الدرس</th><th>النوع</th><th>المستوى</th><th>المهارة</th><th></th></tr></thead><tbody>${all.map(q => `<tr style="${cu.hidden[q.id] ? 'opacity:.5' : ''}"><td>${esc(q.q.slice(0, 90))}${q.q.length > 90 ? '…' : ''} ${q.src === 'pdf' ? '<span class="pill em">ملف</span>' : q.src === 't' ? '<span class="pill navy">معلمة</span>' : '<span class="pill gold">منصة</span>'}</td><td>${esc((A.lessonById(q.l) || {}).t || '')}</td><td>${esc(A.TYPE_NAME[q.type])}${q.fig ? ' + رسم' : ''}</td><td>${q.lv}</td><td>${esc(D.SKILLS[q.sk])}</td><td style="white-space:nowrap"><button class="btn sm" data-pv="${esc(q.id)}">عرض</button>${q.src === 't' ? `<button class="btn sm" data-ed="${esc(q.id)}">تعديل</button>` : ''}<button class="btn sm ${cu.hidden[q.id] ? '' : 'danger'}" data-hd="${esc(q.id)}">${cu.hidden[q.id] ? 'إظهار' : 'إخفاء'}</button></td></tr>`).join('')}</tbody></table></div>`;
  $('#ql', el).onchange = e => { qf.l = e.target.value; V.qbank(el); };
  $('#qs', el).onchange = e => { qf.src = e.target.value; V.qbank(el); };
  $('#nq', el).onclick = () => qForm(null, el);
  $$('[data-ed]', el).forEach(b => b.onclick = () => qForm(b.dataset.ed, el));
  $$('[data-pv]', el).forEach(b => b.onclick = () => { const q = [...D.Q, ...(cu.questions || [])].find(x => x.id === b.dataset.pv); A.modal('<div id="pq"></div>', bx => A.mountQ($('#pq', bx), q, {locked: true, showFb: true, ans: q.type === 'mcq' ? q.a : q.type === 'tf' ? {v: q.a, c: q.ca} : q.type === 'match' ? q.pairs.map((_, i) => i) : q.items.map((_, i) => i)})); });
  $$('[data-hd]', el).forEach(b => b.onclick = async () => { const id = b.dataset.hd; if (cu.hidden[id]) delete cu.hidden[id]; else cu.hidden[id] = 1; await A.saveCustom(); V.qbank(el); });
};
function qForm(id, el) {
  const cu = S.custom, q = id ? cu.questions.find(x => x.id === id) : {type: 'mcq', lv: 1, sk: 'recall', err: 'concept', l: A.lessonsOf(A.unitsOf(tg)[0].id)[0].id, q: '', o: ['', '', '', ''], a: 0, x: ''};
  const ls = A.unitsOf(tg).flatMap(u => A.lessonsOf(u.id));
  A.modal(`<h3>${id ? 'تعديل سؤال' : 'سؤال جديد'}</h3><form id="f" class="grid" style="gap:10px"><div class="grid g2"><label class="f">النوع<select id="ty">${Object.entries(A.TYPE_NAME).map(([k, v]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="f">الدرس<select id="l">${ls.map(l => `<option value="${esc(l.id)}" ${q.l === l.id ? 'selected' : ''}>${esc(l.t)}</option>`).join('')}</select></label><label class="f">المستوى<select id="lv">${[1, 2, 3, 4].map(v => `<option value="${v}" ${q.lv === v ? 'selected' : ''}>${v}. ${D.LEVELS[v]}</option>`).join('')}</select></label><label class="f">المهارة<select id="sk">${Object.entries(D.SKILLS).map(([k, v]) => `<option value="${k}" ${q.sk === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="f">نوع الخطأ عند الإجابة الخاطئة<select id="er">${Object.entries(D.ERRORS).map(([k, v]) => `<option value="${k}" ${q.err === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select></label><label class="f">رسم بياني مرافق<select id="fg"><option value="">بلا رسم</option>${Object.keys(A.FIG).map(k => `<option ${q.fig === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>
   <label class="f">نص السؤال / العبارة<textarea id="qq" required>${esc(q.q)}</textarea></label><div id="tyb"></div><label class="f">التفسير العلمي<textarea id="x" required>${esc(q.x || '')}</textarea></label><div class="row"><button class="btn p">حفظ</button>${id ? '<button type="button" class="btn danger" id="del">حذف</button>' : ''}</div></form>`, b => {
    const tyb = $('#tyb', b);
    const drawT = t => {
      if (t === 'mcq') tyb.innerHTML = `<b class="sm">الخيارات (اختاري الصحيح)</b>${[0, 1, 2, 3].map(i => `<div class="row" style="margin:4px 0"><input type="radio" name="ca" value="${i}" ${q.a === i ? 'checked' : ''} aria-label="الإجابة الصحيحة ${i + 1}"><input type="text" class="op" value="${esc((q.o || [])[i] || '')}" placeholder="الخيار ${'ABCD'[i]}" style="flex:1"><input type="text" class="wy" value="${esc((q.why || [])[i] || '')}" placeholder="لماذا هو خطأ؟ (اختياري)" style="flex:1"></div>`).join('')}`;
      if (t === 'tf') tyb.innerHTML = `<label class="row sm"><input type="checkbox" id="tv" ${q.a === true ? 'checked' : ''}> العبارة صحيحة</label><label class="f">إن كانت خاطئة: التصحيح الصحيح<input type="text" id="c0" value="${esc((q.corr || [])[q.ca || 0] || '')}"></label><label class="f">تصحيحان مضلّلان<input type="text" id="c1" value="${esc((q.corr || []).filter((_, i) => i !== (q.ca || 0))[0] || '')}"><input type="text" id="c2" value="${esc((q.corr || []).filter((_, i) => i !== (q.ca || 0))[1] || '')}" style="margin-top:6px"></label>`;
      if (t === 'match') tyb.innerHTML = `<label class="f">الأزواج (سطر لكل زوج: العنصر = مقابله)<textarea id="pp" rows="5">${esc((q.pairs || []).map(p => p[0] + ' = ' + p[1]).join('\n'))}</textarea></label>`;
      if (t === 'order') tyb.innerHTML = `<label class="f">المراحل بالترتيب الصحيح (سطر لكل مرحلة)<textarea id="it" rows="5">${esc((q.items || []).join('\n'))}</textarea></label>`;
    };
    drawT(q.type); $('#ty', b).onchange = e => drawT(e.target.value);
    $('#f', b).onsubmit = async e => {
      e.preventDefault(); const t = $('#ty', b).value;
      const nq = {id: id || 'tq' + A.uid(), src: 't', type: t, l: $('#l', b).value, lv: +$('#lv', b).value, sk: $('#sk', b).value, err: $('#er', b).value, q: $('#qq', b).value.trim(), x: $('#x', b).value.trim()};
      if ($('#fg', b).value) nq.fig = $('#fg', b).value;
      if (t === 'mcq') { nq.o = $$('.op', b).map(i => i.value.trim()); nq.why = $$('.wy', b).map(i => i.value.trim()); const r = $('input[name=ca]:checked', b); nq.a = r ? +r.value : 0; if (nq.o.some(x => !x)) return A.toast('أكملي الخيارات الأربعة.'); }
      if (t === 'tf') { nq.a = $('#tv', b).checked; if (!nq.a) { nq.corr = [$('#c0', b).value, $('#c1', b).value, $('#c2', b).value].map(x => x.trim()).filter(Boolean); nq.ca = 0; if (!nq.corr.length) return A.toast('اكتبي التصحيح الصحيح.'); } }
      if (t === 'match') { nq.pairs = $('#pp', b).value.split('\n').map(x => x.split('=').map(y => y.trim())).filter(p => p.length === 2 && p[0] && p[1]); if (nq.pairs.length < 2) return A.toast('أضيفي زوجين على الأقل.'); }
      if (t === 'order') { nq.items = $('#it', b).value.split('\n').map(x => x.trim()).filter(Boolean); if (nq.items.length < 3) return A.toast('أضيفي 3 مراحل على الأقل.'); }
      cu.questions = (cu.questions || []).filter(x => x.id !== nq.id).concat(nq);
      await A.saveCustom(); A.closeModal(); V.qbank(el);
    };
    const del = $('#del', b); if (del) del.onclick = async () => { cu.questions = cu.questions.filter(x => x.id !== id); await A.saveCustom(); A.closeModal(); V.qbank(el); };
  });
}

/* إنشاء الاختبارات */
V.exams = el => {
  const cu = S.custom; cu.exams = cu.exams || [];
  const xs = cu.exams.filter(x => +x.g === tg);
  el.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn p" id="ne">اختبار جديد</button></div>
   ${xs.length ? `<div class="scroll"><table class="stack"><thead><tr><th>الاختبار</th><th>النوع</th><th class="n">الأسئلة</th><th class="n">الزمن</th><th>الحالة</th><th></th></tr></thead><tbody>${xs.map(x => `<tr><td>${esc(x.title)}</td><td>${x.phase === 'pre' ? '<span class="pill gold">تشخيصي قبلي</span>' : x.phase === 'post' ? '<span class="pill gold">بعدي مكافئ</span>' : 'عادي'}</td><td class="n">${x.qids.length}</td><td class="n">${x.mins} د</td><td>${x.open !== false ? '<span class="pill em">متاح</span>' : '<span class="pill">مغلق</span>'}</td><td style="white-space:nowrap"><button class="btn sm" data-ed="${esc(x.id)}">تعديل</button><button class="btn sm" data-tg="${esc(x.id)}">${x.open !== false ? 'إغلاق' : 'فتح'}</button><button class="btn sm danger" data-dl="${esc(x.id)}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty sm">لم تنشئي اختبارات بعد. الاختبارات القصيرة واختبارات الوحدات والشاملة والتجريبية متاحة للطالبات تلقائياً.</div>'}`;
  $('#ne', el).onclick = () => examForm(null, el);
  $$('[data-ed]', el).forEach(b => b.onclick = () => examForm(b.dataset.ed, el));
  $$('[data-tg]', el).forEach(b => b.onclick = async () => { const x = cu.exams.find(e => e.id === b.dataset.tg); x.open = x.open === false; await A.saveCustom(); V.exams(el); });
  $$('[data-dl]', el).forEach(b => b.onclick = () => confirmDo('حذف الاختبار؟ تبقى نتائج من أنجزنه.', async () => { cu.exams = cu.exams.filter(e => e.id !== b.dataset.dl); await A.saveCustom(); V.exams(el); }));
};
function examForm(id, el, preset) {
  const cu = S.custom, x = id ? cu.exams.find(e => e.id === id) : Object.assign({title: '', mins: 30, phase: '', qids: []}, preset || {});
  const pool = A.qsOfGrade(tg).filter(q => !q.sim);
  const sel = new Set(x.qids);
  A.modal(`<h3>${id ? 'تعديل اختبار' : 'اختبار جديد'} – ${esc(D.GRADES[tg].name)}</h3><form id="f" class="grid" style="gap:10px"><div class="grid g3"><label class="f">العنوان<input type="text" id="t" required maxlength="80" value="${esc(x.title)}"></label><label class="f">الزمن بالدقائق<input type="number" id="m" min="5" max="180" value="${x.mins}"></label><label class="f">الاستخدام<select id="ph"><option value="">اختبار عادي</option><option value="pre" ${x.phase === 'pre' ? 'selected' : ''}>تشخيصي قبلي (قياس الأثر)</option><option value="post" ${x.phase === 'post' ? 'selected' : ''}>بعدي مكافئ (قياس الأثر)</option></select></label></div>
   <div class="card flat"><b class="sm">اختيار تلقائي متوازن</b><div class="row" style="margin-top:6px"><label class="f" style="flex:1">عدد الأسئلة<input type="number" id="an" min="4" max="40" value="16"></label><button type="button" class="btn" id="auto">اختاري تلقائياً</button>${x.phase === 'post' || preset ? '' : ''}<button type="button" class="btn" id="mirror" title="ينشئ اختياراً بالمهارات والمستويات نفسها لاختبار قبلي">مطابقة اختبار قبلي</button></div><p class="xs mut" style="margin:6px 0 0">يوزّع الأسئلة على الوحدات والمستويات الأربعة. «مطابقة اختبار قبلي» تختار أسئلة مختلفة بالمهارة والمستوى نفسيهما لكل سؤال.</p></div>
   <div class="sm"><b id="cnt">${sel.size}</b> سؤالاً مختاراً</div><div style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:8px">${A.unitsOf(tg).map(u => `<b class="sm">${esc(u.t)}</b>${pool.filter(q => A.qUnit(q) === u.id).map(q => `<label class="row sm" style="margin:4px 0;align-items:flex-start"><input type="checkbox" value="${esc(q.id)}" ${sel.has(q.id) ? 'checked' : ''}><span>${esc(q.q.slice(0, 100))} <span class="pill">م${q.lv}</span> <span class="pill">${esc(D.SKILLS[q.sk])}</span></span></label>`).join('')}`).join('')}</div>
   <button class="btn p">حفظ الاختبار</button></form>`, b => {
    const cnt = () => { $('#cnt', b).textContent = $$('input[type=checkbox]:checked', b).length; };
    b.onchange = e => { if (e.target.type === 'checkbox') cnt(); };
    const setSel = ids => { $$('input[type=checkbox]', b).forEach(c => c.checked = ids.includes(c.value)); cnt(); };
    $('#auto', b).onclick = () => { const n = +$('#an', b).value || 16; const by = [1, 2, 3, 4].map(v => A.seeded(pool.filter(q => q.lv === v), Math.random()).map(z => z[0].id)); const share = [.3, .3, .25, .15]; let ids = []; by.forEach((a, i) => ids.push(...a.slice(0, Math.round(n * share[i])))); setSel(ids.slice(0, n)); };
    $('#mirror', b).onclick = () => { const pre = (cu.exams || []).find(e => +e.g === tg && e.phase === 'pre'); if (!pre) return A.toast('أنشئي اختباراً قبلياً أولاً.'); const used = new Set(pre.qids); const ids = []; pre.qids.forEach(qid => { const q = A.qById(qid); if (!q) return; const alt = pool.find(c => !used.has(c.id) && !ids.includes(c.id) && c.sk === q.sk && c.lv === q.lv && A.qUnit(c) === A.qUnit(q)) || pool.find(c => !used.has(c.id) && !ids.includes(c.id) && c.sk === q.sk && c.lv === q.lv); if (alt) ids.push(alt.id); }); setSel(ids); $('#ph', b).value = 'post'; if (!$('#t', b).value) $('#t', b).value = 'الاختبار البعدي المكافئ'; A.toast(`طُوبق ${ids.length} من ${pre.qids.length} سؤالاً بالمهارة والمستوى نفسيهما.`); };
    $('#f', b).onsubmit = async e => { e.preventDefault(); const qids = $$('input[type=checkbox]:checked', b).map(c => c.value); if (!qids.length) return A.toast('اختاري سؤالاً واحداً على الأقل.'); const body = {id: id || 'ex' + A.uid(), g: tg, title: $('#t', b).value.trim(), mins: +$('#m', b).value || 30, phase: $('#ph', b).value || null, qids, open: x.open !== false, ts: x.ts || Date.now()}; cu.exams = (cu.exams || []).filter(z => z.id !== body.id).concat(body); await A.saveCustom(); A.closeModal(); if (el) V.exams(el); else R.impact(); };
  });
}

/* مسارات التعلم */
V.paths = el => {
  const ps = studs(tg);
  el.innerHTML = `${demoTag()}<p class="mut sm">المسار المقترح يُحسب من نتائج الطالبة الفعلية (إجاباتها وآخر 3 اختبارات): أقل من 60% تأسيس، 60–84% إتقان، 85% فأكثر تميّز. اعتمدي المقترح أو اختاري غيره؛ تراه الطالبة في صفحة «مساري».</p>
   ${ps.length ? `<div class="scroll"><table class="stack"><thead><tr><th>الطالبة</th><th class="n">الأداء</th><th>المقترح</th><th>المسار المعتمد</th><th>ملاحظة للطالبة</th><th></th></tr></thead><tbody>${ps.map((p, i) => { const s = A.suggestPath(p, tg), r = (S.roster.students || []).find(x => x.code === p.code) || {}; return `<tr><td>${label(p)}</td><td class="n">${s.p != null ? s.p + '%' : '—'}</td><td>${s.path ? esc(A.PATHS[s.path].t) : 'بيانات غير كافية'}</td><td><select data-i="${i}" aria-label="المسار"><option value="">—</option>${Object.entries(A.PATHS).map(([k, v]) => `<option value="${k}" ${r.path === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select></td><td><input type="text" data-n="${i}" value="${esc(r.pathNote || '')}" maxlength="140" placeholder="اختياري"></td><td><button class="btn sm p" data-s="${i}" ${p._demo ? 'disabled title="بيانات توضيحية"' : ''}>حفظ</button>${s.path ? `<button class="btn sm" data-ac="${i}" ${p._demo ? 'disabled' : ''}>اعتماد المقترح</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty sm">لا طالبات بعد.</div>'}`;
  const save = async (i, path) => { const p = ps[i]; const note = $(`[data-n="${i}"]`, el).value.trim(); let r = S.roster.students.find(x => x.code === p.code); if (!r) { r = {code: p.code, name: '', classId: '', groupId: '', grade: tg}; S.roster.students.push(r); } r.path = path; r.pathNote = note; r.pathTs = Date.now(); await A.saveRoster(); const ok = await A.setAssign(p._id, {path, note, ts: Date.now()}); A.toast(ok ? 'حُفظ المسار وأصبح ظاهراً للطالبة.' : 'حُفظ في سجلك، وتعذّر إرساله للطالبة.'); V.paths(el); };
  $$('[data-s]', el).forEach(b => b.onclick = () => { const v = $(`[data-i="${b.dataset.s}"]`, el).value; if (!v) return A.toast('اختاري مساراً.'); save(+b.dataset.s, v); });
  $$('[data-ac]', el).forEach(b => b.onclick = () => save(+b.dataset.ac, A.suggestPath(ps[+b.dataset.ac], tg).path));
};

/* متابعة طالبة */
V.one = el => {
  const ps = studs(tg);
  if (!ps.length) { el.innerHTML = '<div class="empty sm">لا طالبات بعد.</div>'; return; }
  const p = ps.find(x => x.code === focus) || ps[0]; focus = p.code;
  const m = A.mastery(p, tg), s = A.suggestPath(p, tg), w = needsHelp(p, tg);
  const errBy = Object.keys(D.ERRORS).map(k => [D.ERRORS[k].t, (p.errs || []).filter(e => e.e === k && !e.fixed).length]);
  const mxE = Math.max(1, ...errBy.map(x => x[1]));
  el.innerHTML = `${demoTag()}<div class="row" style="margin:8px 0 14px"><label class="f" style="flex:1">الطالبة<select id="pk">${ps.map(x => `<option value="${esc(x.code)}" ${x.code === p.code ? 'selected' : ''}>${esc((nameOf(x.code) ? nameOf(x.code) + ' · ' : '') + (x.code || '—'))}</option>`).join('')}</select></label><button class="btn" id="pdf">تقرير الطالبة PDF</button></div>
   <div class="kpi"><div class="card"><div class="stat"><b>${overall(p, tg) ?? '—'}${overall(p, tg) != null ? '%' : ''}</b><span>الأداء العام</span></div></div><div class="card"><div class="stat"><b>${Object.keys(p.lessons || {}).length}</b><span>درساً مكتملاً</span></div></div><div class="card"><div class="stat"><b>${(p.att || []).length}</b><span>اختباراً</span></div></div><div class="card"><div class="stat"><b>${Object.keys(p.sims || {}).length}</b><span>تجربة</span></div></div><div class="card"><div class="stat"><b>${A.fmtDate(lastAct(p))}</b><span>آخر نشاط</span></div></div></div>
   ${w.length ? `<div class="callout" style="margin-top:12px"><b>تحتاج إلى دعم:</b> ${esc(w.join('، '))}</div>` : ''}
   <div class="grid g2" style="margin-top:14px"><div class="card"><h4>الإتقان حسب الوحدة</h4>${A.bars(A.unitsOf(tg).map(u => { const x = m.u[u.id]; return [u.t, x ? pct(x.c, x.n) : 0, null, x ? pct(x.c, x.n) + '%' : '—']; }))}</div><div class="card"><h4>المهارات</h4>${A.bars(Object.entries(m.sk).map(([k, v]) => [D.SKILLS[k], pct(v.c, v.n), '#3D7BD9', `${v.c}/${v.n}`]))}</div>
    <div class="card"><h4>الأخطاء المفتوحة حسب النوع</h4>${A.bars(errBy.map(x => [x[0], pct(x[1], mxE), '#d2475a', x[1]]))}</div><div class="card"><h4>المسار</h4><p>المقترح: <b>${s.path ? esc(A.PATHS[s.path].t) : 'بيانات غير كافية'}</b>${s.p != null ? ` (${s.p}%)` : ''}</p><p>المعتمد: <b>${esc(((S.roster.students || []).find(x => x.code === p.code) || {}).path ? A.PATHS[S.roster.students.find(x => x.code === p.code).path].t : '—')}</b></p><button class="btn sm" id="gp">تحديد المسار</button></div></div>
   <div class="card" style="margin-top:14px"><h4>نتائج الاختبارات</h4>${(p.att || []).length ? `<div id="pc" style="min-height:200px"></div><div class="scroll"><table class="stack"><thead><tr><th>الاختبار</th><th>التاريخ</th><th class="n">النتيجة</th></tr></thead><tbody>${p.att.slice().reverse().map(a => `<tr><td>${esc(a.title)} ${a.phase ? `<span class="pill gold">${a.phase === 'pre' ? 'قبلي' : 'بعدي'}</span>` : ''}</td><td>${A.fmtDate(a.ts)}</td><td class="n">${a.score}/${a.max} (${pct(a.score, a.max)}%)</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty sm">لا اختبارات.</div>'}</div>`;
  if ((p.att || []).length) A.lineChart($('#pc', el), [{v: p.att.map(a => pct(a.score, a.max)), c: '#6D5DFC'}], {max: 100, unit: '%', labels: p.att.map(a => A.fmtDate(a.ts))});
  $('#pk', el).onchange = e => { focus = e.target.value; V.one(el); };
  $('#gp', el).onclick = () => { tab = 'paths'; R.teacher(); };
  $('#pdf', el).onclick = () => A.exportReport('تقرير-' + p.code, 'تقرير طالبة', `<h1>تقرير أداء الطالبة ${esc(p.code)}</h1>${p._demo ? '<p class="demo">بيانات توضيحية – ليست نتائج حقيقية</p>' : ''}<p>${esc(D.GRADES[tg].name)} · الأداء العام: ${overall(p, tg) ?? '—'}%</p><h2>الإتقان حسب الوحدة</h2><table><tr><th>الوحدة</th><th>النسبة</th></tr>${A.unitsOf(tg).map(u => { const x = m.u[u.id]; return `<tr><td>${esc(u.t)}</td><td>${x ? pct(x.c, x.n) + '%' : '—'}</td></tr>`; }).join('')}</table><h2>المهارات</h2><table><tr><th>المهارة</th><th>النتيجة</th></tr>${Object.entries(m.sk).map(([k, v]) => `<tr><td>${esc(D.SKILLS[k])}</td><td>${v.c}/${v.n} (${pct(v.c, v.n)}%)</td></tr>`).join('')}</table><h2>الاختبارات</h2><table><tr><th>الاختبار</th><th>التاريخ</th><th>النتيجة</th></tr>${(p.att || []).map(a => `<tr><td>${esc(a.title)}</td><td>${esc(A.fmtDate(a.ts))}</td><td>${a.score}/${a.max}</td></tr>`).join('')}</table><h2>الأخطاء المفتوحة</h2><table><tr><th>النوع</th><th>العدد</th></tr>${errBy.map(x => `<tr><td>${esc(x[0])}</td><td>${x[1]}</td></tr>`).join('')}</table>`);
};

/* الأخطاء الأكثر تكراراً */
V.errors = el => {
  const ps = studs(tg);
  const all = ps.flatMap(p => (p.errs || []).map(e => Object.assign({code: p.code}, e))).filter(e => { const l = A.lessonById(e.l); return l && +((A.unitById(l.u) || {}).g) === tg; });
  const byT = Object.keys(D.ERRORS).map(k => [k, all.filter(e => e.e === k).length, all.filter(e => e.e === k && !e.fixed).length]).sort((a, b) => b[1] - a[1]);
  const byQ = {}; all.forEach(e => { byQ[e.q] = byQ[e.q] || {n: 0, s: new Set()}; byQ[e.q].n++; byQ[e.q].s.add(e.code); });
  const topQ = Object.entries(byQ).sort((a, b) => b[1].s.size - a[1].s.size).slice(0, 10);
  const mx = Math.max(1, ...byT.map(x => x[1]));
  el.innerHTML = `${demoTag()}<div class="grid g2" style="margin-top:8px"><div class="card"><h3>الأخطاء حسب النوع</h3>${A.bars(byT.map(([k, n, o]) => [D.ERRORS[k].t, pct(n, mx), '#d2475a', `${n} (${o} مفتوح)`]), {empty: 'لا أخطاء مسجلة.'})}</div><div class="card"><h3>المعالجة</h3><div class="stat"><b>${all.length ? pct(all.filter(e => e.fixed).length, all.length) : 0}%</b><span>من الأخطاء عولجت بأسئلة التحقق في العيادة</span></div><p class="sm mut" style="margin-top:10px">استخدمي هذا التحليل لتحديد الحاجة التعليمية للمبادرة وتوثيقها في «قياس أثر التعلم».</p></div></div>
   <h3 style="margin-top:18px">الأسئلة الأكثر خطأً</h3>${topQ.length ? `<div class="scroll"><table class="stack"><thead><tr><th>السؤال</th><th>الدرس</th><th>نوع الخطأ</th><th class="n">طالبات</th></tr></thead><tbody>${topQ.map(([id, v]) => { const q = A.qById(id); return q ? `<tr><td>${esc(q.q.slice(0, 110))}</td><td>${esc((A.lessonById(q.l) || {}).t || '')}</td><td>${esc(D.ERRORS[q.err].t)}</td><td class="n">${v.s.size}</td></tr>` : ''; }).join('')}</tbody></table></div>` : '<div class="empty sm">لا بيانات.</div>'}`;
};

/* إنجاز الأنشطة */
V.activity = el => {
  const ps = studs(tg), ls = A.unitsOf(tg).flatMap(u => A.lessonsOf(u.id)), sims = SIMS.LIST.filter(s => s.g === tg);
  el.innerHTML = `${demoTag()}${ps.length ? `<div class="scroll" style="margin-top:8px"><table class="stack"><thead><tr><th>الطالبة</th><th class="n">الدروس</th><th class="n">التجارب</th><th class="n">الأسئلة</th><th class="n">الاختبارات</th><th class="n">النقاط</th><th>آخر نشاط</th></tr></thead><tbody>${ps.map(p => `<tr><td>${label(p)}</td><td class="n">${ls.filter(l => (p.lessons || {})[l.id]).length}/${ls.length}</td><td class="n">${sims.filter(s => (p.sims || {})[s.id]).length}/${sims.length}</td><td class="n">${Object.keys(p.answers || {}).length}</td><td class="n">${(p.att || []).length}</td><td class="n">${p.pts || 0}</td><td>${A.fmtDate(lastAct(p))}</td></tr>`).join('')}</tbody></table></div>
   <h3 style="margin-top:18px">إنجاز كل تجربة</h3>${A.bars(sims.map(s => [s.t, pct(ps.filter(p => (p.sims || {})[s.id]).length, ps.length), '#3D7BD9', ps.filter(p => (p.sims || {})[s.id]).length + '/' + ps.length]))}` : '<div class="empty sm">لا طالبات بعد.</div>'}`;
};

/* التقارير */
function classSheets(g) {
  const ps = studs(g);
  const st = [['الرمز', 'الاسم', 'الأداء العام %', ...A.unitsOf(g).map(u => u.t + ' %'), 'الدروس', 'التجارب', 'الاختبارات', 'الأخطاء المفتوحة', 'المسار المقترح', 'المسار المعتمد', 'آخر نشاط']];
  ps.forEach(p => { const m = A.mastery(p, g), s = A.suggestPath(p, g), r = (S.roster.students || []).find(x => x.code === p.code) || {}; st.push([p.code, nameOf(p.code), overall(p, g) ?? '', ...A.unitsOf(g).map(u => m.u[u.id] ? pct(m.u[u.id].c, m.u[u.id].n) : ''), Object.keys(p.lessons || {}).length, Object.keys(p.sims || {}).length, (p.att || []).length, (p.errs || []).filter(e => !e.fixed).length, s.path ? A.PATHS[s.path].t : '', r.path ? A.PATHS[r.path].t : '', A.fmtDate(lastAct(p))]); });
  const at = [['الرمز', 'الاختبار', 'المرحلة', 'التاريخ', 'الدرجة', 'من', 'النسبة %', ...Object.values(D.SKILLS)]];
  ps.forEach(p => (p.att || []).filter(a => +a.g === g).forEach(a => at.push([p.code, a.title, a.phase === 'pre' ? 'قبلي' : a.phase === 'post' ? 'بعدي' : '', A.fmtDate(a.ts), a.score, a.max, pct(a.score, a.max), ...Object.keys(D.SKILLS).map(k => a.by.sk[k] ? pct(a.by.sk[k].c, a.by.sk[k].n) : '')])));
  const er = [['الرمز', 'الدرس', 'نوع الخطأ', 'التاريخ', 'عولج']];
  ps.forEach(p => (p.errs || []).forEach(e => { const l = A.lessonById(e.l); if (l && +((A.unitById(l.u) || {}).g) === g) er.push([p.code, l.t, D.ERRORS[e.e].t, A.fmtDate(e.ts), e.fixed ? 'نعم' : 'لا']); }));
  return [['الطالبات', st], ['الاختبارات', at], ['الأخطاء', er]];
}
V.reports = el => {
  el.innerHTML = `${demoTag()}<div class="grid g2" style="margin-top:8px"><div class="card"><h3>تقرير الصف – Excel</h3><p class="sm mut">ثلاث أوراق: الطالبات (الإتقان والمسار)، الاختبارات (حسب المهارات)، الأخطاء.</p><button class="btn p" id="xl">تصدير Excel</button> <button class="btn" id="csv">CSV</button></div>
   <div class="card"><h3>تقرير الصف – PDF</h3><p class="sm mut">ملخص التحليلات قابل للطباعة والمشاركة.</p><button class="btn p" id="pdf">تصدير PDF</button> <button class="btn" id="html">HTML للطباعة</button></div></div>
   <p class="xs mut" style="margin-top:12px">تستخدم التقارير رموز الطالبات، وتُضاف الأسماء فقط إن أدخلتِها في قائمتك. احفظي الملفات في مكان آمن وفق سياسة المدرسة.</p>`;
  const name = 'BIO-ELITE-' + tg + (S.demo ? '-توضيحي' : '');
  $('#xl', el).onclick = () => A.exportXLSX(name, classSheets(tg));
  $('#csv', el).onclick = () => A.saveFile(name + '.csv', A.toCSV(classSheets(tg)[0][1]));
  const body = () => { const sh = classSheets(tg)[0][1], ps = studs(tg); const ov = ps.map(p => overall(p, tg)).filter(x => x != null); return `<h1>تقرير أداء ${esc(D.GRADES[tg].name)}</h1>${S.demo ? '<p class="demo">بيانات توضيحية – ليست نتائج حقيقية</p>' : ''}<p>عدد الطالبات: ${ps.length} · متوسط الأداء: ${ov.length ? Math.round(ov.reduce((a, b) => a + b, 0) / ov.length) : '—'}%</p><h2>الإتقان حسب الوحدة</h2><table><tr><th>الوحدة</th><th>النسبة</th></tr>${A.unitsOf(tg).map(u => { let c = 0, n = 0; ps.forEach(p => { const x = A.mastery(p, tg).u[u.id]; if (x) { c += x.c; n += x.n; } }); return `<tr><td>${esc(u.t)}</td><td>${n ? pct(c, n) + '%' : '—'}</td></tr>`; }).join('')}</table><h2>الطالبات</h2><table>${sh.map((r, i) => `<tr>${r.slice(0, 3 + A.unitsOf(tg).length + 1).map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>`; };
  $('#pdf', el).onclick = () => A.exportReport(name, 'تقرير الصف', body());
  $('#html', el).onclick = () => A.exportReport(name, 'تقرير الصف', body(), 'html');
};

/* إدارة المجتمع */
V.comm = el => {
  const c = S.comm; c.challenge = c.challenge || {}; c.qweek = c.qweek || {}; c.teams = c.teams || [];
  const ch = c.challenge[tg] || D.ENRICH[tg][0];
  el.innerHTML = `<form class="card" id="fc"><h3>تحدي الأسبوع وسؤال الأسبوع – ${esc(D.GRADES[tg].name)}</h3><label class="f">عنوان التحدي<input type="text" id="ct" maxlength="80" value="${esc(ch.t)}"></label><label class="f" style="margin-top:8px">وصف التحدي<textarea id="cd" maxlength="600">${esc(ch.d)}</textarea></label><label class="f" style="margin-top:8px">سؤال الأسبوع<input type="text" id="qw" maxlength="300" value="${esc(c.qweek[tg] || '')}"></label><button class="btn p" style="margin-top:10px">نشر</button></form>
   <form class="card" id="ft" style="margin-top:14px"><h3>مسابقات المجموعات: نقاط إضافية</h3><p class="xs mut">تُضاف إلى 10 نقاط لكل مشاركة معتمدة.</p><div class="row"><input type="text" id="tn" placeholder="اسم الفريق" maxlength="40" style="flex:2" required><input type="number" id="tp" placeholder="النقاط" style="flex:1" required><button class="btn p">إضافة</button></div>${c.teams.map((t, i) => `<div class="row sm" style="margin-top:6px"><span>${esc(t.name)}</span><span class="pill em" dir="ltr">+${+t.bonus || 0}</span><span class="sp"></span><button type="button" class="btn sm danger" data-dt="${i}">حذف</button></div>`).join('')}</form>
   <div class="row" style="margin-top:14px"><a class="btn" href="#community">مراجعة مشاركات الطالبات واعتمادها</a></div>`;
  $('#fc', el).onsubmit = async e => { e.preventDefault(); c.challenge = Object.assign({}, c.challenge, {[tg]: {t: $('#ct', el).value.trim(), d: $('#cd', el).value.trim()}}); c.qweek = Object.assign({}, c.qweek, {[tg]: $('#qw', el).value.trim()}); if (await A.saveComm()) A.toast('نُشر للطالبات.'); };
  $('#ft', el).onsubmit = async e => { e.preventDefault(); c.teams.push({name: $('#tn', el).value.trim(), bonus: +$('#tp', el).value || 0}); await A.saveComm(); V.comm(el); };
  $$('[data-dt]', el).forEach(b => b.onclick = async () => { c.teams.splice(+b.dataset.dt, 1); await A.saveComm(); V.comm(el); });
};

/* ───────── نظام قياس أثر التعلم ───────── */
let ph = 1;
function impactData(g) {
  const ps = studs(g), im = S.impact, man = im.manual || {};
  const pick = (p, phase) => { const a = (p.att || []).filter(t => t.phase === phase && +t.g === g); return phase === 'pre' ? a[0] : a[a.length - 1]; };
  const rows = [];
  const codes = new Set([...ps.map(p => p.code), ...(S.demo ? [] : Object.keys(man).filter(c => (man[c].g || g) === g))]);
  codes.forEach(code => {
    const p = ps.find(x => x.code === code) || {};
    const a = pick(p, 'pre'), b = pick(p, 'post'), mm = man[code] || {};
    const pre = a ? {t: pct(a.score, a.max), sk: Object.fromEntries(Object.entries(a.by.sk).map(([k, v]) => [k, pct(v.c, v.n)])), src: 'منصة'} : mm.pre != null ? {t: +mm.pre, sk: {}, src: 'يدوي'} : null;
    const post = b ? {t: pct(b.score, b.max), sk: Object.fromEntries(Object.entries(b.by.sk).map(([k, v]) => [k, pct(v.c, v.n)])), src: 'منصة'} : mm.post != null ? {t: +mm.post, sk: {}, src: 'يدوي'} : null;
    if (pre || post) rows.push({code, pre, post, gain: pre && post ? post.t - pre.t : null, ng: pre && post && pre.t < 100 ? (post.t - pre.t) / (100 - pre.t) : null});
  });
  return rows;
}
function stats(rows) {
  const paired = rows.filter(r => r.gain != null);
  if (!paired.length) return null;
  const n = paired.length, mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const g = paired.map(r => r.gain), mg = mean(g), sd = Math.sqrt(g.reduce((s, x) => s + (x - mg) ** 2, 0) / Math.max(1, n - 1));
  return {n, preM: mean(paired.map(r => r.pre.t)), postM: mean(paired.map(r => r.post.t)), gain: mg, sd, d: sd ? mg / sd : null, ng: mean(paired.map(r => r.ng ?? 0)), up: paired.filter(r => r.gain > 0).length, same: paired.filter(r => r.gain === 0).length, down: paired.filter(r => r.gain < 0).length};
}
function skillGain(rows) {
  const out = {};
  Object.keys(D.SKILLS).forEach(k => { const pr = rows.filter(r => r.pre && r.post && r.pre.sk[k] != null && r.post.sk[k] != null); if (pr.length) out[k] = {pre: pr.reduce((s, r) => s + r.pre.sk[k], 0) / pr.length, post: pr.reduce((s, r) => s + r.post.sk[k], 0) / pr.length, n: pr.length}; });
  return out;
}
function equivalence(g) {
  const xs = (S.custom.exams || []).filter(e => +e.g === g);
  const pre = xs.find(e => e.phase === 'pre'), post = xs.filter(e => e.phase === 'post').pop();
  if (!pre || !post) return {pre, post, rows: [], ok: null};
  const cnt = (ex, f) => { const o = {}; ex.qids.forEach(id => { const q = A.qById(id); if (q) { const k = f(q); o[k] = (o[k] || 0) + 1; } }); return o; };
  const rows = [['عدد الأسئلة', pre.qids.length, post.qids.length]];
  Object.keys(D.SKILLS).forEach(k => { const a = cnt(pre, q => q.sk)[k] || 0, b = cnt(post, q => q.sk)[k] || 0; if (a || b) rows.push(['مهارة: ' + D.SKILLS[k], a, b]); });
  [1, 2, 3, 4].forEach(v => { const a = cnt(pre, q => q.lv)[v] || 0, b = cnt(post, q => q.lv)[v] || 0; if (a || b) rows.push(['مستوى: ' + D.LEVELS[v], a, b]); });
  rows.push(['معيار التصحيح', 'درجة لكل سؤال، تصحيح آلي', 'درجة لكل سؤال، تصحيح آلي']);
  const overlap = pre.qids.filter(id => post.qids.includes(id)).length;
  return {pre, post, rows, overlap, ok: rows.every(r => r[1] === r[2])};
}
R.impact = () => {
  if (S.demo == null) S.demo = !S.allP.length;
  const g = tg, rows = impactData(g), st = stats(rows), sg = skillGain(rows), eq = equivalence(g), im = S.impact;
  im.log = im.log || []; im.skills = im.skills || {}; im.manual = im.manual || {};
  const tgtSk = im.skills[g] || Object.keys(D.SKILLS);
  const PH = [[1, 'القياس القبلي'], [2, 'التدخل التعليمي'], [3, 'القياس البعدي'], [4, 'تحليل الأثر']];
  const preRows = rows.filter(r => r.pre);
  const preSk = {}; Object.keys(D.SKILLS).forEach(k => { const v = preRows.filter(r => r.pre.sk[k] != null); if (v.length) preSk[k] = Math.round(v.reduce((s, r) => s + r.pre.sk[k], 0) / v.length); });
  const ps = studs(g);
  let body = '';
  if (ph === 1) body = `<div class="grid g2"><div class="card"><h3>1. الحاجة التعليمية</h3><p class="xs mut">صفي الصعوبة التي تعالجها المبادرة ولماذا اخترتِها (تُستخدم في التقرير الختامي).</p><textarea id="need" maxlength="1500">${esc((im.need || {})[g] || '')}</textarea><button class="btn sm p" id="sn" style="margin-top:8px">حفظ</button></div>
    <div class="card"><h3>2. المهارات المستهدفة</h3>${Object.entries(D.SKILLS).map(([k, v]) => `<label class="row sm"><input type="checkbox" class="tsk" value="${k}" ${tgtSk.includes(k) ? 'checked' : ''}> ${esc(v)}</label>`).join('')}<button class="btn sm p" id="ss" style="margin-top:8px">حفظ</button></div>
    <div class="card"><h3>3. الاختبار التشخيصي</h3>${eq.pre ? `<p>الاختبار القبلي: <b>${esc(eq.pre.title)}</b> (${eq.pre.qids.length} سؤالاً، ${eq.pre.mins} د) ${eq.pre.open !== false ? '<span class="pill em">متاح للطالبات</span>' : '<span class="pill">مغلق</span>'}</p><button class="btn sm" id="ep">تعديل</button>` : '<p class="sm mut">لم يُعدّ بعد.</p><button class="btn p sm" id="mk">إعداد اختبار تشخيصي</button>'}<p class="xs mut" style="margin-top:8px">تجيب عنه الطالبات من «تحدي الاختبارات» فتُسجّل النتائج تلقائياً. للاختبارات الورقية استخدمي الإدخال اليدوي أدناه.</p></div>
    <div class="card"><h3>4. الصعوبات التعليمية (من النتائج القبلية)</h3>${Object.keys(preSk).length ? A.bars(Object.entries(preSk).map(([k, v]) => [D.SKILLS[k], v, v < 60 ? '#d2475a' : null, v + '%'])) + `<p class="sm" style="margin-top:8px"><b>مهارات دون 60%:</b> ${esc(Object.entries(preSk).filter(([, v]) => v < 60).map(([k]) => D.SKILLS[k]).join('، ') || 'لا يوجد')}</p>` : '<div class="empty sm">لا نتائج قبلية بعد.</div>'}</div></div>
    ${manualTable(g, 'pre', rows)}`;
  if (ph === 2) {
    const win = eq.pre ? eq.pre.ts || 0 : 0;
    const acts = {sims: ps.reduce((s, p) => s + Object.values(p.sims || {}).filter(t => t >= win).length, 0), ans: ps.reduce((s, p) => s + Object.values(p.answers || {}).filter(v => v[1] >= win).length, 0), fixed: ps.reduce((s, p) => s + (p.errs || []).filter(e => e.fixed && e.fixed >= win).length, 0), paths: (S.roster.students || []).filter(s => s.path).length};
    body = `${demoTag()}<div class="kpi" style="margin:8px 0 14px"><div class="card"><div class="stat"><b>${acts.sims}</b><span>تجربة تفاعلية أنجزتها الطالبات</span></div></div><div class="card"><div class="stat"><b>${acts.ans}</b><span>إجابة مع تغذية راجعة فورية</span></div></div><div class="card"><div class="stat"><b>${acts.fixed}</b><span>خطأ عولج في العيادة</span></div></div><div class="card"><div class="stat"><b>${acts.paths}</b><span>طالبة بمسار متمايز معتمد</span></div></div></div>
     <p class="xs mut">تُحسب الأرقام من سجلات المنصة ${win ? 'منذ إعداد الاختبار القبلي' : ''}.</p>
     <form class="card" id="lf"><h3>سجل التنفيذ (الأنشطة العلاجية والإثرائية)</h3><div class="grid g3"><label class="f">التاريخ<input type="text" id="ld" value="${new Date().toLocaleDateString('en-CA')}" style="direction:ltr"></label><label class="f">النوع<select id="lt"><option>نشاط تفاعلي</option><option>نشاط علاجي</option><option>نشاط إثرائي</option><option>تطبيق مسار متمايز</option><option>تغذية راجعة</option><option>تعديل على التصميم</option></select></label><label class="f">الفئة المستهدفة<input type="text" id="lg" maxlength="60" placeholder="مثال: مجموعة التأسيس"></label></div><label class="f" style="margin-top:8px">ما الذي نُفّذ؟ وما الذي تغيّر وسببه؟<textarea id="ln" maxlength="800" required></textarea></label><button class="btn p" style="margin-top:8px">إضافة إلى السجل</button></form>
     <div class="card" style="margin-top:14px"><h3>السجل (${im.log.filter(x => +x.g === g).length})</h3>${im.log.filter(x => +x.g === g).length ? `<div class="scroll"><table class="stack"><thead><tr><th>التاريخ</th><th>النوع</th><th>الفئة</th><th>الوصف</th><th></th></tr></thead><tbody>${im.log.map((x, i) => +x.g === g ? `<tr><td>${esc(x.d)}</td><td>${esc(x.t)}</td><td>${esc(x.grp)}</td><td>${esc(x.n)}</td><td><button class="btn sm danger" data-dl="${i}">حذف</button></td></tr>` : '').join('')}</tbody></table></div>` : '<div class="empty sm">لم تُسجّل أنشطة بعد.</div>'}</div>`;
  }
  if (ph === 3) body = `<div class="card"><h3>الاختبار البعدي المكافئ</h3>${eq.post ? `<p>الاختبار البعدي: <b>${esc(eq.post.title)}</b> ${eq.post.open !== false ? '<span class="pill em">متاح</span>' : '<span class="pill">مغلق</span>'}</p>` : '<p class="sm mut">لم يُعدّ بعد.</p>'}<div class="row"><button class="btn ${eq.post ? '' : 'p'} sm" id="mkp" ${eq.pre ? '' : 'disabled'}>${eq.post ? 'تعديل' : 'إعداد اختبار مكافئ للقبلي'}</button>${eq.pre ? '' : '<span class="xs mut">أعدّي الاختبار القبلي أولاً.</span>'}</div>
     ${eq.rows.length ? `<h4 style="margin-top:14px">فحص التكافؤ ${eq.ok ? '<span class="pill em">متكافئان</span>' : '<span class="pill red">يوجد اختلاف</span>'}</h4><div class="scroll"><table><thead><tr><th>البند</th><th class="n">القبلي</th><th class="n">البعدي</th><th></th></tr></thead><tbody>${eq.rows.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${esc(r[1])}</td><td class="n">${esc(r[2])}</td><td>${r[1] === r[2] ? '✓' : '<span style="color:var(--bad)">✗</span>'}</td></tr>`).join('')}</tbody></table></div><p class="xs mut">أسئلة مشتركة بين الاختبارين: ${eq.overlap}. يُفضّل أسئلة مختلفة بالمهارة والمستوى نفسيهما.</p>` : ''}</div>
     ${demoTag()}<div class="card" style="margin-top:14px"><h3>مقارنة الطالبة بنفسها قبل التطبيق وبعده</h3>${rows.length ? `<div id="sl" style="min-height:260px"></div><div class="legend"><span><i style="background:#B7BBD0"></i>قبلي</span><span><i style="background:#6D5DFC"></i>بعدي</span></div><div class="scroll"><table class="stack"><thead><tr><th>الطالبة</th><th class="n">القبلي</th><th class="n">البعدي</th><th class="n">مقدار التحسن</th><th class="n">الكسب المعياري</th><th>المصدر</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.code)}${nameOf(r.code) ? ' · ' + esc(nameOf(r.code)) : ''}</td><td class="n">${r.pre ? r.pre.t + '%' : '—'}</td><td class="n">${r.post ? r.post.t + '%' : '—'}</td><td class="n" style="color:${r.gain > 0 ? 'var(--ok)' : r.gain < 0 ? 'var(--bad)' : 'inherit'}">${r.gain != null ? (r.gain > 0 ? '+' : '') + r.gain : '—'}</td><td class="n">${r.ng != null ? r.ng.toFixed(2) : '—'}</td><td>${esc([r.pre && r.pre.src, r.post && r.post.src].filter(Boolean).join(' / '))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty sm">لا نتائج بعد.</div>'}</div>${manualTable(g, 'post', rows)}`;
  if (ph === 4) {
    const skR = Object.entries(sg).map(([k, v]) => [k, v.pre, v.post, v.post - v.pre, v.n]).sort((a, b) => b[3] - a[3]);
    body = `${demoTag()}${st ? `<div class="kpi" style="margin:8px 0 14px"><div class="card"><div class="stat"><b>${st.n}</b><span>طالبة لها نتيجتان</span></div></div><div class="card"><div class="stat"><b>${Math.round(st.preM)}% ← ${Math.round(st.postM)}%</b><span>المتوسط قبل ← بعد</span></div></div><div class="card"><div class="stat"><b>${st.gain >= 0 ? '+' : ''}${st.gain.toFixed(1)}</b><span>متوسط التحسن (نقطة مئوية)</span></div></div><div class="card"><div class="stat"><b>${st.d != null ? st.d.toFixed(2) : '—'}</b><span>حجم الأثر (d للعينات المترابطة)</span></div></div><div class="card"><div class="stat"><b>${st.up}/${st.n}</b><span>تحسّن · ${st.same} ثبات · ${st.down} تراجع</span></div></div></div>
     <div class="grid g2"><div class="card"><h3>المهارات الأكثر تطوراً</h3>${skR.length ? skR.filter(r => r[3] > 0).slice(0, 4).map(r => `<div class="row sm" style="margin:6px 0"><span>${esc(D.SKILLS[r[0]])}</span><span class="sp"></span><span>${Math.round(r[1])}% ← ${Math.round(r[2])}%</span><span class="pill em" dir="ltr">+${Math.round(r[3])}</span></div>`).join('') || '<p class="sm mut">لا توجد مهارة ارتفعت.</p>' : '<p class="sm mut">تتطلب نتائج من المنصة لكل مهارة.</p>'}</div>
      <div class="card"><h3>مهارات لا تزال بحاجة إلى دعم</h3>${skR.filter(r => r[2] < 60 || r[3] <= 0).map(r => `<div class="row sm" style="margin:6px 0"><span>${esc(D.SKILLS[r[0]])}</span><span class="sp"></span><span>${Math.round(r[2])}%</span><span class="pill red" dir="ltr">${r[3] > 0 ? '+' : ''}${Math.round(r[3])}</span></div>`).join('') || '<p class="sm mut">لا توجد.</p>'}</div></div>
     <div class="card" style="margin-top:14px"><h3>المتوسط حسب المهارة قبل وبعد</h3>${skR.length ? `<div id="skc" style="min-height:240px"></div><div class="legend"><span><i style="background:#B7BBD0"></i>قبلي</span><span><i style="background:#6D5DFC"></i>بعدي</span></div>` : '<div class="empty sm">لا بيانات مهارات.</div>'}</div>
     <div class="callout sm" style="margin-top:14px"><b>قراءة النتائج بحذر:</b> المقارنة لمجموعة واحدة قبل وبعد دون مجموعة ضابطة، فلا تثبت وحدها أن المبادرة هي سبب التغير. اذكري في التقرير عدد الطالبات وفترة القياس والمساعدة المقدمة، واستخدمي أعمال الطالبات أدلةً مساندة.</div>
     <div class="row" style="margin-top:14px"><button class="btn p" id="fr">التقرير الختامي PDF</button><button class="btn" id="frh">HTML للطباعة</button><button class="btn" id="frx">بيانات Excel</button></div>` : '<div class="empty">يلزم وجود نتيجة قبلية وبعدية للطالبة نفسها على الأقل لحساب الأثر. لا تُفترض أي نتائج مسبقاً.</div>'}`;
  }
  main.innerHTML = `<section class="band"><div class="wrap"><div class="secthead"><div><h2>نظام قياس أثر التعلم</h2><p class="mut">قياس قبلي ← تدخل تعليمي ← قياس بعدي مكافئ ← تحليل الأثر. مصمم ليتوافق مع متطلبات توثيق الأثر (مقارنة الطالبات أنفسهن بمهام متكافئة ومعيار تصحيح واحد، ورموز بدل الأسماء).</p></div><div class="row"><div class="tabs" style="margin:0"><button data-g="11" class="${g === 11 ? 'on' : ''}">الحادي عشر</button><button data-g="12" class="${g === 12 ? 'on' : ''}">الثاني عشر</button></div><label class="row xs mut"><input type="checkbox" id="dm" ${S.demo ? 'checked' : ''}> وضع العرض</label></div></div>
   <div class="tabs">${PH.map(p => `<button data-ph="${p[0]}" class="${p[0] === ph ? 'on' : ''}">المرحلة ${p[0]}: ${p[1]}</button>`).join('')}</div><div id="ib">${body}</div></div></section>`;
  $$('[data-ph]', main).forEach(b => b.onclick = () => { ph = +b.dataset.ph; R.impact(); });
  $$('[data-g]', main).forEach(b => b.onclick = () => { tg = +b.dataset.g; R.impact(); });
  $('#dm', main).onchange = e => { S.demo = e.target.checked; R.impact(); };
  const on = (s, f) => { const x = $(s, main); if (x) x.onclick = f; };
  on('#sn', async () => { im.need = Object.assign({}, im.need, {[g]: $('#need', main).value.trim()}); if (await A.saveImpact()) A.toast('حُفظ.'); });
  on('#ss', async () => { im.skills[g] = $$('.tsk:checked', main).map(c => c.value); if (await A.saveImpact()) A.toast('حُفظ.'); });
  on('#mk', () => {
    /* يُختار كل سؤال قبلي من مجموعة (مهارة × مستوى) فيها بديل واحد على الأقل، حتى يمكن بناء اختبار بعدي مكافئ تماماً */
    const ids = [], pool = A.qsOfGrade(g).filter(q => !q.sim && tgtSk.includes(q.sk)), grp = {};
    A.seeded(pool, 'pre' + g).forEach(([q]) => { const k = q.sk + '|' + q.lv; (grp[k] = grp[k] || []).push(q); });
    [1, 2, 3, 4].forEach(v => {
      const ks = Object.keys(grp).filter(k => +k.split('|')[1] === v && grp[k].length >= 2);
      let n = 0, guard = 0;
      while (n < 4 && guard++ < 12) ks.forEach(k => { if (n >= 4) return; const used = grp[k].filter(q => ids.includes(q.id)).length; if (used < Math.floor(grp[k].length / 2)) { ids.push(grp[k].find(q => !ids.includes(q.id)).id); n++; } });
    });
    examForm(null, null, {title: 'الاختبار التشخيصي القبلي', phase: 'pre', mins: 30, qids: ids});
  });
  on('#ep', () => examForm(eq.pre.id, null));
  on('#mkp', () => eq.post ? examForm(eq.post.id, null) : examForm(null, null, {title: 'الاختبار البعدي المكافئ', phase: 'post', mins: eq.pre.mins, qids: []}));
  const lf = $('#lf', main); if (lf) lf.onsubmit = async e => { e.preventDefault(); im.log.push({g, d: $('#ld', main).value, t: $('#lt', main).value, grp: $('#lg', main).value.trim(), n: $('#ln', main).value.trim(), ts: Date.now()}); await A.saveImpact(); R.impact(); };
  $$('[data-dl]', main).forEach(b => b.onclick = async () => { im.log.splice(+b.dataset.dl, 1); await A.saveImpact(); R.impact(); });
  bindManual(g);
  if (ph === 3 && rows.length) slope($('#sl', main), rows);
  if (ph === 4 && st && Object.keys(sg).length) pairBars($('#skc', main), Object.entries(sg).map(([k, v]) => [D.SKILLS[k], v.pre, v.post]));
  const fin = fmt => finalReport(g, rows, st, sg, eq, fmt);
  on('#fr', () => fin('pdf')); on('#frh', () => fin('html'));
  on('#frx', () => A.exportXLSX('قياس-الأثر-' + g, [['قبلي-بعدي', [['الرمز', 'القبلي %', 'البعدي %', 'التحسن', 'الكسب المعياري', 'المصدر'], ...rows.map(r => [r.code, r.pre ? r.pre.t : '', r.post ? r.post.t : '', r.gain ?? '', r.ng != null ? +r.ng.toFixed(2) : '', [r.pre && r.pre.src, r.post && r.post.src].filter(Boolean).join('/')])]], ['المهارات', [['المهارة', 'قبلي', 'بعدي', 'الفرق', 'عدد'], ...Object.entries(sg).map(([k, v]) => [D.SKILLS[k], Math.round(v.pre), Math.round(v.post), Math.round(v.post - v.pre), v.n])]], ['سجل التنفيذ', [['التاريخ', 'النوع', 'الفئة', 'الوصف'], ...im.log.filter(x => +x.g === g).map(x => [x.d, x.t, x.grp, x.n])]]]));
};
function manualTable(g, phase, rows) {
  if (S.demo) return '';
  return `<details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">إدخال يدوي لنتائج ${phase === 'pre' ? 'قبلية' : 'بعدية'} (اختبار ورقي)</summary><p class="xs mut">أدخلي النسبة المئوية لكل طالبة. تُستخدم فقط إن لم توجد نتيجة من المنصة. استخدمي الاختبار نفسه ومعيار التصحيح نفسه للجميع.</p><div class="row"><input type="text" id="mc" placeholder="رمز الطالبة" maxlength="20" style="flex:1"><input type="number" id="mv" min="0" max="100" placeholder="%" style="flex:1"><button class="btn p" id="ma" data-phase="${phase}">حفظ</button></div>${Object.entries(S.impact.manual || {}).filter(([, v]) => (v.g || g) === g && v[phase] != null).map(([c, v]) => `<div class="row sm" style="margin-top:6px"><span>${esc(c)}</span><span class="pill">${v[phase]}%</span><span class="sp"></span><button class="btn sm danger" data-md="${esc(c)}" data-phase="${phase}">حذف</button></div>`).join('')}</details>`;
}
function bindManual(g) {
  const b = $('#ma', main); if (b) b.onclick = async () => { const c = $('#mc', main).value.trim().toUpperCase(), v = +$('#mv', main).value; if (!c || isNaN(v) || v < 0 || v > 100) return A.toast('أدخلي رمزاً ونسبة بين 0 و 100.'); S.impact.manual[c] = Object.assign({g}, S.impact.manual[c], {[b.dataset.phase]: v}); await A.saveImpact(); R.impact(); };
  $$('[data-md]', main).forEach(x => x.onclick = async () => { const m = S.impact.manual[x.dataset.md]; if (m) delete m[x.dataset.phase]; await A.saveImpact(); R.impact(); });
}
function slope(el, rows) {
  el.classList.add('chart'); el.innerHTML = '<svg></svg>'; const s = el.firstChild;
  const draw = () => { const W = s.clientWidth || 500, H = s.clientHeight || 260, x1 = W * .3, x2 = W * .7, Y = v => 16 + (H - 40) * (1 - v / 100); let h = `<text x="${x1}" y="${H - 6}" text-anchor="middle" font-size="12" fill="currentColor">قبلي</text><text x="${x2}" y="${H - 6}" text-anchor="middle" font-size="12" fill="currentColor">بعدي</text>`; [0, 50, 100].forEach(v => h += `<line x1="${x1 - 30}" x2="${x2 + 30}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/><text x="${x1 - 36}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${v}%</text>`); rows.filter(r => r.gain != null).forEach(r => { const c = r.gain > 0 ? '#6D5DFC' : r.gain < 0 ? '#d2475a' : '#B7BBD0'; h += `<line x1="${x1}" y1="${Y(r.pre.t)}" x2="${x2}" y2="${Y(r.post.t)}" stroke="${c}" stroke-width="2" opacity=".75"/><circle cx="${x1}" cy="${Y(r.pre.t)}" r="4" fill="#B7BBD0"/><circle cx="${x2}" cy="${Y(r.post.t)}" r="4" fill="${c}"/>`; }); s.innerHTML = h; s.setAttribute('style', 'color:var(--ink)'); };
  const ro = new ResizeObserver(draw); ro.observe(s); draw();
}
function pairBars(el, data) {
  el.innerHTML = data.map(([n, a, b]) => `<div style="margin:8px 0"><div class="sm">${esc(n)}</div><div class="brow" style="margin:3px 0"><span class="xs mut">قبلي</span><div class="bar"><i style="width:${a}%;background:#B7BBD0"></i></div><span>${Math.round(a)}%</span></div><div class="brow" style="margin:3px 0"><span class="xs mut">بعدي</span><div class="bar"><i style="width:${b}%"></i></div><span>${Math.round(b)}%</span></div></div>`).join('');
}
function finalReport(g, rows, st, sg, eq, fmt) {
  const im = S.impact, log = im.log.filter(x => +x.g === g);
  const skR = Object.entries(sg).map(([k, v]) => [D.SKILLS[k], Math.round(v.pre), Math.round(v.post), Math.round(v.post - v.pre)]);
  const html = `<h1>التقرير الختامي لقياس أثر مبادرة BIO ELITE</h1>${S.demo ? '<p class="demo">بيانات توضيحية – ليست نتائج حقيقية ولا تصلح للتقديم</p>' : ''}<p>${esc(D.GRADES[g].name)} · ${esc(D.GRADES[g].term)} · عدد الطالبات اللاتي لهن نتيجتان: ${st ? st.n : 0}</p>
   <h2>1. الحاجة التعليمية</h2><p>${esc((im.need || {})[g] || 'لم تُوثّق.')}</p>
   <h2>2. أداة القياس والتكافؤ</h2><p>القبلي: ${esc(eq.pre ? eq.pre.title : '—')} · البعدي: ${esc(eq.post ? eq.post.title : '—')} · التصحيح: آلي بدرجة لكل سؤال للاختبارين.</p>${eq.rows.length ? `<table><tr><th>البند</th><th>القبلي</th><th>البعدي</th></tr>${eq.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>` : ''}
   <h2>3. التدخل التعليمي (سجل التنفيذ)</h2>${log.length ? `<table><tr><th>التاريخ</th><th>النوع</th><th>الفئة</th><th>الوصف</th></tr>${log.map(x => `<tr><td>${esc(x.d)}</td><td>${esc(x.t)}</td><td>${esc(x.grp)}</td><td>${esc(x.n)}</td></tr>`).join('')}</table>` : '<p>لم يُسجّل.</p>'}
   <h2>4. النتائج</h2>${st ? `<table><tr><th>المؤشر</th><th>القيمة</th></tr><tr><td>متوسط القبلي</td><td>${st.preM.toFixed(1)}%</td></tr><tr><td>متوسط البعدي</td><td>${st.postM.toFixed(1)}%</td></tr><tr><td>متوسط التحسن</td><td>${st.gain.toFixed(1)} نقطة مئوية (الانحراف المعياري ${st.sd.toFixed(1)})</td></tr><tr><td>حجم الأثر d</td><td>${st.d != null ? st.d.toFixed(2) : '—'}</td></tr><tr><td>متوسط الكسب المعياري</td><td>${st.ng.toFixed(2)}</td></tr><tr><td>تحسّن / ثبات / تراجع</td><td>${st.up} / ${st.same} / ${st.down}</td></tr></table>` : '<p>لا توجد نتائج مزدوجة كافية.</p>'}
   ${skR.length ? `<h2>5. المهارات</h2><table><tr><th>المهارة</th><th>قبلي</th><th>بعدي</th><th>الفرق</th></tr>${skR.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}%</td><td>${r[2]}%</td><td>${r[3] > 0 ? '+' : ''}${r[3]}</td></tr>`).join('')}</table><p><b>الأكثر تطوراً:</b> ${esc(skR.filter(r => r[3] > 0).sort((a, b) => b[3] - a[3]).slice(0, 3).map(r => r[0]).join('، ') || '—')}. <b>بحاجة إلى دعم:</b> ${esc(skR.filter(r => r[2] < 60 || r[3] <= 0).map(r => r[0]).join('، ') || '—')}.</p>` : ''}
   <h2>6. نتائج الطالبات (بالرموز)</h2><table><tr><th>الرمز</th><th>القبلي</th><th>البعدي</th><th>التحسن</th></tr>${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${r.pre ? r.pre.t + '%' : '—'}</td><td>${r.post ? r.post.t + '%' : '—'}</td><td>${r.gain ?? '—'}</td></tr>`).join('')}</table>
   <h2>7. حدود التفسير</h2><p>مقارنة لمجموعة واحدة قبل التطبيق وبعده دون مجموعة ضابطة؛ تُقرأ النتائج مع أعمال الطالبات وسجل التنفيذ. تُستخدم رموز بدل الأسماء وتُحفظ الأعمال الأصلية في المدرسة.</p>
   <h2>8. فهرس الأدلة المقترح</h2><table><tr><th>المعيار</th><th>ما توفره المنصة</th></tr><tr><td>الابتكار: تحديد الحاجة</td><td>نتائج الاختبار القبلي، تحليل الأخطاء حسب النوع، وصف الحاجة</td></tr><tr><td>جودة التنفيذ</td><td>سجل التنفيذ بالتواريخ والتغييرات وأسبابها، المسارات المتمايزة</td></tr><tr><td>الأثر المتحقق</td><td>مقارنة القبلي والبعدي للطالبات أنفسهن، المهارات، توزيع التحسن</td></tr><tr><td>الاستدامة والتوسع</td><td>محتوى قابل للتعديل، إمكانية تطبيقه في صف آخر من لوحة المعلمة</td></tr></table>`;
  A.exportReport('التقرير-الختامي-لقياس-الأثر-' + g, 'التقرير الختامي لقياس الأثر', html, fmt);
}

/* معاينة الاختبار للمعلمة بدل بدئه */
const origExams = R.exams;
R.exams = () => {
  origExams();
  if (A.role() !== 'teacher') return;
  $$('[data-x]', main).forEach(b => b.onclick = () => { const ex = STU.examCatalog(S.grade).find(x => x.id === b.dataset.x); const ids = ex.fixed ? ex.pool : ex.pool.slice(0, ex.n); A.modal(`<h3>معاينة: ${esc(ex.title)}</h3><p class="sm mut">${ex.fixed ? 'أسئلة ثابتة' : 'تُختار ' + ex.n + ' أسئلة عشوائياً لكل طالبة من ' + ex.pool.length + ' سؤالاً'}. ${ex.mins} دقيقة.</p><ol class="sm">${ids.map(id => { const q = A.qById(id); return q ? `<li>${esc(q.q)} <span class="pill">م${q.lv}</span></li>` : ''; }).join('')}</ol>`); });
};
function demoStudent(g) {
  const ps = studs(g).slice().sort((a, b) => (overall(b, g) || 0) - (overall(a, g) || 0));
  const p = JSON.parse(JSON.stringify(ps[Math.floor(ps.length / 3)] || ps[0] || A.blankP()));
  p._demo = 1; p.pts = Math.max(p.pts, 320);
  const day = 864e5;
  A.unitsOf(g).forEach(u => A.lessonsOf(u.id).forEach((l, i) => { if (i < 2 || u.n === 1) p.lessons[l.id] = p.lessons[l.id] || Date.now() - (10 + i) * day; }));
  p.act = [...(p.att || []).slice().reverse().map(a => ({t: 'أنجزتِ: ' + a.title + ' (' + pct(a.score, a.max) + '%)', ts: a.ts})), ...Object.entries(p.sims || {}).map(([id, ts]) => ({t: 'أنجزتِ تجربة: ' + ((SIMS.LIST.find(s => s.id === id) || {}).t || ''), ts}))].sort((a, b) => b.ts - a.ts).slice(0, 12);
  p.badges = {}; A.BADGES.forEach(b => { if (b.test(p)) p.badges[b.id] = Date.now() - 3 * day; });
  return p;
}
const DEMO_TEAMS = ['فريق الإنزيمات', 'فريق الهرمونات', 'فريق المناعة', 'فريق الجزيئات الحيوية'];
const DEMO_POSTS = {11: [['ch', 'في حلقة السكر: بعد الإفطار يرتفع الجلوكوز فيُفرز الأنسولين ويتحول الجلوكوز إلى جلايكوجين في الكبد، وقبل الغداء ينخفض فيُفرز الجلوكاجون. الاستجابة تعاكس التغيّر، لذلك هي تغذية راجعة سلبية.'], ['phen', 'لماذا يصبح البول قليلاً وغامق اللون في الأيام الحارة؟ لأن التعرق يقلل الماء في الدم فيُفرز ADH وتعيد الكليتان امتصاص الماء.'], ['inq', 'صممنا تجربة لأثر pH في الأميليز: المتغير المستقل pH، والتابع زمن اختفاء النشا، والضابط درجة الحرارة 37°C وكمية الإنزيم.'], ['phen', 'الكربون يكوّن أربع روابط تساهمية، لذلك يبني سلاسل مستقيمة ومتشعبة وحلقات، وهذا سر تنوع المركبات العضوية.'], ['q', 'الحفّاز يقلل طاقة التنشيط فقط ولا يغيّر كمية الناتج ولا يُستهلك.']],
 12: [['ch', 'طبّقنا فرضيات كوخ على حالة تسمم غذائي: عزل البكتيريا من المصابين، استنباتها، التأكد أنها تسبب المرض نفسه، ثم إعادة عزلها ومطابقتها. حدود الطريقة: لا تنطبق على الفيروسات.'], ['inq', 'في محاكاة الانتشار انخفضت ذروة الإصابات كثيراً عندما رفعنا التطعيم إلى 70%، لأن عدد القابلين للعدوى قلّ.'], ['phen', 'الجرعة المعززة تعطي استجابة ثانوية أسرع وأقوى بفضل خلايا الذاكرة.'], ['q', 'المضادات الحيوية لا تعالج الإنفلونزا لأنها فيروسية، وتُستخدم للعدوى البكتيرية فقط.'], ['grp', 'خريطة مفاهيم جماعية: المناعة غير المتخصصة (الجلد، الليسوزيم، البلعمة) ثم المتخصصة (T المساعدة، B، T القاتلة، الذاكرة).']]};
function demoCommunity(g) {
  const ps = studs(g); if (!ps.length) return {posts: [], approved: {}, teams: []};
  const posts = DEMO_TEAMS.map((team, k) => ({_id: 'demo' + g + k, code: ps[(k * 7) % ps.length].code, team, items: DEMO_POSTS[g].filter((_, i) => i % 4 === k || (k === 0 && i === 4)).map(([kind, text], i) => ({id: 'dp' + g + k + i, ts: Date.now() - (k * 3 + i + 1) * 864e5, kind, text, g}))}));
  const approved = {}; posts.forEach(p => p.items.forEach(it => approved[it.id] = 1));
  return {posts, approved, teams: DEMO_TEAMS.map((name, k) => ({name, bonus: [40, 25, 30, 15][k]}))};
}
return {makeDemo, demoStudent, demoCommunity, studs: g => studs(g)};
})();

/* تشغيل */

