/* BIO ELITE — متميزات الأسبوع */
(() => {
const A = window.APP, D = A.D, S = A.S, R = STU.routes, {esc, $, $$, pct} = A;
const main = $('#main');
const DAY = 864e5;

/* الأسبوع الدراسي: الإثنين – الجمعة */
function weekOf(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; const mon = new Date(d.getTime() - dow * DAY); const fri = new Date(mon.getTime() + 4 * DAY); return {id: mon.getFullYear() + '-' + String(mon.getMonth() + 1).padStart(2, '0') + '-' + String(mon.getDate()).padStart(2, '0'), from: mon.getTime(), to: fri.getTime() + DAY - 1}; }
const wkLabel = w => `${new Date(w.from).toLocaleDateString('ar-AE', {day: 'numeric', month: 'long'})} – ${new Date(w.to).toLocaleDateString('ar-AE', {day: 'numeric', month: 'long', year: 'numeric'})}`;

const CATS = {
  master: {t: 'نجمة الإتقان', d: 'أعلى دقة في الإجابات', c: ['#6D5DFC', '#8B7DFF'], i: '<path d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2z"/>'},
  rise: {t: 'الأكثر تقدماً', d: 'أكبر تحسّن في نتائج الاختبارات', c: ['#4890E0', '#00C8E0'], i: '<path d="M8 50l16-16 10 10 20-22"/><path d="M42 22h12v12"/>'},
  fixer: {t: 'طبيبة الأخطاء', d: 'عالجت أكبر عدد من الأخطاء', c: ['#FF8FB1', '#E0567F'], i: '<path d="M32 8l20 8v14c0 13-9 21-20 26-11-5-20-13-20-26V16z"/><path d="M32 22v18M23 31h18"/>'},
  explore: {t: 'المستكشفة', d: 'أنجزت أكثر الدروس والتجارب', c: ['#00C8D6', '#0A8FB0'], i: '<path d="M26 8h12M28 8v14L14 46a4 4 0 0 0 4 6h28a4 4 0 0 0 4-6L36 22V8"/><path d="M19 40h26"/>'},
  steady: {t: 'المثابرة', d: 'أكثر تدريباً هذا الأسبوع', c: ['#F2A93B', '#E07A1F'], i: '<circle cx="32" cy="34" r="20"/><path d="M32 22v12l8 6M26 8h12"/>'},
  star: {t: 'تميّز خاص', d: 'اختيار المعلمة', c: ['#4A43C9', '#6D5DFC'], i: '<path d="M32 10l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z"/><path d="M20 54h24"/>'}
};
const icon = (k, size = 64) => { const c = CATS[k] || CATS.star; const id = 'hg' + Math.random().toString(36).slice(2, 7); return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.c[0]}"/><stop offset="1" stop-color="${c.c[1]}"/></linearGradient></defs><circle cx="32" cy="32" r="31" fill="url(#${id})"/><ellipse cx="24" cy="18" rx="14" ry="7" fill="#fff" opacity=".25"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(9 9) scale(.72)">${c.i}</g></svg>`; };

/* اسم العرض: يختاره ما تنشره المعلمة */
const rosterOf = code => (S.roster.students || []).find(s => s.code === code);
function displayName(code, fmt) { const r = rosterOf(code); if (!r || !r.name) return code; const w = r.name.trim().split(/\s+/); if (fmt === 'full') return r.name; if (fmt === 'first') return w[0]; return w.length > 1 ? w[0] + ' ' + w[w.length - 1] : w[0]; }
const clsName = code => { const r = rosterOf(code); const c = r && (S.roster.classes || []).find(x => x.id === r.classId); return c ? c.name : ''; };

/* اقتراحات تلقائية من بيانات الأسبوع */
function stats(p, g, w) {
  const inW = ts => ts >= w.from && ts <= w.to;
  const ans = Object.entries(p.answers || {}).filter(([id, v]) => inW(v[1]) && +A.qGrade(A.qById(id) || {}) === +g);
  const n = ans.length, c = ans.filter(([, v]) => v[0]).length;
  const fixed = (p.errs || []).filter(e => e.fixed && inW(e.fixed)).length;
  const done = Object.values(p.lessons || {}).filter(inW).length + Object.values(p.sims || {}).filter(inW).length;
  const at = (p.att || []).filter(a => +a.g === +g).sort((a, b) => a.ts - b.ts);
  const wk = at.filter(a => inW(a.ts)), before = at.filter(a => a.ts < w.from);
  let rise = null;
  if (wk.length) { const last = pct(wk[wk.length - 1].score, wk[wk.length - 1].max); const ref = before.length ? before[before.length - 1] : (wk.length > 1 ? wk[0] : null); if (ref && ref !== wk[wk.length - 1]) rise = last - pct(ref.score, ref.max); }
  return {n, acc: n ? pct(c, n) : 0, fixed, done, rise};
}
function suggest(g, w) {
  const ps = TCH.studs(g).filter(p => p.code);
  const rows = ps.map(p => ({code: p.code, s: stats(p, g, w)}));
  const top = (f, ok, k = 3) => rows.filter(r => ok(r.s)).sort((a, b) => f(b.s) - f(a.s)).slice(0, k);
  return {
    master: top(s => s.acc * 100 + s.n, s => s.n >= 8 && s.acc >= 80).map(r => [r.code, `دقة ${r.s.acc}٪ في ${r.s.n} سؤالاً`]),
    rise: top(s => s.rise, s => s.rise != null && s.rise >= 10).map(r => [r.code, `تحسّن ${r.s.rise} نقطة في الاختبارات`]),
    fixer: top(s => s.fixed, s => s.fixed >= 3).map(r => [r.code, `عالجت ${r.s.fixed} أخطاء في العيادة`]),
    explore: top(s => s.done, s => s.done >= 2).map(r => [r.code, `أنجزت ${r.s.done} دروس وتجارب`]),
    steady: top(s => s.n, s => s.n >= 15).map(r => [r.code, `أجابت عن ${r.s.n} سؤالاً`])
  };
}

/* التخزين: content/honor — تقرؤه الطالبات وتكتبه المعلمة */
let HON = null;
async function loadHonor() {
  if (S.mode === 'cloud') { try { const d = await S.db.doc('content/honor').get(); HON = d.exists ? JSON.parse(JSON.stringify(d.data())) : {weeks: []}; } catch (e) { HON = {weeks: []}; } }
  else HON = A.LS.get('doc:content/honor', {weeks: []});
  HON.weeks = HON.weeks || [];
}
const saveHonor = () => A.writeShared('content/honor', HON);

/* بيانات العرض التوضيحي: لا تُحفظ */
function demoWeeks(g) {
  const ps = TCH.studs(g).filter(p => p.code); if (!ps.length) return [];
  const keys = Object.keys(CATS).filter(k => k !== 'star'), notes = {master: 'دقة 94٪ في بنك الأسئلة', rise: 'تحسّن 18 نقطة في اختبار الوحدة', fixer: 'عالجت 7 أخطاء في عيادة الأخطاء', explore: 'أنجزت 3 تجارب افتراضية', steady: 'أجابت عن 46 سؤالاً'};
  return [0, 1, 2].map(k => { const w = weekOf(Date.now() - k * 7 * DAY); return {id: w.id + '-' + g, wk: w.id, from: w.from, to: w.to, g, fmt: 'first-last', demo: 1, items: keys.map((c, i) => ({code: ps[(i * 5 + k * 3) % ps.length].code, cat: c, note: notes[c]})).concat(k === 0 ? [{code: ps[(k + 11) % ps.length].code, cat: 'star', note: 'مبادرة مميزة في مجتمع عالمات المستقبل'}] : [])}; });
}

let hg = null, sel = null;
R.honor = async () => {
  const t = A.role() === 'teacher';
  hg = hg || S.grade || 11;
  main.innerHTML = '<section class="band"><div class="wrap empty">جارٍ تحميل القائمة…</div></section>';
  await loadHonor();
  const demo = S.demo && A.teacherCapable();
  const weeks = (demo ? demoWeeks(hg) : HON.weeks.filter(w => +w.g === +hg && w.published !== false)).sort((a, b) => b.from - a.from);
  const cur = weeks.find(w => w.id === sel) || weeks[0];
  const items = cur ? cur.items : [];
  main.innerHTML = `<section class="band hero" style="padding-bottom:0"><div class="wrap" style="grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr)">
    <div><span class="tag">لوحة الشرف</span><h1>متميزات <span class="g">الأسبوع</span></h1><p>نحتفي كل أسبوع بالطالبات اللاتي تقدّمن في التعلم: إتقاناً، وتحسّناً، ومثابرة، ومعالجة للأخطاء. التميز هنا تقدّم شخصي، وكل طالبة يمكن أن تكون في القائمة.</p>
     <div class="row" style="margin-top:14px"><div class="tabs" style="margin:0"><button data-g="11" class="${+hg === 11 ? 'on' : ''}">الحادي عشر</button><button data-g="12" class="${+hg === 12 ? 'on' : ''}">الثاني عشر</button></div>${weeks.length > 1 ? `<select id="wk" aria-label="الأسبوع" style="width:auto">${weeks.map(w => `<option value="${esc(w.id)}" ${cur && w.id === cur.id ? 'selected' : ''}>${esc(wkLabel(w))}</option>`).join('')}</select>` : ''}${t ? '<button class="btn p" id="mk">إعداد قائمة هذا الأسبوع</button>' : ''}</div></div>
    <div style="display:flex;justify-content:center"><svg viewBox="0 0 220 200" width="240" aria-hidden="true"><defs><linearGradient id="tro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#F2A93B"/></linearGradient><linearGradient id="tb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D5DFC"/><stop offset="1" stop-color="#4890E0"/></linearGradient></defs><circle cx="110" cy="96" r="86" fill="#fff" opacity=".6"/><path d="M70 40h80v34a40 40 0 0 1-80 0z" fill="url(#tro)"/><path d="M70 50H48c0 26 14 34 26 34M150 50h22c0 26-14 34-26 34" fill="none" stroke="#F2A93B" stroke-width="8" stroke-linecap="round"/><ellipse cx="96" cy="56" rx="10" ry="16" fill="#fff" opacity=".45"/><rect x="100" y="112" width="20" height="26" fill="#F2A93B"/><rect x="74" y="138" width="72" height="22" rx="8" fill="url(#tb)"/><path d="M110 58l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#fff"/><circle cx="40" cy="30" r="5" fill="#00C8E0"/><circle cx="186" cy="40" r="4" fill="#8B7DFF"/><circle cx="182" cy="150" r="6" fill="#FF8FB1"/></svg></div></div></section>
  <section class="band"><div class="wrap">
    ${demo ? '<p class="xs mut" style="margin:0 0 10px">وضع العرض.</p>' : ''}
    ${cur ? `<div class="secthead"><div><h2>${esc(D.GRADES[hg].name)}</h2><p class="mut">الأسبوع: ${esc(wkLabel(cur))}</p></div>${t ? `<div class="row"><button class="btn sm" id="pdf">طباعة لوحة الشرف</button>${cur.demo ? '' : '<button class="btn sm" id="ed">تعديل</button><button class="btn sm danger" id="dl">حذف</button>'}</div>` : ''}</div>
     <div class="grid auto" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${items.map((it, i) => `<div class="card" style="text-align:center;padding:26px 18px;position:relative;overflow:hidden"><div style="position:absolute;inset-inline-start:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:linear-gradient(135deg,${(CATS[it.cat] || CATS.star).c[0]}22,transparent)"></div>${icon(it.cat, 72)}<div class="pill" style="margin:12px 0 8px;background:${(CATS[it.cat] || CATS.star).c[0]}1f;color:${(CATS[it.cat] || CATS.star).c[0]};font-weight:700">${esc((CATS[it.cat] || CATS.star).t)}</div><h3 style="font-size:22px;margin:4px 0">${esc(it.name || displayName(it.code, cur.fmt))}</h3><div class="xs mut">${esc(it.cls || clsName(it.code))}</div>${it.note ? `<p class="sm" style="margin:10px 0 0">${esc(it.note)}</p>` : ''}${t ? `<button class="btn sm ghost" data-cert="${i}" style="margin-top:10px">شهادة تميّز</button>` : ''}</div>`).join('')}</div>`
    : `<div class="empty"><h3>لم تُنشر قائمة متميزات بعد.</h3>${t ? '<p>اضغطي «إعداد قائمة هذا الأسبوع»: ستجدين اقتراحات من نتائج الطالبات هذا الأسبوع، وتختارين من تُكرَّم.</p>' : '<p>ترقّبي قائمة هذا الأسبوع… قد تكونين فيها!</p>'}</div>`}
    <div class="grid g3" style="margin-top:26px">${Object.entries(CATS).filter(([k]) => k !== 'star').slice(0, 3).map(([k, c]) => `<div class="card flat row" style="flex-wrap:nowrap;gap:12px">${icon(k, 46)}<div><b>${c.t}</b><div class="xs mut">${c.d}</div></div></div>`).join('')}</div>
  </div></section>`;
  $$('[data-g]', main).forEach(b => b.onclick = () => { hg = +b.dataset.g; sel = null; R.honor(); });
  const wk = $('#wk', main); if (wk) wk.onchange = e => { sel = e.target.value; R.honor(); };
  const mk = $('#mk', main); if (mk) mk.onclick = () => editor(null);
  const ed = $('#ed', main); if (ed) ed.onclick = () => editor(cur);
  const dl = $('#dl', main); if (dl) dl.onclick = () => A.modal(`<h3>حذف قائمة الأسبوع؟</h3><div class="row"><button class="btn p" id="y">حذف</button><button class="btn ghost" id="n">إلغاء</button></div>`, b => { $('#n', b).onclick = A.closeModal; $('#y', b).onclick = async () => { HON.weeks = HON.weeks.filter(w => w.id !== cur.id); await saveHonor(); A.closeModal(); sel = null; R.honor(); }; });
  const pdf = $('#pdf', main); if (pdf) pdf.onclick = () => A.exportReport('متميزات-الأسبوع-' + hg, 'متميزات الأسبوع', `<div style="text-align:center"><h1 style="font-size:30px">متميزات الأسبوع</h1><p>${esc(D.GRADES[hg].name)} · ${esc(wkLabel(cur))}</p></div>${cur.demo ? '<p class="demo">بيانات توضيحية</p>' : ''}<table><tr><th>الطالبة</th><th>الشعبة</th><th>فئة التميز</th><th>السبب</th></tr>${items.map(it => `<tr><td><b>${esc(it.name || displayName(it.code, cur.fmt))}</b></td><td>${esc(it.cls || clsName(it.code))}</td><td>${esc((CATS[it.cat] || CATS.star).t)}</td><td>${esc(it.note || '')}</td></tr>`).join('')}</table>`);
  $$('[data-cert]', main).forEach(b => b.onclick = () => { const it = items[+b.dataset.cert]; const c = CATS[it.cat] || CATS.star; A.exportReport('شهادة-تميز-' + (it.name || it.code), 'شهادة تميّز', `<div style="border:6px double #6D5DFC;border-radius:18px;padding:44px;text-align:center;margin-top:30px"><div style="color:#6D5DFC;letter-spacing:2px;font-weight:bold">BIO ELITE</div><h1 style="font-size:36px;margin:12px 0;color:#4A43C9">شهادة تميّز</h1><p style="font-size:18px">تُمنح هذه الشهادة للطالبة</p><p style="font-size:30px;font-weight:bold;margin:8px 0">${esc(it.name || displayName(it.code, cur.fmt))}</p><p style="font-size:18px">لحصولها على لقب <b>«${esc(c.t)}»</b> ضمن متميزات الأسبوع</p>${it.note ? `<p>${esc(it.note)}</p>` : ''}<p>${esc(D.GRADES[hg].name)} · ${esc(wkLabel(cur))}</p>${cur.demo ? '<p class="demo">بيانات توضيحية</p>' : ''}<p style="margin-top:30px">معلمة المادة: أ. شيماء الشحي</p></div>`); });
};

function editor(existing) {
  const w = existing || Object.assign(weekOf(Date.now()), {});
  const wid = existing ? existing.id : w.id + '-' + hg;
  const sug = suggest(hg, w);
  let items = existing ? existing.items.map(x => Object.assign({}, x)) : [];
  let fmt = existing ? existing.fmt || 'first-last' : 'first-last';
  const students = (S.roster.students || []).filter(s => +s.grade === +hg);
  const draw = b => {
    b.innerHTML = `<h3>قائمة متميزات الأسبوع – ${esc(D.GRADES[hg].name)}</h3><p class="sm mut">الأسبوع: ${esc(wkLabel(w))}</p>
     <h4 style="margin-top:12px">اقتراحات من نتائج هذا الأسبوع</h4>${S.demo ? '<p class="xs mut">في وضع العرض تُحسب الاقتراحات من بيانات توضيحية.</p>' : ''}
     ${Object.entries(sug).map(([k, list]) => `<div style="margin:8px 0"><b class="sm">${esc(CATS[k].t)}</b> ${list.length ? list.map(([code, note]) => `<button class="btn sm" data-add="${esc(k)}|${esc(code)}|${esc(note)}" ${items.some(x => x.code === code && x.cat === k) ? 'disabled' : ''}>+ ${esc(displayName(code, fmt))} <span class="xs mut">(${esc(note)})</span></button>`).join(' ') : '<span class="xs mut">لا توجد طالبة تحقق الشرط هذا الأسبوع.</span>'}</div>`).join('')}
     <h4 style="margin-top:14px">إضافة يدوية</h4><div class="grid g3"><select id="hs" aria-label="الطالبة"><option value="">— الطالبة —</option>${students.map(s => `<option value="${esc(s.code)}">${esc(s.name || s.code)}</option>`).join('')}</select><select id="hc" aria-label="فئة التميز">${Object.entries(CATS).map(([k, c]) => `<option value="${k}">${esc(c.t)}</option>`).join('')}</select><input type="text" id="hn" maxlength="120" placeholder="سبب التميز (اختياري)"></div><button class="btn sm" id="ha" style="margin-top:8px">إضافة</button>
     <h4 style="margin-top:14px">القائمة (${items.length})</h4>${items.length ? items.map((it, i) => `<div class="row sm" style="margin:6px 0">${icon(it.cat, 30)}<b>${esc(displayName(it.code, fmt))}</b><span class="pill">${esc(CATS[it.cat].t)}</span><input type="text" data-note="${i}" value="${esc(it.note || '')}" maxlength="120" style="flex:1;min-height:36px"><button class="btn sm danger" data-rm="${i}">×</button></div>`).join('') : '<p class="xs mut">لم تُضف أي طالبة بعد.</p>'}
     <label class="f" style="margin-top:12px">طريقة عرض الاسم للطالبات<select id="hf"><option value="first-last" ${fmt === 'first-last' ? 'selected' : ''}>الاسم الأول واسم العائلة</option><option value="first" ${fmt === 'first' ? 'selected' : ''}>الاسم الأول فقط</option><option value="full" ${fmt === 'full' ? 'selected' : ''}>الاسم كاملاً</option></select></label>
     <p class="xs mut">تظهر القائمة لكل من يفتح المنصة. انشري الأسماء وفق سياسة المدرسة في نشر أسماء الطالبات.</p>
     <div class="row" style="margin-top:10px"><button class="btn p" id="pub" ${items.length ? '' : 'disabled'}>نشر القائمة</button><button class="btn ghost" id="cn">إلغاء</button></div>`;
    $$('[data-add]', b).forEach(x => x.onclick = () => { const [cat, code, note] = x.dataset.add.split('|'); items.push({code, cat, note}); draw(b); });
    $('#ha', b).onclick = () => { const code = $('#hs', b).value; if (!code) return A.toast('اختاري الطالبة.'); items.push({code, cat: $('#hc', b).value, note: $('#hn', b).value.trim()}); draw(b); };
    $$('[data-rm]', b).forEach(x => x.onclick = () => { items.splice(+x.dataset.rm, 1); draw(b); });
    $$('[data-note]', b).forEach(x => x.oninput = () => { items[+x.dataset.note].note = x.value; });
    $('#hf', b).onchange = e => { fmt = e.target.value; draw(b); };
    $('#cn', b).onclick = A.closeModal;
    $('#pub', b).onclick = async () => {
      if (S.demo) return A.toast('النشر متوقف في وضع العرض. أوقفي «وضع العرض» من لوحة المعلمة أولاً.');
      const rec = {id: wid, wk: w.id || existing.wk, from: w.from, to: w.to, g: hg, fmt, published: true, ts: Date.now(), items: items.map(it => ({code: it.code, cat: it.cat, note: it.note || '', name: displayName(it.code, fmt), cls: clsName(it.code)}))};
      HON.weeks = HON.weeks.filter(x => x.id !== wid).concat(rec).slice(-60);
      if (await saveHonor()) { A.toast('نُشرت قائمة متميزات الأسبوع.'); A.closeModal(); sel = wid; R.honor(); }
    };
  };
  A.modal('', draw);
}
})();

/* تشغيل */
STU.render();
APP.boot(STU.render);
