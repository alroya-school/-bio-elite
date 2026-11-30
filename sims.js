/* BIO ELITE — مختبر المحاكاة الافتراضي: تفاعلات حقيقية بعناصر SVG */
window.SIMS = (() => {
const A = window.APP, {esc, $, $$} = A;
const NS = 'http://www.w3.org/2000/svg';
const alive = el => el.isConnected;
const animal = (col) => `<g transform="translate(70 48)"><ellipse cx="0" cy="0" rx="30" ry="16" fill="${col}" fill-opacity=".7"/><circle cx="-34" cy="-10" r="11" fill="${col}" fill-opacity=".8"/><path d="M-20 12v14M-8 14v12M10 14v12M22 12v14" stroke="${col}" stroke-width="4" stroke-linecap="round"/></g>`;

/* إطار مشترك لكل تجربة */
function frame(el, sim) {
  el.innerHTML = `<div class="sim">
   <div><div class="stage" id="stg"></div><div class="row xs mut" style="margin-top:6px">${esc(sim.note || 'نموذج تعليمي مبسّط للتوضيح؛ القيم الرقمية تقريبية وليست قياسات حقيقية.')}</div></div>
   <div class="grid" style="gap:12px">
    <div class="card"><h4>خطوات التجربة</h4><ol class="steps" id="stp">${sim.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
    <div class="card"><div id="ctl" class="ctrl"></div></div>
    <div class="card info" id="inf"><span class="mut sm">اضغطي على أجزاء الرسم لقراءة المعلومات التفسيرية.</span></div>
   </div></div><div id="sq" style="margin-top:18px"></div>`;
  const st = {done: new Set()};
  const mark = () => $$('#stp li', el).forEach((li, i) => { li.className = st.done.has(i) ? 'done' : (i === Math.min(...[...Array(sim.steps.length).keys()].filter(k => !st.done.has(k)), 99) ? 'cur' : ''); });
  mark();
  const ctx = {
    el, stage: $('#stg', el), ctrl: $('#ctl', el),
    info: h => { $('#inf', el).innerHTML = h; },
    step: i => { if (st.done.has(i)) return; st.done.add(i); mark(); if (st.done.size === sim.steps.length) showQs(); },
    has: i => st.done.has(i)
  };
  function showQs() {
    const box = $('#sq', el);
    box.innerHTML = `<h3>أسئلة مرتبطة بالتجربة</h3><p class="mut sm">أجيبي لتثبيت ما لاحظتِه، وستحصلين على تغذية راجعة فورية.</p><div id="sqi"></div>`;
    let n = 0;
    sim.qs.forEach(q => { const d = document.createElement('div'); $('#sqi', box).appendChild(d); A.mountQ(d, q, {mode: 'practice', ctx: 'مختبر', onDone: () => { n++; if (n === sim.qs.length) { A.simDone(sim.id, sim.t); box.insertAdjacentHTML('beforeend', '<div class="callout em">أحسنتِ! اكتملت التجربة وأُضيفت نقاطها إلى لوحة إنجازاتك.</div>'); } }}); });
    box.scrollIntoView({behavior: 'smooth', block: 'start'});
  }
  sim.build(ctx);
}
const svg = (vb, inner) => `<svg viewBox="${vb}" role="img" aria-label="رسم تفاعلي للتجربة" style="direction:ltr">${inner}</svg>`;
const hot = (id, inner, label) => `<g class="hot" data-h="${id}" tabindex="0" role="button" aria-label="${esc(label)}">${inner}</g>`;
function hots(ctx, map, onHit) {
  const fire = g => { $$('.hot', ctx.stage).forEach(x => x.classList.remove('on')); g.classList.add('on'); const k = g.dataset.h; if (map[k]) ctx.info(`<h4>${esc(map[k][0])}</h4><p class="sm">${esc(map[k][1])}</p>`); onHit && onHit(k); };
  ctx.stage.onclick = e => { const g = e.target.closest('.hot'); if (g) fire(g); };
  ctx.stage.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.hot')) { e.preventDefault(); fire(e.target.closest('.hot')); } };
}
const Q = (id, l, q, o, a, x, sk = 'exp', lv = 3) => ({id, l, lv, sk, err: sk === 'graph' ? 'graph' : 'exp', src: 'bio', type: 'mcq', q, o, a, x, sim: 1});

const LIST = [
/* 1 ─ آلية عمل الهرمونات */
{id: 'hormone', g: 11, l: 'l11a1', t: 'كيف يعمل الهرمون؟', d: 'وجّهي هرموناً ستيرويدياً وآخر بروتينياً إلى الخلية المستهدفة وتتبّعي مساره.',
 steps: ['اختاري نوع الهرمون وأطلقيه في الدم', 'اضغطي على موقع ارتباطه الصحيح', 'أكملي المسار حتى تظهر الاستجابة', 'كرّري التجربة مع النوع الآخر'],
 qs: [Q('sim-h1', 'l11a1', 'في المحاكاة، لماذا لم يستطع الأنسولين الارتباط بالمستقبِل داخل الخلية؟', ['لأنه لا يذوب في الدهون فلا يعبر الغشاء البلازمي', 'لأنه أكبر من النواة', 'لأنه هرمون ستيرويدي', 'لأن الخلية لا تملك غشاء'], 0, 'الأنسولين هرمون أحماض أمينية؛ يرتبط بمستقبل على الغشاء وينشّط إنزيماً.'),
      Q('sim-h2', 'l11a1', 'ما النتيجة النهائية لارتباط الإستروجين بمستقبله؟', ['تنشيط إنزيم على الغشاء فقط', 'ارتباط المعقّد بـ DNA وبناء بروتين', 'خروج الهرمون من الخلية دون أثر', 'تحلّل الغشاء البلازمي'], 1, 'المعقّد (هرمون–مستقبل) يرتبط بـ DNA فيُطلق عمل جينات محددة لبناء البروتين.', 'infer')],
 build(ctx) {
  let H = null, phase = 0, tried = new Set();
  const base = `<rect width="600" height="380" fill="none"/><path d="M0 40 H600" stroke="#d2475a" stroke-width="26" opacity=".12"/><text x="12" y="30" font-size="13" fill="#d2475a">مجرى الدم</text>
   <ellipse cx="320" cy="225" rx="230" ry="135" fill="#4890E0" fill-opacity=".08" stroke="#4890E0" stroke-width="6" stroke-dasharray="2 5"/>
      ${hot('mem', `<path d="M120 150 Q 140 110 190 98" fill="none" stroke="transparent" stroke-width="22"/>`, 'الغشاء البلازمي')}
   ${hot('rm', `<g><rect x="300" y="78" width="40" height="26" rx="6" fill="#F2A93B" stroke="#B97A12" stroke-width="1"/><text x="320" y="96" font-size="11" text-anchor="middle">مستقبِل</text></g>`, 'مستقبِل على الغشاء')}
   ${hot('ri', `<g><circle cx="230" cy="230" r="20" fill="#B57BD6" fill-opacity=".85" stroke="#5a3fa0"/><text x="230" y="234" font-size="10" text-anchor="middle" fill="#fff">مستقبِل</text></g>`, 'مستقبِل داخل الخلية')}
   ${hot('nuc', `<g><circle cx="410" cy="250" r="62" fill="#4A43C9" fill-opacity=".12" stroke="#4A43C9" stroke-width="2"/><path d="M372 240 q10 -20 20 0 t20 0 t20 0 t20 0" stroke="#6D5DFC" stroke-width="3" fill="none"/><path d="M372 258 q10 20 20 0 t20 0 t20 0 t20 0" stroke="#4890E0" stroke-width="3" fill="none"/><text x="410" y="300" font-size="12" text-anchor="middle">النواة (DNA)</text></g>`, 'النواة')}
   ${hot('enz', `<g><rect x="295" y="140" width="52" height="26" rx="13" fill="#8B7DFF" fill-opacity=".85"/><text x="321" y="157" font-size="11" text-anchor="middle" fill="#fff">إنزيم</text></g>`, 'إنزيم داخل الخلية')}
   <g id="hm"></g><g id="out"></g>`;
  ctx.stage.innerHTML = svg('0 0 600 380', base);
  const hm = $('#hm', ctx.stage), out = $('#out', ctx.stage);
  const dot = (x, y) => { hm.innerHTML = `<g style="transition:transform .9s" transform="translate(${x} ${y})"><circle r="11" fill="${H === 'st' ? '#F2A93B' : '#d2475a'}" stroke="#fff" stroke-width="2"/><text y="4" font-size="9" text-anchor="middle" fill="#fff">${H === 'st' ? 'E' : 'I'}</text></g>`; };
  const move = (x, y) => { const g = hm.firstChild; if (g) g.setAttribute('transform', `translate(${x} ${y})`); };
  ctx.ctrl.innerHTML = `<b>نوع الهرمون</b><div class="row"><button class="btn sm" data-k="st">إستروجين (ستيرويدي)</button><button class="btn sm" data-k="aa">أنسولين (أحماض أمينية)</button></div><button class="btn p" id="rel" disabled>أطلقي الهرمون في الدم</button><div class="sm mut" id="hint">اختاري هرموناً أولاً.</div>`;
  const hint = t => { $('#hint', ctx.ctrl).textContent = t; };
  ctx.ctrl.onclick = e => {
   const b = e.target.closest('button'); if (!b) return;
   if (b.dataset.k) { H = b.dataset.k; phase = 0; out.innerHTML = ''; $$('[data-k]', ctx.ctrl).forEach(x => x.classList.toggle('p', x === b)); $('#rel', ctx.ctrl).disabled = false; dot(40, 40); hint('اضغطي «أطلقي الهرمون».'); }
   if (b.id === 'rel' && H) { phase = 1; move(320, 40); ctx.step(0); hint('أين سيرتبط الهرمون؟ اضغطي على موقع الارتباط الصحيح في الخلية.'); }
  };
  hots(ctx, {mem: ['الغشاء البلازمي', 'طبقة من الدهون الفوسفورية؛ تعبرها المواد الذائبة في الدهون فقط.'], rm: ['مستقبِل غشائي', 'ترتبط به هرمونات الأحماض الأمينية مثل الأنسولين وهرمون النمو.'], ri: ['مستقبِل داخلي', 'ترتبط به الهرمونات الستيرويدية بعد عبورها الغشاء.'], nuc: ['النواة', 'يرتبط معقّد الهرمون الستيرويدي–المستقبِل بـ DNA فيها فيطلق عمل جينات محددة.'], enz: ['إنزيم', 'ينشّطه المستقبِل الغشائي فيبدأ مساراً كيميائياً حيوياً.']}, k => {
   if (!H || phase === 0) return;
   if (phase === 1) {
    const right = H === 'st' ? 'ri' : 'rm';
    if (k === right) { phase = 2; move(H === 'st' ? 230 : 320, H === 'st' ? 205 : 70); ctx.step(1); hint(H === 'st' ? 'عبر الهرمون الغشاء وارتبط بالمستقبِل. الآن اضغطي على المكان الذي يتجه إليه المعقّد.' : 'ارتبط الأنسولين بالمستقبِل على الغشاء. ماذا ينشّط المستقبِل؟ اضغطي عليه.'); }
    else if (k === 'ri' || k === 'rm') { ctx.info(`<div class="fb no"><b>ليس هنا.</b> ${H === 'st' ? 'الإستروجين يذوب في الدهون فيعبر الغشاء، ومستقبله داخل الخلية.' : 'الأنسولين لا يذوب في الدهون فلا يعبر الغشاء؛ مستقبله على سطح الغشاء.'}</div>`); }
   } else if (phase === 2) {
    const right = H === 'st' ? 'nuc' : 'enz';
    if (k === right) {
     phase = 3; tried.add(H);
     if (H === 'st') { move(410, 250); out.innerHTML = `<g><rect x="460" y="320" width="120" height="30" rx="8" fill="#6D5DFC"/><text x="520" y="340" font-size="12" text-anchor="middle" fill="#fff">بناء بروتين ✓</text></g>`; }
     else { out.innerHTML = `<path d="M321 166 V 200 H 250 V 300" stroke="#8B7DFF" stroke-width="3" fill="none"/><circle cx="321" cy="200" r="5" fill="#8B7DFF"/><circle cx="250" cy="250" r="5" fill="#8B7DFF"/><rect x="190" y="300" width="130" height="30" rx="8" fill="#6D5DFC"/><text x="255" y="320" font-size="12" text-anchor="middle" fill="#fff">استجابة: امتصاص الجلوكوز ✓</text>`; }
     ctx.step(2); if (tried.size === 2) ctx.step(3);
     hint(tried.size === 2 ? 'أنهيتِ المسارين. قارني بينهما ثم أجيبي عن الأسئلة.' : 'ممتاز! جرّبي الآن الهرمون الآخر.');
    } else ctx.info(`<div class="fb no"><b>ليست الخطوة التالية.</b> ${H === 'st' ? 'المعقّد يتجه إلى المكان الذي يوجد فيه DNA.' : 'المستقبِل الغشائي ينشّط جزيئاً داخل الخلية يبدأ المسار.'}</div>`);
   }
  });
 }},
/* 2 ─ تنظيم الجلوكوز */
{id: 'glucose', g: 11, l: 'l11a2', t: 'مختبر سكر الدم', d: 'غذّي الجسم أو حرّكيه، وراقبي الأنسولين والجلوكاجون وهما يعيدان الجلوكوز إلى النطاق الطبيعي.',
 steps: ['شغّلي المحاكاة ثم أضيفي وجبة وراقبي الأنسولين', 'أضيفي تمريناً رياضياً وراقبي الجلوكاجون', 'فعّلي حالة «لا يُنتج أنسولين» وأضيفي وجبة', 'فعّلي حالة «الخلايا غير حساسة للأنسولين» وقارني'],
 qs: [Q('sim-g1', 'l11a2', 'في المحاكاة، ماذا حدث بعد الوجبة في الجسم السليم؟', ['ارتفع الجلوكوز فأُفرز الأنسولين فعاد الجلوكوز إلى النطاق الطبيعي', 'ارتفع الجلوكاجون فارتفع الجلوكوز أكثر', 'لم يتغير الجلوكوز إطلاقاً', 'انخفض الأنسولين فانخفض الجلوكوز'], 0, 'حلقة تغذية راجعة سلبية: الانحراف (ارتفاع الجلوكوز) يطلق استجابة تعاكسه.', 'graph'),
      Q('sim-g2', 'l11a2', 'لماذا بقي الجلوكوز مرتفعاً في حالة «الخلايا غير حساسة للأنسولين» رغم ارتفاع الأنسولين؟', ['لأن البنكرياس توقف عن العمل', 'لأن الخلايا لا تستجيب للأنسولين كما في النوع الثاني من السكري', 'لأن الجلوكاجون اختفى', 'لأن الكبد خزّن كل الجلوكوز'], 1, 'هذه صورة النوع الثاني: الأنسولين موجود لكن الخلايا غير حساسة له.', 'infer', 4)],
 build(ctx) {
  let G = 90, I = 5, Gl = 5, food = 0, ex = 0, t1 = false, t2 = false, run = false, hist = [], tick = 0, fedSeen = false;
  ctx.stage.innerHTML = `<div style="padding:14px"><div class="row" style="justify-content:space-between"><b>الجلوكوز في الدم</b><span class="legend"><span><i style="background:#6D5DFC"></i>الجلوكوز</span><span><i style="background:#d2475a"></i>الأنسولين</span><span><i style="background:#3D7BD9"></i>الجلوكاجون</span></span></div><div id="gch" style="min-height:230px"></div><div class="grid g3" style="margin-top:10px">${hot('pan', '<div class="card flat" style="padding:10px;cursor:pointer"><b>البنكرياس</b><div class="xs mut">اضغطي للمعلومة</div></div>', 'البنكرياس')}${hot('liv', '<div class="card flat" style="padding:10px;cursor:pointer"><b>الكبد</b><div class="xs mut">اضغطي للمعلومة</div></div>', 'الكبد')}${hot('mus', '<div class="card flat" style="padding:10px;cursor:pointer"><b>العضلات</b><div class="xs mut">اضغطي للمعلومة</div></div>', 'العضلات')}</div></div>`;
  hots(ctx, {pan: ['البنكرياس', 'يفرز الأنسولين عند ارتفاع الجلوكوز والجلوكاجون عند انخفاضه.'], liv: ['الكبد', 'يخزّن الجلوكوز على شكل جلايكوجين بفعل الأنسولين، ويحلّله إلى جلوكوز بفعل الجلوكاجون.'], mus: ['العضلات', 'تستهلك الجلوكوز أثناء التمرين وتخزّن جزءاً منه جلايكوجيناً.']});
  ctx.ctrl.innerHTML = `<div class="meter"><span>الجلوكوز</span><b id="mG">90 mg/dL</b></div><div class="meter"><span>الأنسولين</span><b id="mI">—</b></div><div class="meter"><span>الجلوكاجون</span><b id="mL">—</b></div>
   <div class="row"><button class="btn p" id="go">تشغيل</button><button class="btn" id="meal">وجبة</button><button class="btn" id="exr">تمرين</button><button class="btn ghost sm" id="rst">إعادة</button></div>
   <label class="row sm"><input type="checkbox" id="c1"> لا يُنتج البنكرياس أنسولين</label><label class="row sm"><input type="checkbox" id="c2"> الخلايا غير حساسة للأنسولين</label><div class="sm mut" id="st">اضغطي «تشغيل».</div>`;
  const chart = $('#gch', ctx.stage);
  const draw = () => { const last = hist.slice(-40); A.lineChart(chart, [{v: last.map(h => h[0]), c: '#6D5DFC'}, {v: last.map(h => h[1] * 6), c: '#d2475a', dash: 1}, {v: last.map(h => h[2] * 6), c: '#3D7BD9', dash: 1}], {max: 260, labels: last.map((_, i) => i % 5 ? '' : String(i))}); };
  const loop = () => {
   if (!alive(ctx.el)) return clearInterval(iv);
   if (!run) return;
   tick++;
   const absorb = food > 0 ? Math.min(food, 9) : 0; food -= absorb;
   const use = ex > 0 ? 4 : 0; if (ex > 0) ex--;
   I = t1 ? 0.3 : Math.max(0.5, I * 0.7 + Math.max(0, G - 100) * 0.12);
   Gl = Math.max(0.5, Gl * 0.7 + Math.max(0, 85 - G) * 0.25);
   const sens = t2 ? 0.25 : 1;
   G = Math.max(40, Math.min(300, G + absorb - use - I * 0.6 * sens + Gl * 0.5 - (G - 90) * 0.02));
   hist.push([Math.round(G), I, Gl]);
   $('#mG', ctx.ctrl).textContent = Math.round(G) + ' mg/dL'; $('#mI', ctx.ctrl).textContent = I.toFixed(1); $('#mL', ctx.ctrl).textContent = Gl.toFixed(1);
   $('#st', ctx.ctrl).textContent = G > 140 ? 'الجلوكوز مرتفع ← يزداد إفراز الأنسولين' + (t1 ? ' (لكن البنكرياس لا يُنتجه!)' : '') : G < 75 ? 'الجلوكوز منخفض ← يزداد إفراز الجلوكاجون' : 'الجلوكوز في النطاق الطبيعي';
   if (fedSeen && !t1 && !t2 && I > 4) ctx.step(0);
   if (ex === 0 && hist.length && use === 0 && ctx._ex && Gl > 3) ctx.step(1);
   if (t1 && G > 180) ctx.step(2);
   if (t2 && G > 160 && I > 5) ctx.step(3);
   draw();
  };
  const iv = setInterval(loop, 450);
  draw();
  ctx.ctrl.onclick = e => {
   const id = e.target.id;
   if (id === 'go') { run = !run; e.target.textContent = run ? 'إيقاف مؤقت' : 'تشغيل'; }
   if (id === 'meal') { food += 70; fedSeen = true; if (!run) $('#go', ctx.ctrl).click(); }
   if (id === 'exr') { ex += 12; ctx._ex = 1; if (!run) $('#go', ctx.ctrl).click(); }
   if (id === 'rst') { G = 90; I = 5; Gl = 5; food = 0; ex = 0; hist = []; draw(); }
  };
  ctx.ctrl.onchange = e => { if (e.target.id === 'c1') t1 = e.target.checked; if (e.target.id === 'c2') t2 = e.target.checked; };
 }},
/* 3 ─ ADH */
{id: 'adh', g: 11, l: 'l11a3', t: 'الكلية و ADH', d: 'غيّري كمية الماء في الجسم وراقبي إفراز ADH وتركيز البول.',
 steps: ['اجعلي الجسم يفقد الماء (تعرّق شديد)', 'راقبي إفراز ADH وحجم البول', 'اشربي كمية كبيرة من الماء', 'اضغطي على تحت المهاد والغدة النخامية والكلية'],
 qs: [Q('sim-a1', 'l11a3', 'ماذا حدث للبول عند الجفاف في المحاكاة؟', ['أصبح قليلاً ومركّزاً لزيادة ADH', 'أصبح كثيراً ومخففاً', 'لم يتغير', 'توقف إنتاج ADH'], 0, 'ADH يزيد إعادة امتصاص الماء في الأنيبيبات الجامعة.', 'exp', 2),
      Q('sim-a2', 'l11a3', 'أيّ تركيب أنتج ADH في المحاكاة؟', ['الكلية', 'تحت المهاد', 'البنكرياس', 'الكبد'], 1, 'تحت المهاد ينتجه، والنخامية تخزّنه وتطلقه.', 'terms', 1)],
 build(ctx) {
  let W = 60, seen = new Set(), dried = false;
  const render = () => {
   const adh = Math.max(0, Math.min(10, (60 - W) / 3 + 3)), vol = Math.max(8, Math.min(90, (W - 30) * 1.6)), col = W < 50 ? '#d99a1c' : W < 62 ? '#e9c84a' : '#f3eaa3';
   ctx.stage.innerHTML = svg('0 0 600 380', `
    ${hot('hyp', `<g><ellipse cx="150" cy="80" rx="90" ry="55" fill="#B57BD6" fill-opacity=".15" stroke="#B57BD6"/><text x="150" y="70" text-anchor="middle" font-size="13">الدماغ</text><circle cx="150" cy="95" r="16" fill="#B57BD6"/><text x="150" y="99" font-size="9" fill="#fff" text-anchor="middle">تحت المهاد</text></g>`, 'تحت المهاد')}
    ${hot('pit', `<g><circle cx="150" cy="150" r="13" fill="#4A43C9"/><text x="175" y="154" font-size="11">النخامية</text></g>`, 'الغدة النخامية')}
    <line x1="150" y1="111" x2="150" y2="137" stroke="#B57BD6" stroke-width="3"/>
    <path d="M150 165 C150 230 300 200 360 220" stroke="#d2475a" stroke-width="10" fill="none" opacity=".25"/>
    ${Array.from({length: Math.round(adh)}, (_, i) => `<circle cx="${170 + i * 18}" cy="${200 + Math.sin(i) * 8}" r="5" fill="#d2475a"><animate attributeName="cx" values="${170 + i * 18};${190 + i * 18};${170 + i * 18}" dur="2s" repeatCount="indefinite"/></circle>`).join('')}
    <text x="260" y="182" font-size="12" fill="#d2475a">ADH في الدم: ${adh.toFixed(1)}</text>
    ${hot('kid', `<g><path d="M400 170 C 360 170 350 250 395 280 C 430 300 450 260 430 235 C 420 220 445 200 430 180 C 422 172 410 170 400 170Z" fill="#c45a4a" fill-opacity=".8"/><text x="400" y="315" text-anchor="middle" font-size="12">الكلية</text></g>`, 'الكلية')}
    <g><rect x="490" y="200" width="70" height="110" rx="8" fill="none" stroke="currentColor" style="color:var(--mut)"/><rect x="492" y="${308 - vol}" width="66" height="${vol}" rx="6" fill="${col}"/><text x="525" y="330" text-anchor="middle" font-size="12">البول</text></g>
    <g><text x="40" y="250" font-size="13">ماء الجسم</text><rect x="40" y="260" width="140" height="14" rx="7" fill="#4890E0" fill-opacity=".15"/><rect x="40" y="260" width="${Math.max(4, (W - 30) / 60 * 140)}" height="14" rx="7" fill="#4890E0"/></g>`);
   $('#wv', ctx.ctrl).textContent = W < 50 ? 'جفاف' : W > 70 ? 'زيادة ماء' : 'طبيعي';
  };
  ctx.ctrl.innerHTML = `<div class="meter"><span>حالة الماء</span><b id="wv"></b></div><div class="row"><button class="btn" id="sw">تعرّق شديد</button><button class="btn p" id="dr">اشربي ماءً</button><button class="btn ghost sm" id="nr">طبيعي</button></div>`;
  render();
  ctx.ctrl.onclick = e => {
   if (e.target.id === 'sw') { W = Math.max(30, W - 12); if (W < 50) { ctx.step(0); dried = true; setTimeout(() => ctx.step(1), 600); } }
   if (e.target.id === 'dr') { W = Math.min(90, W + 14); if (dried && W > 70) ctx.step(2); }
   if (e.target.id === 'nr') W = 60;
   if (e.target.closest('button')) render();
  };
  hots(ctx, {hyp: ['تحت المهاد', 'يستشعر انخفاض الماء في الدم وينتج ADH الذي ينتقل عبر المحاور العصبية إلى النخامية.'], pit: ['الغدة النخامية', 'تخزّن ADH وتطلقه في الدم.'], kid: ['الكلية', 'يؤثر ADH في الأنيبيبات الجامعة فيزيد إعادة امتصاص الماء.']}, k => { seen.add(k); if (seen.size === 3) ctx.step(3); });
 }},
/* 4 ─ مختبر الإنزيم */
{id: 'enzyme', g: 11, l: 'l11b3', t: 'مختبر نشاط الإنزيم', d: 'طابقي المادة المتفاعلة مع الموقع النشط، ثم قيسي سرعة تفاعل الأميليز عند درجات حرارة مختلفة.',
 steps: ['اختاري المادة المتفاعلة التي تناسب الموقع النشط', 'غيّري درجة الحرارة وسجّلي 5 قياسات على الأقل', 'حددي درجة الحرارة المثلى من الجدول', 'غيّري pH وسجّلي قياسين إضافيين'],
 note: 'نموذج تعليمي مبسّط لإنزيم بشري (قمة النشاط قرب 37°C و pH 7)؛ القيم توضيحية.',
 qs: [Q('sim-e1', 'l11b3', 'بحسب القياسات التي سجّلتِها، عند أيّ درجة حرارة كان نشاط الإنزيم أعلى؟', ['قرب 5°C', 'قرب 37°C', 'قرب 70°C', 'كان متساوياً'], 1, 'معظم إنزيمات الإنسان في أقصى نشاطها عند حوالي 37°C.', 'graph'),
      Q('sim-e2', 'l11b3', 'في هذه التجربة، ما المتغير المستقل في الخطوة الثانية؟', ['سرعة التفاعل', 'درجة الحرارة', 'نوع الإنزيم', 'كمية الماء'], 1, 'المتغير المستقل هو الذي تغيّرينه (الحرارة)، والتابع هو ما تقيسينه (السرعة).', 'exp', 2)],
 build(ctx) {
  let T = 25, pH = 7, rows = [], fit = false, phRows = 0;
  const rate = (t, p) => { const ft = t <= 37 ? Math.exp(-(((t - 37) / 14) ** 2)) : Math.exp(-(((t - 37) / 9) ** 2)); const fp = Math.exp(-(((p - 7) / 1.6) ** 2)); return Math.round(100 * ft * fp); };
  const shapes = {a: 'M0 0 L20 -14 L40 0 Z', b: 'M0 0 h40 v-14 h-40 Z', c: 'M0 0 a20 14 0 0 1 40 0 Z'};
  const draw = () => {
   const r = rate(T, pH);
   ctx.stage.innerHTML = svg('0 0 600 380', `
    <text x="20" y="28" font-size="14" font-weight="600">١) التطابق مع الموقع النشط</text>
    <g transform="translate(60 60)"><path d="M0 70 L0 20 Q0 0 20 0 L60 0 L80 -14 L100 0 L140 0 Q160 0 160 20 L160 70 Z" fill="#8B7DFF"/><text x="80" y="45" text-anchor="middle" font-size="12" fill="#fff">إنزيم الأميليز</text>${fit ? `<path d="${shapes.a}" transform="translate(60 0)" fill="#F2A93B" stroke="#B97A12"/>` : ''}</g>
    ${['a', 'b', 'c'].map((k, i) => hot('s' + k, `<g transform="translate(${290 + i * 90} 70)"><rect x="-8" y="-28" width="56" height="40" fill="transparent"/><path d="${shapes[k]}" fill="#F2A93B" stroke="#B97A12"/></g>`, 'مادة متفاعلة ' + (i + 1))).join('')}
    <text x="20" y="190" font-size="14" font-weight="600">٢) أنبوب التفاعل (نشا + أميليز)</text>
    <g transform="translate(60 205)"><rect x="0" y="0" width="60" height="150" rx="28" fill="none" stroke="currentColor" style="color:var(--mut)" stroke-width="2"/><rect x="4" y="${150 - 140 * (1 - r / 130)}" width="52" height="${140 * (1 - r / 130)}" rx="24" fill="#3D7BD9" fill-opacity="${0.15 + 0.6 * (1 - r / 100)}"/>${Array.from({length: Math.round(r / 12)}, (_, i) => `<circle cx="${15 + (i * 13) % 34}" cy="140" r="3" fill="#fff"><animate attributeName="cy" values="140;20" dur="${1.2 + (i % 3) * .4}s" repeatCount="indefinite"/></circle>`).join('')}</g>
    <text x="150" y="250" font-size="13">درجة الحرارة: ${T}°C</text><text x="150" y="275" font-size="13">pH: ${pH}</text>
    <text x="150" y="310" font-size="16" font-weight="700" fill="#6D5DFC">سرعة التفاعل: ${r}%</text>
    <g transform="translate(330 200)"><text font-size="12" y="-6">القياسات المسجّلة</text>${rows.slice(-9).map((x, i) => `<text y="${14 + i * 18}" font-size="12">T=${x[0]}°C  pH=${x[1]}  ←  ${x[2]}%</text>`).join('')}</g>`);
  };
  ctx.ctrl.innerHTML = `<label class="f">درجة الحرارة: <span id="tv">25°C</span><input type="range" id="tr" min="0" max="80" step="1" value="25"></label><label class="f">الرقم الهيدروجيني pH: <span id="pv">7</span><input type="range" id="pr" min="2" max="12" step="0.5" value="7"></label><button class="btn p" id="rec">سجّلي القياس</button><button class="btn sm ghost" id="opt">حدّدي الحرارة المثلى من قياساتي</button>`;
  hots(ctx, {sa: ['مادة متفاعلة مطابقة', 'شكلها يكمّل شكل الموقع النشط مثل قطع الأحجية.'], sb: ['شكل غير مطابق', 'لا يكمّل الموقع النشط فلا يرتبط بالإنزيم.'], sc: ['شكل غير مطابق', 'معظم الإنزيمات تختص بتفاعل واحد.']}, k => { if (k === 'sa') { fit = true; ctx.step(0); draw(); } });
  ctx.ctrl.oninput = e => { if (e.target.id === 'tr') { T = +e.target.value; $('#tv', ctx.ctrl).textContent = T + '°C'; } if (e.target.id === 'pr') { pH = +e.target.value; $('#pv', ctx.ctrl).textContent = pH; } draw(); };
  ctx.ctrl.onclick = e => {
   if (e.target.id === 'rec') { if (!fit) return ctx.info('<div class="fb no">ابدئي بمطابقة المادة المتفاعلة مع الموقع النشط.</div>'); rows.push([T, pH, rate(T, pH)]); if (pH !== 7) phRows++; const temps = new Set(rows.filter(r => r[1] === 7).map(r => r[0])); if (temps.size >= 5) ctx.step(1); if (phRows >= 2) ctx.step(3); draw(); }
   if (e.target.id === 'opt') { const r7 = rows.filter(r => r[1] === 7); if (r7.length < 5) return ctx.info('<div class="fb no">سجّلي 5 قياسات على الأقل عند pH = 7.</div>'); const best = r7.reduce((a, b) => b[2] > a[2] ? b : a); ctx.info(`<h4>من قياساتك</h4><p class="sm">أعلى سرعة سجّلتِها: ${best[2]}% عند ${best[0]}°C. ${Math.abs(best[0] - 37) <= 6 ? 'قريبة من 37°C، درجة حرارة جسم الإنسان.' : 'جرّبي قياسات أقرب إلى 37°C لتتأكدي.'}</p>`); ctx.step(2); }
  };
  draw();
 }},
/* 5 ─ بنّاء الجزيئات */
{id: 'builder', g: 11, l: 'l11c3', t: 'بنّاء النيوكليوتيد والجزيئات الضخمة', d: 'ركّبي نيوكليوتيداً من أجزائه الصحيحة، ثم صنّفي الجزيئات إلى مجموعاتها.',
 steps: ['اختاري الأجزاء الثلاثة الصحيحة للنيوكليوتيد', 'حددي هل النيوكليوتيد في DNA أم RNA', 'صنّفي 6 جزيئات إلى مجموعاتها الصحيحة'],
 qs: [Q('sim-b1', 'l11c3', 'أيّ الأجزاء التالية رفضتها المحاكاة لأنها ليست من النيوكليوتيد؟', ['الفوسفات', 'السكر', 'الحمض الأميني', 'القاعدة النيتروجينية'], 2, 'الحمض الأميني وحدة بناء البروتين لا الحمض النووي.', 'terms', 2),
      Q('sim-b2', 'l11c3', 'نيوكليوتيد سكره ريبوز. إلى أيّ حمض نووي ينتمي؟', ['DNA', 'RNA', 'ATP فقط', 'البروتين'], 1, 'DNA سكره ريبوز منقوص الأكسجين، و RNA سكره ريبوز.', 'terms', 2)],
 build(ctx) {
  const parts = [['p', 'فوسفات', '#F2A93B', 1], ['s', 'سكر ريبوز', '#4890E0', 1], ['b', 'قاعدة نيتروجينية', '#3D7BD9', 1], ['n', 'نترات', '#999', 0], ['aa', 'حمض أميني', '#d2475a', 0], ['g', 'جلوكوز', '#B57BD6', 0]];
  const mols = [['الجلايكوجين', 'كربوهيدرات'], ['الهيموجلوبين', 'بروتينات'], ['DNA', 'أحماض نووية'], ['شمع النحل', 'دهون'], ['السيليلوز', 'كربوهيدرات'], ['الدهون الفوسفورية', 'دهون']];
  const groups = ['كربوهيدرات', 'دهون', 'بروتينات', 'أحماض نووية'];
  let got = new Set(), typed = false, mi = 0, sorted = 0;
  const draw = () => {
   ctx.stage.innerHTML = svg('0 0 600 380', `<text x="20" y="28" font-size="14" font-weight="600">لوحة الأجزاء — اضغطي لإضافة جزء</text>
    ${parts.map((p, i) => hot('p_' + p[0], `<g transform="translate(${20 + (i % 3) * 190} ${45 + Math.floor(i / 3) * 52})"><rect width="175" height="40" rx="12" fill="${p[2]}" fill-opacity="${got.has(p[0]) ? .25 : .9}"/><text x="87" y="25" text-anchor="middle" font-size="13" fill="${got.has(p[0]) ? 'currentColor' : '#fff'}">${p[1]}</text></g>`, p[1])).join('')}
    <text x="20" y="180" font-size="14" font-weight="600">النيوكليوتيد</text>
    <g transform="translate(150 230)">${got.has('p') ? '<circle cx="0" cy="0" r="26" fill="#F2A93B"/><text y="4" text-anchor="middle" font-size="11">فوسفات</text>' : '<circle r="26" fill="none" stroke="#F2A93B" stroke-dasharray="4"/>'}<line x1="26" y1="0" x2="62" y2="0" stroke="currentColor"/>${got.has('s') ? '<polygon points="62,-28 112,-28 128,10 87,36 46,10" fill="#4890E0"/><text x="87" y="6" text-anchor="middle" font-size="11" fill="#fff">سكر</text>' : '<polygon points="62,-28 112,-28 128,10 87,36 46,10" fill="none" stroke="#4890E0" stroke-dasharray="4"/>'}<line x1="128" y1="10" x2="170" y2="10" stroke="currentColor"/>${got.has('b') ? '<rect x="170" y="-14" width="90" height="48" rx="8" fill="#3D7BD9"/><text x="215" y="14" text-anchor="middle" font-size="11" fill="#fff">قاعدة</text>' : '<rect x="170" y="-14" width="90" height="48" rx="8" fill="none" stroke="#3D7BD9" stroke-dasharray="4"/>'}</g>
    ${got.size === 3 && typed ? `<text x="20" y="320" font-size="14" font-weight="600">٣) التصنيف: إلى أي مجموعة ينتمي «${mi < mols.length ? mols[mi][0] : '—'}»؟</text><text x="20" y="345" font-size="12">صُنّف ${sorted} من ${mols.length}</text>` : ''}`);
  };
  const ctrl = () => {
   if (got.size < 3) ctx.ctrl.innerHTML = '<p class="sm">اختاري من اللوحة الأجزاء التي يتكون منها النيوكليوتيد.</p>';
   else if (!typed) ctx.ctrl.innerHTML = '<p class="sm"><b>السكر في نموذجك ريبوز.</b> إلى أي حمض نووي ينتمي هذا النيوكليوتيد؟</p><div class="row"><button class="btn" data-t="DNA">DNA</button><button class="btn" data-t="RNA">RNA</button></div>';
   else if (mi < mols.length) ctx.ctrl.innerHTML = `<p class="sm">صنّفي: <b>${mols[mi][0]}</b></p><div class="row">${groups.map(g => `<button class="btn sm" data-g="${g}">${g}</button>`).join('')}</div>`;
   else ctx.ctrl.innerHTML = '<div class="callout em sm">أنهيتِ البناء والتصنيف.</div>';
  };
  hots(ctx, {}, k => {
   const p = parts.find(x => 'p_' + x[0] === k); if (!p) return;
   if (!p[3]) ctx.info(`<div class="fb no"><b>${p[1]}</b> ليس جزءاً من النيوكليوتيد. ${p[0] === 'aa' ? 'الحمض الأميني وحدة بناء البروتين.' : p[0] === 'g' ? 'الجلوكوز سكر أحادي في الكربوهيدرات.' : 'النيوكليوتيد = فوسفات + سكر + قاعدة نيتروجينية.'}</div>`);
   else { got.add(p[0]); ctx.info(`<div class="fb ok"><b>${p[1]}</b> جزء صحيح.</div>`); if (got.size === 3) ctx.step(0); }
   draw(); ctrl();
  });
  ctx.ctrl.onclick = e => {
   const b = e.target.closest('button'); if (!b) return;
   if (b.dataset.t) { if (b.dataset.t === 'RNA') { typed = true; ctx.step(1); ctx.info('<div class="fb ok">صحيح: سكر RNA ريبوز، أما DNA فسكره ريبوز منقوص الأكسجين.</div>'); } else ctx.info('<div class="fb no">DNA سكره «ريبوز منقوص الأكسجين». السكر هنا ريبوز.</div>'); }
   if (b.dataset.g) { if (b.dataset.g === mols[mi][1]) { ctx.info(`<div class="fb ok">${mols[mi][0]} ← ${mols[mi][1]}</div>`); mi++; sorted++; if (mi === mols.length) ctx.step(2); } else ctx.info(`<div class="fb no">ليس صحيحاً. فكّري في وظيفة «${mols[mi][0]}».</div>`); }
   draw(); ctrl();
  };
  draw(); ctrl();
 }},
/* 6 ─ فرضيات كوخ */
{id: 'koch', g: 12, l: 'l12a1', t: 'مختبر فرضيات كوخ', d: 'أعيدي تجربة كوخ على الجمرة الخبيثة خطوة بخطوة، ثم اختبري حدود الطريقة مع فيروس.',
 steps: ['عزل المسبّب من الحيوان المصاب', 'استنبات المسبّب في مزرعة نقية', 'حقن حيوان سليم ومراقبته', 'إعادة العزل ومقارنة المستنبتين', 'جرّبي الطريقة على فيروس'],
 qs: [Q('sim-k1', 'l12a1', 'في المحاكاة، ما الذي أثبت أن البكتيريا هي سبب المرض؟', ['أن الحيوان السليم بقي سليماً', 'تطابق خصائص المستنبت الأول والمستنبت المعزول من الحيوان الجديد', 'أن البكتيريا كانت كثيرة', 'أن الفيروس نما في الطبق'], 1, 'الفرضية الرابعة: المسبّب المعزول من العائل الجديد له خصائص المسبّب الأصلي.'),
      Q('sim-k2', 'l12a1', 'لماذا توقفت التجربة عند استخدام الفيروس؟', ['لأن الفيروس لا ينمو في المستنبت النقي في الوسط الصناعي', 'لأن الفيروس قتل البكتيريا', 'لأن المجهر تعطل', 'لأن الحيوان لم يُحقن'], 0, 'الفيروسات تحتاج خلايا حية لتتضاعف، فلا تنمو في المستنبت النقي.', 'infer', 4)],
 build(ctx) {
  const acts = [['iso', 'اسحبي عيّنة دم من الحيوان المصاب وافحصيها'], ['cul', 'انقلي العيّنة إلى طبق المستنبت النقي'], ['inj', 'احقني حيواناً سليماً من المستنبت'], ['re', 'اعزلي المسبّب من الحيوان الجديد وقارنيه'], ['vir', 'كرّري الخطوة الثانية مع فيروس']];
  let k = 0, virus = false;
  const order = A.seeded(acts, 'koch').map(x => x[0][0]);
  const scene = () => {
   ctx.stage.innerHTML = svg('0 0 600 380', `
    ${hot('cow1', `<g transform="translate(30 60)"><rect width="140" height="110" rx="16" fill="#d2475a" fill-opacity=".12" stroke="#d2475a"/>${animal('#d2475a')}<text x="70" y="95" text-anchor="middle" font-size="12">حيوان مصاب</text></g>`, 'الحيوان المصاب')}
    ${hot('scope', `<g transform="translate(230 60)"><rect width="140" height="110" rx="16" fill="#3D7BD9" fill-opacity=".1" stroke="#3D7BD9"/><circle cx="70" cy="50" r="32" fill="#fff" stroke="#3D7BD9"/>${k >= 1 ? Array.from({length: 9}, (_, i) => `<rect x="${48 + (i % 3) * 14}" y="${36 + Math.floor(i / 3) * 10}" width="10" height="4" rx="2" fill="#B57BD6"/>`).join('') : ''}<text x="70" y="100" text-anchor="middle" font-size="12">المجهر</text></g>`, 'المجهر')}
    ${hot('dish', `<g transform="translate(430 60)"><rect width="140" height="110" rx="16" fill="#F2A93B" fill-opacity=".12" stroke="#F2A93B"/><ellipse cx="70" cy="50" rx="46" ry="30" fill="#FBF6E6" stroke="#B97A12"/>${k >= 2 ? Array.from({length: 14}, (_, i) => `<circle cx="${40 + (i * 23) % 60}" cy="${36 + (i * 13) % 28}" r="${3 + i % 3}" fill="#D9A21B"><animate attributeName="r" from="0" to="${3 + i % 3}" dur="1.2s"/></circle>`).join('') : ''}${virus ? '<text x="70" y="55" text-anchor="middle" font-size="12" fill="#d2475a">لا نمو</text>' : ''}<text x="70" y="100" text-anchor="middle" font-size="12">مستنبت نقي</text></g>`, 'طبق المستنبت')}
    ${hot('cow2', `<g transform="translate(130 210)"><rect width="140" height="110" rx="16" fill="${k >= 3 ? '#d2475a' : '#8B7DFF'}" fill-opacity=".12" stroke="${k >= 3 ? '#d2475a' : '#8B7DFF'}"/>${animal(k >= 3 ? '#d2475a' : '#8B7DFF')}<text x="70" y="95" text-anchor="middle" font-size="12">${k >= 3 ? 'أصيب بالمرض' : 'حيوان سليم'}</text></g>`, 'الحيوان الثاني')}
    ${k >= 4 ? `<g transform="translate(330 210)"><rect width="240" height="110" rx="16" fill="#6D5DFC" fill-opacity=".1" stroke="#6D5DFC"/><ellipse cx="60" cy="50" rx="40" ry="26" fill="#FBF6E6" stroke="#B97A12"/><ellipse cx="180" cy="50" rx="40" ry="26" fill="#FBF6E6" stroke="#B97A12"/>${[0, 120].map(o => Array.from({length: 8}, (_, i) => `<circle cx="${o + 38 + (i * 17) % 45}" cy="${38 + (i * 11) % 24}" r="3.5" fill="#D9A21B"/>`).join('')).join('')}<text x="120" y="98" text-anchor="middle" font-size="12" fill="#6D5DFC">المستنبتان متطابقان ✓</text></g>` : ''}`);
  };
  const ctrl = () => { ctx.ctrl.innerHTML = `<p class="sm"><b>ما الخطوة التالية؟</b> اختاري الإجراء الصحيح بالترتيب.</p>${order.map(id => { const a = acts.find(x => x[0] === id); const idx = acts.indexOf(a); return `<button class="btn sm" data-a="${id}" ${idx < k ? 'disabled' : ''} style="justify-content:flex-start;text-align:start">${idx < k ? '✓ ' : ''}${a[1]}</button>`; }).join('')}`; };
  const info = {cow1: ['العائل المصاب', 'ماتت الماشية بالجمرة الخبيثة، ومنها يبدأ عزل المسبّب المشكوك فيه.'], scope: ['المجهر', 'يظهر عصيات البكتيريا في دم الحيوان المصاب.'], dish: ['المستنبت النقي', 'مواد مغذية تحتاجها البكتيريا لتبقى وتتكاثر.'], cow2: ['العائل السليم', 'يُحقن بالمسبّب من المزرعة النقية لاختبار الفرضية الثالثة.']};
  hots(ctx, info);
  ctx.ctrl.onclick = e => {
   const b = e.target.closest('button[data-a]'); if (!b) return;
   const idx = acts.findIndex(x => x[0] === b.dataset.a);
   if (idx !== k) { ctx.info(`<div class="fb no"><b>ليس بعد.</b> ${k === 0 ? 'كل شيء يبدأ من العائل المصاب.' : k === 1 ? 'يجب أولاً إنماء المسبّب خارج الجسم.' : k === 2 ? 'الآن نختبر قدرة المسبّب على إحداث المرض.' : k === 3 ? 'لم نتأكد بعد من أن المسبّب هو نفسه.' : ''}</div>`); return; }
   k++; if (b.dataset.a === 'vir') virus = true;
   ctx.step(idx);
   ctx.info(['<div class="fb ok">رأيتِ البكتيريا في دم الحيوان المصاب: الفرضية 1.</div>', '<div class="fb ok">نمت مستعمرات البكتيريا في المستنبت النقي: الفرضية 2.</div>', '<div class="fb ok">أصيب الحيوان السليم بالمرض نفسه: الفرضية 3.</div>', '<div class="fb ok">المسبّب المعزول مطابق للأصلي: الفرضية 4 — ثبت أن البكتيريا سبب الجمرة الخبيثة.</div>', '<div class="fb no"><b>لم ينمُ الفيروس!</b> الفيروسات (ومسبّب الزهري) لا تنمو في المستنبت النقي؛ وهذا استثناء من فرضيات كوخ.</div>'][idx]);
   scene(); ctrl();
  };
  scene(); ctrl();
 }},
/* 7 ─ انتشار المرض */
{id: 'spread', g: 12, l: 'l12a2', t: 'محاكاة انتشار مرض معدٍ', d: 'شغّلي انتشار مرض في مجتمع من 300 شخص وغيّري طريقة الانتقال ونسبة التطعيم.',
 steps: ['شغّلي المحاكاة دون تطعيم حتى تنتهي', 'أعيدي التشغيل بنسبة تطعيم 70% أو أكثر', 'قارني ذروتي المنحنيين', 'جرّبي طريقة انتقال مختلفة'],
 note: 'نموذج احتمالي مبسّط للتوضيح، وليس تنبؤاً بمرض حقيقي.',
 qs: [Q('sim-s1', 'l12a2', 'ماذا حدث لذروة الإصابات عند رفع نسبة التطعيم؟', ['ارتفعت', 'انخفضت لأن عدد القابلين للعدوى قلّ', 'لم تتغير', 'تحولت إلى وباء منتشر'], 1, 'المطعَّمون يملكون مناعة فاعلة، فتقل فرص انتقال المسبّب.', 'graph'),
      Q('sim-s2', 'l12a2', 'تفشٍّ مفاجئ وكبير في مدينة واحدة فقط يوصف بأنه:', ['مرض مستوطن', 'وباء', 'وباء منتشر', 'مرض مزمن'], 1, 'الوباء تفشٍّ ضخم في منطقة معيّنة؛ والوباء المنتشر يشمل دولاً أو العالم.', 'terms', 2)],
 build(ctx) {
  const N = 300, cols = 25; let P = [], day = 0, iv = null, curve = [], runs = [], vacc = 0, mode = 'direct', modesTried = new Set();
  const R = {direct: .085, air: .13, vector: .06};
  const reset = () => { P = Array.from({length: N}, (_, i) => ({s: Math.random() * 100 < vacc ? 'v' : 's', d: 0})); for (let i = 0; i < 3; i++) { const j = Math.floor(Math.random() * N); P[j].s = 'i'; } day = 0; curve = []; };
  const nb = i => { const r = Math.floor(i / cols), c = i % cols, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && cc < cols && rr * cols + cc < N) out.push(rr * cols + cc); } if (mode !== 'direct') for (let k = 0; k < 2; k++) out.push(Math.floor(Math.random() * N)); return out; };
  const stepDay = () => {
   const inf = P.map((p, i) => p.s === 'i' ? i : -1).filter(i => i >= 0);
   inf.forEach(i => nb(i).forEach(j => { if (P[j].s === 's' && Math.random() < R[mode]) P[j].n = 1; }));
   P.forEach(p => { if (p.s === 'i') { p.d++; if (p.d > 7) p.s = 'r'; } if (p.n) { p.s = 'i'; p.n = 0; } });
   day++; curve.push(P.filter(p => p.s === 'i').length);
  };
  const draw = () => {
   const cnt = k => P.filter(p => p.s === k).length;
   ctx.stage.innerHTML = `<div style="padding:12px"><svg viewBox="0 0 500 ${Math.ceil(N / cols) * 20}" style="direction:ltr" aria-label="المجتمع">${P.map((p, i) => `<circle cx="${10 + (i % cols) * 20}" cy="${10 + Math.floor(i / cols) * 20}" r="7" fill="${{s: '#B7BBD0', i: '#d2475a', r: '#6D5DFC', v: '#3D7BD9'}[p.s]}"/>`).join('')}</svg>
    <div class="legend" style="margin:6px 0"><span><i style="background:#B7BBD0"></i>قابل للعدوى ${cnt('s')}</span><span><i style="background:#d2475a"></i>مصاب ${cnt('i')}</span><span><i style="background:#6D5DFC"></i>تعافى ${cnt('r')}</span><span><i style="background:#3D7BD9"></i>مطعَّم ${cnt('v')}</span><span>اليوم ${day}</span></div><div id="cv" style="min-height:150px"></div></div>`;
   const labels = Array.from({length: Math.max(curve.length, ...runs.map(r => r.c.length), 2)}, (_, i) => i % 10 ? '' : String(i));
   A.lineChart($('#cv', ctx.stage), [...runs.slice(-2).map((r, k) => ({v: r.c, c: k ? '#B57BD6' : '#B7BBD0', dash: 1})), {v: curve, c: '#d2475a'}], {labels, max: Math.max(20, ...curve, ...runs.flatMap(r => r.c))});
  };
  ctx.ctrl.innerHTML = `<label class="f">نسبة التطعيم: <span id="vv">0%</span><input type="range" id="vr" min="0" max="90" step="10" value="0"></label><label class="f">طريقة الانتقال<select id="md"><option value="direct">اتصال مباشر</option><option value="air">غير مباشر عبر الهواء</option><option value="vector">عبر النواقل</option></select></label><div class="row"><button class="btn p" id="run">تشغيل</button><button class="btn ghost sm" id="rs">مجتمع جديد</button></div><div class="sm mut" id="res">المنحنى الأحمر = الإصابات النشطة يومياً، والمتقطع = تجارب سابقة.</div>`;
  const finish = () => {
   clearInterval(iv); iv = null; $('#run', ctx.ctrl).textContent = 'تشغيل';
   const peak = Math.max(...curve, 0); runs.push({v: vacc, m: mode, c: curve.slice(), peak}); modesTried.add(mode);
   if (vacc === 0) ctx.step(0); if (vacc >= 70) ctx.step(1);
   if (runs.some(r => r.v === 0) && runs.some(r => r.v >= 70)) { ctx.step(2); const a = runs.filter(r => r.v === 0).pop(), b = runs.filter(r => r.v >= 70).pop(); ctx.info(`<h4>المقارنة</h4><p class="sm">ذروة الإصابات دون تطعيم: <b>${a.peak}</b> شخصاً، ومع تطعيم ${b.v}%: <b>${b.peak}</b> شخصاً.</p>`); }
   if (modesTried.size >= 2) ctx.step(3);
   $('#res', ctx.ctrl).textContent = `انتهى الانتشار في اليوم ${day}. الذروة: ${peak} إصابة نشطة.`;
  };
  ctx.ctrl.oninput = e => { if (e.target.id === 'vr') { vacc = +e.target.value; $('#vv', ctx.ctrl).textContent = vacc + '%'; } };
  ctx.ctrl.onchange = e => { if (e.target.id === 'md') mode = e.target.value; };
  ctx.ctrl.onclick = e => {
   if (e.target.id === 'run') { if (iv) { clearInterval(iv); iv = null; e.target.textContent = 'متابعة'; return; } if (!curve.length || !P.some(p => p.s === 'i')) reset(); e.target.textContent = 'إيقاف'; iv = setInterval(() => { if (!alive(ctx.el)) return clearInterval(iv); stepDay(); draw(); if (!P.some(p => p.s === 'i') || day > 120) finish(); }, 160); }
   if (e.target.id === 'rs') { clearInterval(iv); iv = null; reset(); draw(); $('#run', ctx.ctrl).textContent = 'تشغيل'; }
  };
  reset(); draw();
 }},
/* 8 ─ الاستجابة المناعية */
{id: 'immune', g: 12, l: 'l12b2', t: 'سلسلة الاستجابة المناعية', d: 'فعّلي الخلايا المناعية بالترتيب الصحيح، ثم عرّضي الجسم لمولّد الضد مرتين وقارني الاستجابتين.',
 steps: ['اضغطي الخلايا بترتيب الاستجابة المتخصصة', 'أحدثي التعرّض الأول لمولّد الضد', 'أحدثي التعرّض الثاني وقارني المنحنى', 'اضغطي على الخلية T القاتلة وخلايا الذاكرة'],
 qs: [Q('sim-i1', 'l12b2', 'لماذا كانت الاستجابة الثانية في المحاكاة أسرع وأعلى؟', ['لأن خلايا الذاكرة تكوّنت في الاستجابة الأولى', 'لأن مولّد الضد كان مختلفاً', 'لأن الأجسام المضادة من الأم وصلت', 'لأن الجلد أصبح أقوى'], 0, 'خلايا الذاكرة طويلة الأجل تسرّع الاستجابة الثانوية وتزيد قوتها.', 'graph'),
      Q('sim-i2', 'l12b2', 'أيّ خلية في السلسلة تنتج الأجسام المضادة؟', ['البلعمية', 'T المساعدة', 'B', 'T القاتلة'], 2, 'الخلية B «مصنع الأجسام المضادة» بعد تحفيزها من T المساعدة.', 'terms', 1)],
 build(ctx) {
  const seq = ['mac', 'th', 'b', 'ab'];
  let k = 0, exp = [], seen = new Set();
  const lab = {mac: 'خلية بلعمية', th: 'T المساعدة', b: 'الخلية B', ab: 'أجسام مضادة', tk: 'T القاتلة', mem: 'خلايا الذاكرة'};
  const pos = {mac: [520, 90], th: [380, 90], b: [230, 90], ab: [80, 90], tk: [380, 210], mem: [230, 210]};
  const curve = () => { if (!exp.length) return ''; const pts = []; for (let d = 0; d <= 60; d++) { let v = 0; exp.forEach((e, i) => { const t = d - e; if (t > 0) v += i === 0 ? 40 * Math.exp(-(((t - 12) / 5) ** 2)) : 150 * Math.exp(-(((t - 6) / 5) ** 2)) * (t < 6 ? 1 : 1) + (t > 6 ? 30 : 0) * Math.exp(-(t - 6) / 15); }); pts.push([60 + d * 8, 350 - Math.min(110, v * .7)]); } return `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ')}" stroke="#6D5DFC" stroke-width="3" fill="none"/>${exp.map((e, i) => `<line x1="${60 + e * 8}" x2="${60 + e * 8}" y1="350" y2="330" stroke="#d2475a" stroke-width="2"/><text x="${60 + e * 8}" y="325" font-size="10" text-anchor="middle" fill="#d2475a">تعرّض ${i + 1}</text>`).join('')}`; };
  const draw = () => {
   ctx.stage.innerHTML = svg('0 0 600 380', `<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6D5DFC"/></marker></defs>
    ${seq.slice(0, Math.max(0, k - 1)).map((s, i) => `<line x1="${pos[s][0] - 40}" y1="${pos[s][1]}" x2="${pos[seq[i + 1]][0] + 42}" y2="${pos[seq[i + 1]][1]}" stroke="#6D5DFC" stroke-width="3" marker-end="url(#ar)"/>`).join('')}
    ${Object.keys(pos).map(id => hot(id, `<g transform="translate(${pos[id][0]} ${pos[id][1]})"><circle r="38" fill="${id === 'ab' ? '#F2A93B' : id === 'tk' ? '#d2475a' : id === 'mem' ? '#B57BD6' : id === 'b' ? '#3D7BD9' : id === 'th' ? '#4890E0' : '#6D5DFC'}" fill-opacity="${seq.indexOf(id) > -1 && seq.indexOf(id) < k ? .95 : .35}"/><text y="4" text-anchor="middle" font-size="11" fill="#fff" font-weight="700">${lab[id]}</text></g>`, lab[id])).join('')}
    <text x="20" y="250" font-size="11" fill="currentColor"></text>
    <line x1="60" y1="350" x2="550" y2="350" stroke="currentColor" opacity=".4"/><line x1="60" y1="240" x2="60" y2="350" stroke="currentColor" opacity=".4"/><text x="300" y="372" font-size="11" text-anchor="middle">الأيام</text><text x="20" y="300" font-size="10" transform="rotate(-90 20 300)" text-anchor="middle">الأجسام المضادة</text>${curve()}`);
  };
  const info = {mac: ['الخلية البلعمية', 'تلتهم مولّد الضد وتعرض جزءاً منه (مولّد ضد معالَج) على سطحها.'], th: ['الخلية T المساعدة', 'ترتبط بمولّد الضد المعالج فتنقسم، ثم ترتبط بالخلية B وتحفّزها.'], b: ['الخلية B', 'بعد اتحادها مع T المساعدة تبدأ بصنع الأجسام المضادة.'], ab: ['الأجسام المضادة', 'بروتينات ترتبط بمولّد الضد فتجعل المسبّب أكثر عرضة للبلعمة.'], tk: ['الخلية T القاتلة', 'تدمّر مسبّبات الأمراض والخلايا المصابة وتطلق السيتوكينات.'], mem: ['خلايا الذاكرة', 'خلايا طويلة الأجل تتكوّن في الاستجابة الأولية فتجعل الاستجابة الثانية أسرع وأقوى.']};
  hots(ctx, info, id => {
   if (id === 'tk' || id === 'mem') { seen.add(id); if (seen.size === 2) ctx.step(3); return; }
   if (k >= seq.length) return;
   if (id === seq[k]) { k++; if (k === seq.length) ctx.step(0); draw(); $$('.hot', ctx.stage).find(g => g.dataset.h === id)?.classList.add('on'); }
   else ctx.info(`<div class="fb no"><b>ليس بعد.</b> ${k === 0 ? 'من يلتقط مولّد الضد أولاً؟' : 'تتبّعي من يعرض مولّد الضد لمن.'}</div>`);
  });
  ctx.ctrl.innerHTML = `<p class="sm">بعد إكمال السلسلة، عرّضي الجسم لمولّد الضد نفسه:</p><div class="row"><button class="btn" id="e1">التعرّض الأول</button><button class="btn" id="e2" disabled>التعرّض الثاني</button></div>`;
  ctx.ctrl.onclick = e => {
   if (e.target.id === 'e1') { if (k < seq.length) return ctx.info('<div class="fb no">أكملي سلسلة الخلايا أولاً.</div>'); exp = [2]; ctx.step(1); $('#e2', ctx.ctrl).disabled = false; e.target.disabled = true; draw(); ctx.info('<p class="sm">استجابة أولية: بطيئة ومنخفضة. وتكوّنت خلال ذلك خلايا ذاكرة.</p>'); }
   if (e.target.id === 'e2') { exp = [2, 32]; ctx.step(2); e.target.disabled = true; draw(); ctx.info('<p class="sm">استجابة ثانوية: أسرع وأعلى بكثير بفضل خلايا الذاكرة — وهذا ما يستفيد منه التطعيم والجرعات المعززة.</p>'); }
  };
  draw();
 }}
];
LIST.forEach(s => s.qs.forEach(q => { if (!window.BIO.Q.find(x => x.id === q.id)) window.BIO.Q.push(q); }));
return {LIST, frame};
})();
