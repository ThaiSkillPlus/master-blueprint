/* ชั้นข้อมูลของระบบ
   ต้นแบบนี้เก็บข้อมูลไว้ในเบราว์เซอร์ของผู้ทดลอง ตอนใช้งานจริงให้เปลี่ยน load/save ไปเรียก Apps Script โดยไม่ต้องแก้หน้าจอ */
(() => {
  const { PILLARS, MAIN, GROUPS, MOD, UNITS, BOSS, MIX, EXTRA, SES, SEED } = window.BP_CFG, SU = SEED.unit || UNITS[2];
  /* ความหมายตามที่ทีมอาจารย์ยืนยันเมื่อ 22 ธ.ค. 2569 */
  const SYM = {
    once: { ch: '■', th: 'เรียนครั้งเดียว', d: 'เรียนครั้งเดียวตลอดช่วงเวลาอายุงาน' },
    brush: { ch: '●', th: 'เรียนครั้งเดียว ทบทวนได้', d: 'เรียนครั้งเดียวตลอดช่วงเวลาอายุงาน หากจำเป็นให้ Brush Up เป็นครั้งคราวตามความเห็นของผู้บังคับบัญชา' },
    gate: { ch: '▲', th: 'ต้องผ่านก่อนปรับระดับ', d: 'ต้องผ่านการอบรมก่อนปรับระดับ หรือหากปรับระดับแล้วต้องผ่านภายใน 1 ปี' },
    again: { ch: '◉', th: 'Brush Up', d: 'หลักสูตร Brush Up ที่เคยจัดแล้ว' }
  };

  const base = window.BP_COURSES.map(c => ({ ...c, mod: MOD[`P${c.p}-${c.m}`] || '' }));
  const byId = Object.fromEntries(base.map(c => [c.id, c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shift = days => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };

  function stationIndex(p) {
    const g = GROUPS[p.g];
    if (g.pos) return g.st.findIndex(s => s.k === p.pos);
    let i = 0; while (i < g.lim.length && p.y >= g.lim[i]) i++; return i;
  }
  /* หลักสูตรหนึ่งใช้ได้หลายกลุ่ม (gs) และสัญลักษณ์ต่างกันได้ในแต่ละช่วง (at) */
  const hasG = (c, g) => c.gs ? c.gs.includes(g) : GROUPS[g].cat.includes(c.g);
  const symAt = (c, k) => S.sym[c.id] || (c.at && c.at[k]) || symOf(c);
  const catOf = g => base.filter(c => hasG(c, g));
  const symOf = c => S.sym[c.id] || c.sym || '';
  /* หลักสูตรที่หน่วยงานสร้างเอง เข้าคลังกลางเมื่อได้รับความเห็นชอบ และเข้าแผนรายคนเมื่อจับคู่รายชื่อแล้ว */
  const asOwn = (b, i) => ({ ...i, own: b.unit, grp: i.g, g: GROUPS[i.g].cat[0], sym: Object.values(i.cells)[0] || 'brush', marks: Object.keys(i.cells) });
  const ownOf = (f, g) => S.bps.filter(b => b.status === 'ok' && f(b)).flatMap(b => b.items.filter(i => i.own && (!g || i.g === g)).map(i => asOwn(b, i)));
  const get = id => { if (byId[id]) return byId[id]; for (const b of S.bps) { const i = b.items.find(i => i.own && i.id === id); if (i) return asOwn(b, i); } };
  function coursesFor(p) {
    const own = ownOf(b => b.mapped && b.unit === p.u && !(b.skip || []).includes(p.id), p.g);
    return catOf(p.g).concat(own);
  }
  /* สถานะของหลักสูตรสำหรับหนึ่งคน
     ใช้ช่วงแรกถึงช่วงสุดท้ายที่มีสัญลักษณ์ ช่องที่เว้นตรงกลางจึงไม่ทำให้สิทธิ์เรียนหายไป */
  /* ดัชนีผลอบรมรายคน สร้างใหม่เมื่อจำนวนรายการเปลี่ยน */
  let ix, ixA, ixN; const recsOf = id => { if (ixA !== S.recs || ixN !== S.recs.length) { ix = {}; S.recs.forEach(r => (ix[r.pid] ||= []).push(r)); ixA = S.recs; ixN = S.recs.length; } return ix[id] || []; };
  function statusOf(p, c) {
    const g = GROUPS[p.g], me = stationIndex(p), at = c.marks.filter(m => !(c.at && c.at[m] === 'again')).map(m => g.st.findIndex(s => s.k === m)).filter(i => i >= 0);
    const rec = recsOf(p.id).filter(r => r.cid === c.id).sort((a, b) => a.date < b.date ? 1 : -1);
    if (S.brush.some(b => b.pid === p.id && b.cid === c.id && !b.done)) return 'again';
    if (rec.some(r => r.st === 'ok')) return 'done';
    if (rec.some(r => r.st === 'wait')) return 'wait';
    if (!at.length) return null;
    if (g.pos) return at.includes(me) || (at.includes(0) && p.y < 1) ? 'due' : null;
    const a = Math.min(...at), b = Math.max(...at);
    return a > me ? 'next' : b < me ? 'past' : a === me ? 'due' : 'late';
  }
  function planOf(p) {
    const rows = coursesFor(p).map(c => ({ c, s: statusOf(p, c) })).filter(r => r.s);
    const need = rows.filter(r => ['done', 'due', 'late', 'wait', 'again'].includes(r.s)), ok = need.filter(r => r.s === 'done' || r.s === 'again');
    return { rows, need, ok, pct: need.length ? Math.round(ok.length / need.length * 100) : 100 };
  }

  /* ปีงบประมาณ ต.ค. ถึง ก.ย. (พ.ศ.) และค่าอบรมต่อคน อัตราเริ่มต้นเป็นตัวเลขสมมติ */
  const fyOf = d => { const [y, m] = d.split('-').map(Number); return y + 543 + (m >= 10 ? 1 : 0); };
  const dayOf = c => { const d = (c && c.dur) || ''; return /เดือน/.test(d) ? 0 : /1\/2/.test(d) ? .5 : /1-2/.test(d) ? 1.5 : /1/.test(d) ? 1 : 0; };
  const costOf = c => c ? S.cost[c.id] ?? c.cost ?? (/เดือน/.test(c.dur || '') ? 6000 : (dayOf(c) || 1) * 800) : 0;
  const spend = (u, y) => { const m = new Set(S.people.filter(p => p.u === u).map(p => p.id)); return S.recs.filter(r => r.st === 'ok' && m.has(r.pid) && fyOf(r.date) === y).reduce((a, r) => a + costOf(get(r.cid)), 0); };

  function seed() {
    let x = 7; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
    const F = 'กานต์ธิดา ปภาวี ศศิวรรณ ณิชารีย์ พิมพ์ลดา อรวรา ธนิดา วรัญญา ชลธิชา มนัสวี รวิสรา เบญญาภา ปุณยวีร์ สิรินทรา ภคพร นลินี จิดาภา ธีรเดช พชรพล กิตติภูมิ อนุวัฒน์ ชนาธิป วริศรา เขมิกา ลลิตา ญาดา พรนภา สุชานันท์ อัญชิสา นภัสสร ปริญญ์ กฤติน ดวงกมล รุ่งนภา สุภัสสรา ปานตา ชนิดา ภูริชญ์ เกวลิน มัณฑนา อารียา ศุภิสรา'.split(' ');
    const L = 'ใจกล้า แสงตะวัน ทองประกาย สายธารา รุ่งอรุณ มั่นใจดี พฤกษาชล วารีทอง เมฆาสกุล ชื่นบาน'.split(' ');
    const people = [], recs = []; let n = 0;
    UNITS.forEach((u, ui) => {
      const add = o => { people.push({ id: 'D' + String(n + 1).padStart(3, '0'), name: F[n % F.length] + ' ' + L[(n * 3 + ui) % L.length], u, ...o }); n++; };
      add({ ...BOSS, y: ui === 2 ? .5 : 3 + ui % 6 });
      MIX.slice(0, 4 + ui % 2).forEach(([g, y]) => add({ g, y: Math.round((y + rnd() * .3) * 10) / 10 }));
      add({ g: EXTRA[ui % 6][0], y: EXTRA[ui % 6][1] });
    });
    S = { sym: {}, people, recs, brush: [], bps: [], ses: [], log: [], cost: {}, budget: {} };
    people.forEach((p, i) => { const full = i % 4 === 1, q = full ? 9 : [.72, .5, .6, .85, .4, .66][UNITS.indexOf(p.u) % 6];
      coursesFor(p).forEach(c => { const s = statusOf(p, c); if (['due', 'late', 'past'].includes(s) && rnd() < (s === 'due' ? q * .8 : q)) recs.push({ id: 'R' + recs.length, pid: p.id, cid: c.id, date: shift(-Math.floor(30 + rnd() * 600)), st: 'ok', note: 'ผ่านเกณฑ์ตามที่กำหนด' }); }); });
    const wait = people.filter(p => p.u === UNITS[0] && p.g !== BOSS.g).slice(0, 3);
    wait.forEach((p, i) => { const r = planOf(p).rows.find(r => r.s === 'due' || r.s === 'late'); if (r) recs.push({ id: 'W' + i, pid: p.id, cid: r.c.id, date: shift(-3 - i * 4), st: 'wait', note: 'แนบใบประกาศแล้ว' }); });
    [[14, 30, 'ห้องประชุม 1'], [21, 40, 'ห้องประชุม 2'], [35, 40, 'ห้องประชุม 1'], [42, 25, 'ห้องฝึกปฏิบัติ'], [56, 20, 'ห้องประชุม 3']].map((x, i) => [SES[i], ...x]).forEach(([cid, d, seats, place], i) => { const who = people.filter(p => { const s = statusOf(p, byId[cid]); return s === 'due' || s === 'late'; }).slice(1, 6).map(p => p.id); S.ses.push({ id: 'S' + i, cid, date: shift(d), seats, place, who }); });
    S.bps.push({ id: 'B1', name: 'Blueprint ' + SU, unit: SU, func: BRAND.fnSeed, groups: [SEED.g], status: 'ok', mapped: true, skip: [], at: shift(-6), items: [
      ...SEED.ids.map(id => byId[id]).map(c => ({ id: c.id, g: SEED.g, name: c.name, p: c.p, cells: Object.fromEntries(c.marks.filter(m => GROUPS[SEED.g].st.some(s => s.k === m)).map(m => [m, symAt(c, m)])) })), ...SEED.own.map(o => ({ own: true, g: SEED.g, ...o }))] });
    /* งบตัวอย่าง: อิงยอดใช้ปีงบก่อน เพื่อให้เห็นทั้งหน่วยงานที่งบพอและไม่พอ */
    S.cost = {}; S.budget = {}; const y0 = fyOf(iso(new Date()));
    UNITS.forEach((u, i) => { const v = spend(u, y0 - 1); [y0 - 1, y0].forEach(y => { (S.budget[y] ||= {})[u] = Math.max(5000, Math.round(v * [1.2, .9, 1.35, 1.05, .95, 1.5][i % 6] / 1000) * 1000); }); });
    S.log.push({ t: new Date().toISOString(), w: 'ระบบ', a: 'สร้างข้อมูลตัวอย่าง' });
    return S;
  }
  const K = BRAND.key + 'data-v6'; let S;
  try { S = JSON.parse(localStorage.getItem(K)); } catch (e) { S = null; }
  if (!S || !S.people || !S.bps || !S.budget) seed();
  const save = (who, what) => { if (what) S.log.unshift({ t: new Date().toISOString(), w: who, a: what }); S.log.length = Math.min(S.log.length, 200); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* ใช้ต่อได้โดยไม่จำค่า */ } };
  window.BP = { get, hasG, symAt, own: () => ownOf(() => true), PILLARS, MAIN, fyOf, dayOf, costOf, spend, GROUPS, SYM, UNITS, base, byId, catOf, symOf, stationIndex, coursesFor, statusOf, planOf, iso, shift, save, get S() { return S; }, reset() { try { localStorage.removeItem(K); } catch (e) {} seed(); save(); } };
})();
