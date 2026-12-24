/* ชั้นข้อมูลของระบบ
   ต้นแบบนี้เก็บข้อมูลไว้ในเบราว์เซอร์ของผู้ทดลอง ตอนใช้งานจริงให้เปลี่ยน load/save ไปเรียก Apps Script โดยไม่ต้องแก้หน้าจอ */
(() => {
  /* ชื่อ สี และสาระหลัก อ้างอิงสไลด์ "สรุป Master Blueprint ของฝ่ายการพยาบาล" */
  const PILLARS = [
    { n: 1, s: 'ผู้นำ', th: 'ภาวะผู้นำทางการพยาบาล', en: 'Nurse Leadership', c: '#1B8F6E', on: '#fff', b: ['การสื่อสาร', 'การแก้ปัญหาและตัดสินใจ', 'ยืดหยุ่น ปรับตัว'] },
    { n: 2, s: 'สมรรถนะ', th: 'สมรรถนะประจำตำแหน่ง', en: 'Functional Competency', c: '#FF7A1F', on: '#2b1200', b: ['IC', 'CPR', 'บันทึกทางการพยาบาล', 'นิเทศเชิงคลินิก (Coaching, Feedback)'] },
    { n: 3, s: 'เชี่ยวชาญ', th: 'ความเชี่ยวชาญเฉพาะด้าน', en: 'Expert Competency', c: '#6426C4', on: '#fff', b: ['แนวปฏิบัติทางคลินิกโดยอิงหลักฐานเชิงประจักษ์', 'การดูแลบาดแผลออสโตมี', 'การดูแลผู้ป่วยระยะสุดท้าย', 'การดูแลผู้ป่วยประคับประคอง'] },
    { n: 4, s: 'ผู้สืบทอด', th: 'ผู้สืบทอดตำแหน่ง', en: 'Talent & Successor', c: '#5AAEEB', on: '#06263d', b: ['คลื่นลูกใหม่ทางการพยาบาล', 'เตรียมผู้สืบทอดตำแหน่งระดับต้น', 'เตรียมผู้สืบทอดตำแหน่งผู้บริหารระดับกลาง'] },
    { n: 5, s: 'บริการ', th: 'บริการ', en: 'Service', c: '#FFC21A', on: '#2c2000', b: ['สื่อสารเชิงบวกในงานสนับสนุน', 'ความร่วมมือในทีมสหสาขาวิชาชีพ', 'บริการแบบ Patient Centered Care', 'ผู้นำการขับเคลื่อนบริการในทีม'] },
    { n: 6, s: 'จริยธรรม', th: 'จริยธรรมวิชาชีพ', en: 'Ethics', c: '#4FD9B4', on: '#04302a', b: ['จริยธรรมกับบทบาทผู้บริหาร', 'ผู้นำจริยธรรมในทีมพยาบาล', 'กฎหมายและจริยธรรมวิชาชีพ', 'จริยธรรมสำหรับ Non-clinical'] },
    { n: 7, s: 'คุณภาพ', th: 'ความปลอดภัยและคุณภาพ', en: 'Safety & Quality', c: '#4F7F9F', on: '#fff', b: ['Safety & Quality Management', 'Quality for Lead Team', 'พื้นฐานสำหรับพยาบาลใหม่', 'พื้นฐานสำหรับ Non-clinical'] },
    { n: 8, s: 'สมดุลชีวิต', th: 'สมดุลชีวิต', en: 'Wellbeing', c: '#93C83E', on: '#1a2b00', b: ['Mindfulness Development', 'Growth & Outward Mindset', 'Work-life Integration & Fatigue Management', 'Healthy Workplace Culture'] }
  ];
  /* กลุ่มหลัก 4 กลุ่มที่ใช้เลือกในเมนู */
  const MAIN = { EX: { th: 'ผู้บริหารพยาบาล', ic: 'crown', g: ['EX'] }, RN: { th: 'พยาบาล', ic: 'nurse', g: ['RN'] }, PN: { th: 'ผู้ช่วยพยาบาล', ic: 'assist', g: ['PN'] }, ST: { th: 'เจ้าหน้าที่', ic: 'staff', g: ['NA', 'WO', 'AD', 'EM'] } };
  const st = (k, th, lv, be, key) => ({ k, th, lv, be, key });
  const KEY = ['พื้นฐาน', 'เตรียมความพร้อม', 'พัฒนายกระดับ', 'ทบทวน', 'อัปเดต'];
  const NEW = lv => st('ใหม่0-1', '0–1 ปี', lv, 'บุคลากรใหม่', KEY[0]);
  const GROUPS = {
    RN: { th: 'พยาบาล', cat: ['RN'], st: [st('ใหม่0-1', '0–1 ปี', 'C3', 'Novice', KEY[0]), st('N1-2', '1–2 ปี', 'C3', 'Advanced Beginner', KEY[1]), st('N2-3', '2–3 ปี', 'C4', 'Competent', KEY[2]), st('N3-5', '3–5 ปี', 'C5', 'Proficient', KEY[3]), st('N5+', '5 ปีขึ้นไป', 'C6', 'Expert', KEY[4])], lim: [1, 2, 3, 5] },
    EX: { th: 'ผู้บริหารพยาบาล', cat: ['EX'], pos: true, st: [st('ผู้บริหารใหม่', 'ผู้บริหารใหม่', '', 'เริ่มบทบาทบริหาร', ''), st('หนห', 'หัวหน้าหอผู้ป่วย', 'C7', '', ''), st('ผตก', 'ผู้ตรวจการ', 'C7–C8', '', ''), st('ผช.หนพ', 'ผู้ช่วยหัวหน้าพยาบาล', 'C8', '', ''), st('หนพ', 'หัวหน้าพยาบาล', 'C9', '', '')] },
    PN: { th: 'ผู้ช่วยพยาบาล', cat: ['PN'], st: [NEW('C1'), st('PN1-2', '1–2 ปี', 'C1', '', KEY[1]), st('PN2-4', '2–4 ปี', 'C2', '', KEY[2]), st('PN4-12', '4–12 ปี', 'C3', '', KEY[3]), st('PN12-22', '12–22 ปี', 'C4', '', KEY[4]), st('PN22+', '22 ปีขึ้นไป', 'C5', '', '')], lim: [1, 2, 4, 12, 22] },
    NA: { th: 'เจ้าหน้าที่พยาบาล', cat: ['NA'], st: [NEW('C1'), st('NA1-5', '1–5 ปี', 'C1', '', KEY[1]), st('NA5-7', '5–7 ปี', 'C2', '', KEY[2]), st('NA7-15', '7–15 ปี', 'C3', '', KEY[3]), st('NA15-25', '15–25 ปี', 'C4', '', KEY[4]), st('NA25+', '25 ปีขึ้นไป', 'C5', '', '')], lim: [1, 5, 7, 15, 25] },
    WO: { th: 'เจ้าหน้าที่บริหารงานทั่วไป', cat: ['WO'], st: [NEW('C3'), st('WO1-2', '1–2 ปี', 'C3', '', KEY[1]), st('WO2-4', '2–4 ปี', 'C4', '', KEY[2]), st('WO4-6', '4–6 ปี', 'C5', '', KEY[3]), st('WO6+', '6 ปีขึ้นไป', 'C6', '', '')], lim: [1, 2, 4, 6] },
    AD: { th: 'ธุรการ', cat: ['GA'], st: [NEW('C2'), st('AD1-2', '1–2 ปี', 'C2', '', KEY[1]), st('AD2-4', '2–4 ปี', 'C3', '', KEY[2]), st('AD4-10', '4–10 ปี', 'C4', '', KEY[3]), st('AD10+', '10 ปีขึ้นไป', 'C5', '', KEY[4])], lim: [1, 2, 4, 10] },
    EM: { th: 'ลูกจ้างประจำ', cat: ['GA'], st: [NEW(''), st('EM1-2', '1–2 ปี', '', '', KEY[1]), st('EM2-4', '2–4 ปี', '', '', KEY[2]), st('EM4-10', '4–10 ปี', '', '', KEY[3]), st('EM10+', '10 ปีขึ้นไป', '', '', '')], lim: [1, 2, 4, 10] }
  };
  /* ความหมายตามที่ทีมอาจารย์ยืนยันเมื่อ 22 ธ.ค. 2569 */
  const SYM = {
    once: { ch: '■', th: 'เรียนครั้งเดียว', d: 'เรียนครั้งเดียวตลอดช่วงเวลาอายุงาน' },
    brush: { ch: '●', th: 'เรียนครั้งเดียว ทบทวนได้', d: 'เรียนครั้งเดียวตลอดช่วงเวลาอายุงาน หากจำเป็นให้ Brush Up เป็นครั้งคราวตามความเห็นของผู้บังคับบัญชา' },
    gate: { ch: '▲', th: 'ต้องผ่านก่อนปรับระดับ', d: 'ต้องผ่านการอบรมก่อนปรับระดับ หรือหากปรับระดับแล้วต้องผ่านภายใน 1 ปี' },
    again: { ch: '◉', th: 'Brush Up', d: 'หลักสูตร Brush Up ที่เคยจัดแล้ว' }
  };
  const MOD = { 'P2-M1': 'การนิเทศทางการพยาบาล', 'P2-M2': 'การบันทึกทางการพยาบาล', 'P2-M3': 'การช่วยฟื้นคืนชีพ (CPR)', 'P2-M4': 'การช่วยฟื้นคืนชีพ (CPR)', 'P2-M5': 'การช่วยฟื้นคืนชีพ (CPR)', 'P2-M6': 'การป้องกันการติดเชื้อ (IC)', 'P2-M7': 'การป้องกันการติดเชื้อ (IC)', 'P2-M8': 'การป้องกันการติดเชื้อ (IC)', 'P3-M1': 'การทำโครงการพัฒนางาน', 'P3-M2': 'การดูแลบาดแผลออสโตมี', 'P3-M3': 'Palliative Care', 'P4-M1': 'New Wave for Nurse Leader', 'P4-M2': 'Successor Level 1', 'P4-M3': 'Successor Level 2–3' };
  const UNITS = ['หอผู้ป่วยอายุรกรรม', 'หอผู้ป่วยศัลยกรรม', 'ห้องฉุกเฉิน', 'หอผู้ป่วยวิกฤต', 'ห้องผ่าตัด', 'ผู้ป่วยนอก'];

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
  const catOf = g => base.filter(c => GROUPS[g].cat.includes(c.g));
  const symOf = c => S.sym[c.id] || c.sym || '';
  function coursesFor(p) {
    const own = S.bps.filter(b => b.status === 'ok' && b.unit === p.u && b.g === p.g).flatMap(b => b.items.filter(i => i.own).map(i => ({ id: i.id, name: i.name, p: i.p, own: b.unit, sym: Object.values(i.cells)[0] || 'brush', marks: Object.keys(i.cells) })));
    return catOf(p.g).concat(own);
  }
  /* สถานะของหลักสูตรสำหรับหนึ่งคน
     ใช้ช่วงแรกถึงช่วงสุดท้ายที่มีสัญลักษณ์ ช่องที่เว้นตรงกลางจึงไม่ทำให้สิทธิ์เรียนหายไป */
  function statusOf(p, c) {
    const g = GROUPS[p.g], me = stationIndex(p), at = c.marks.map(m => g.st.findIndex(s => s.k === m)).filter(i => i >= 0);
    const rec = S.recs.filter(r => r.pid === p.id && r.cid === c.id).sort((a, b) => a.date < b.date ? 1 : -1);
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
  const costOf = c => c ? S.cost[c.id] ?? (/เดือน/.test(c.dur || '') ? 6000 : (dayOf(c) || 1) * 800) : 0;
  const spend = (u, y) => { const m = new Set(S.people.filter(p => p.u === u).map(p => p.id)); return S.recs.filter(r => r.st === 'ok' && m.has(r.pid) && fyOf(r.date) === y).reduce((a, r) => a + costOf(byId[r.cid]), 0); };

  function seed() {
    let x = 7; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
    const F = 'กานต์ธิดา ปภาวี ศศิวรรณ ณิชารีย์ พิมพ์ลดา อรวรา ธนิดา วรัญญา ชลธิชา มนัสวี รวิสรา เบญญาภา ปุณยวีร์ สิรินทรา ภคพร นลินี จิดาภา ธีรเดช พชรพล กิตติภูมิ อนุวัฒน์ ชนาธิป วริศรา เขมิกา ลลิตา ญาดา พรนภา สุชานันท์ อัญชิสา นภัสสร ปริญญ์ กฤติน ดวงกมล รุ่งนภา สุภัสสรา ปานตา ชนิดา ภูริชญ์ เกวลิน มัณฑนา อารียา ศุภิสรา'.split(' ');
    const L = 'ใจกล้า แสงตะวัน ทองประกาย สายธารา รุ่งอรุณ มั่นใจดี พฤกษาชล วารีทอง เมฆาสกุล ชื่นบาน'.split(' ');
    const mix = [['RN', .4], ['RN', 1.6], ['RN', 2.5], ['RN', 4.1], ['RN', 8], ['PN', 3], ['NA', 9]], extra = [['WO', 3], ['AD', 5], ['EM', 2.5], ['PN', 14], ['NA', .5], ['WO', 7]];
    const people = [], recs = []; let n = 0;
    UNITS.forEach((u, ui) => {
      const add = o => { people.push({ id: 'D' + String(n + 1).padStart(3, '0'), name: F[n % F.length] + ' ' + L[(n * 3 + ui) % L.length], u, ...o }); n++; };
      add({ g: 'EX', pos: 'หนห', y: ui === 2 ? .5 : 3 + ui });
      mix.slice(0, 5 + ui % 3).forEach(([g, y]) => add({ g, y: Math.round((y + rnd() * .3) * 10) / 10 }));
      add({ g: extra[ui][0], y: extra[ui][1] });
    });
    S = { sym: {}, people, recs, brush: [], bps: [], ses: [], log: [], cost: {}, budget: {} };
    people.forEach((p, i) => { const full = i % 4 === 1, q = full ? 9 : [.72, .5, .6, .85, .4, .66][UNITS.indexOf(p.u)];
      coursesFor(p).forEach(c => { const s = statusOf(p, c); if (['due', 'late', 'past'].includes(s) && rnd() < (s === 'due' ? q * .8 : q)) recs.push({ id: 'R' + recs.length, pid: p.id, cid: c.id, date: shift(-Math.floor(30 + rnd() * 600)), st: 'ok', note: 'ผ่านเกณฑ์ตามที่กำหนด' }); }); });
    const wait = people.filter(p => p.u === UNITS[0] && p.g !== 'EX').slice(0, 3);
    wait.forEach((p, i) => { const r = planOf(p).rows.find(r => r.s === 'due' || r.s === 'late'); if (r) recs.push({ id: 'W' + i, pid: p.id, cid: r.c.id, date: shift(-3 - i * 4), st: 'wait', note: 'แนบใบประกาศแล้ว' }); });
    [['P2-M3-Nurse-C(3-6)-01-2', 14, 30, 'ห้องประชุม 1'], ['P7-M1-Nurse-C(3-5)-01-2', 21, 40, 'ห้องประชุม 2'], ['P5-M1-Nurse-(C3-6)-01-2', 35, 40, 'ห้องประชุม 1'], ['P2-M7-PN-C(2-5)-02-2', 42, 25, 'ห้องฝึกปฏิบัติ'], ['P4-M3-Nurse-C(7-9)-09', 56, 20, 'ห้องประชุม 3']].forEach(([cid, d, seats, place], i) => { const who = people.filter(p => { const s = statusOf(p, byId[cid]); return s === 'due' || s === 'late'; }).slice(1, 6).map(p => p.id); S.ses.push({ id: 'S' + i, cid, date: shift(d), seats, place, who }); });
    S.bps.push({ id: 'B1', name: 'Blueprint ห้องฉุกเฉิน', unit: UNITS[2], g: 'RN', pillars: [2, 5, 7], status: 'ok', at: shift(-6), items: [
      ...['P2-M3-Nurse-Nov-01-1', 'P2-M3-Nurse-C(3-6)-01-2', 'P5-M1-Nurse-(C3-6)-01-2', 'P7-M1-Nurse-C(3-5)-01-2'].map(id => ({ id, name: byId[id].name, p: byId[id].p, cells: Object.fromEntries(byId[id].marks.map(m => [m, byId[id].sym])) })),
      { id: 'U-ER-1', own: true, name: 'การคัดแยกผู้ป่วยฉุกเฉิน (หลักสูตรหน่วยงาน)', p: 2, cells: { 'N1-2': 'gate', 'N2-3': 'brush', 'N3-5': 'brush', 'N5+': 'brush' } }] });
    /* งบตัวอย่าง: อิงยอดใช้ปีงบก่อน เพื่อให้เห็นทั้งหน่วยงานที่งบพอและไม่พอ */
    S.cost = {}; S.budget = {}; const y0 = fyOf(iso(new Date()));
    UNITS.forEach((u, i) => { const v = spend(u, y0 - 1); [y0 - 1, y0].forEach(y => { (S.budget[y] ||= {})[u] = Math.max(5000, Math.round(v * [1.2, .9, 1.35, 1.05, .95, 1.5][i] / 1000) * 1000); }); });
    S.log.push({ t: new Date().toISOString(), w: 'ระบบ', a: 'สร้างข้อมูลตัวอย่าง' });
    return S;
  }
  const K = BRAND.key + 'data-v4'; let S;
  try { S = JSON.parse(localStorage.getItem(K)); } catch (e) { S = null; }
  if (!S || !S.people || !S.bps || !S.budget) seed();
  const save = (who, what) => { if (what) S.log.unshift({ t: new Date().toISOString(), w: who, a: what }); S.log.length = Math.min(S.log.length, 200); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* ใช้ต่อได้โดยไม่จำค่า */ } };
  window.BP = { PILLARS, MAIN, fyOf, dayOf, costOf, spend, GROUPS, SYM, UNITS, base, byId, catOf, symOf, stationIndex, coursesFor, statusOf, planOf, iso, shift, save, get S() { return S; }, reset() { try { localStorage.removeItem(K); } catch (e) {} seed(); save(); } };
})();
