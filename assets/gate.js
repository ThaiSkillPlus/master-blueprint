/* หน้าเข้าใช้ช่วงทดลอง: เนื้อหาหลักสูตรเข้ารหัส AES-GCM ไว้ใน data.enc.json รหัสเข้าใช้คือกุญแจถอดรหัส */
(() => {
  const $ = q => document.querySelector(q), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), K = BRAND.key + 'code';
  /* จำรหัสเฉพาะแท็บนี้ ยกเว้นผู้ใช้เลือกให้จำในเครื่อง */
  const T = f => { try { return f(); } catch (e) { return null; } };
  const ss = { get: () => T(() => sessionStorage.getItem(K)) || T(() => localStorage.getItem(K)), set(v, keep) { T(() => v ? sessionStorage.setItem(K, v) : sessionStorage.removeItem(K)); T(() => v && keep ? localStorage.setItem(K, v) : v ? 0 : localStorage.removeItem(K)); } };
  const norm = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  let file;
  async function unlock(code, fresh) {
    file ||= await (await fetch('assets/data.enc.json?v=0.6.0')).json();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
    for (const k of file.keys) {
      let raw;
      try {
        const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(k.salt), iterations: file.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(k.iv) }, kek, un(k.key));
      } catch (e) { continue; }
      const dk = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      window.BP_COURSES = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(file.iv) }, dk, un(file.data))));
      window.BP_RANK = k.rank; window.BP_FRESH = fresh; ss.set(code, fresh && $('#gkeep') && $('#gkeep').checked);
      if (fresh && location.hash) history.replaceState(null, '', location.pathname);
      document.body.classList.remove('locked');
      await add('assets/report.js?v=0.6.0'); await add('assets/config.js?v=0.6.0'); await add('assets/store.js?v=0.6.0'); await add('assets/app.js?v=0.6.0');
      return true;
    }
    return false;
  }
  function form() {
    document.body.classList.add('locked');
    $('#main').innerHTML = BP_COVER();
    const D = $('#gd'), show = () => { D.showModal(); $('#gcode').focus(); };
    $('#enter').onclick = $('#enter2').onclick = show; $('#gx').onclick = () => D.close(); D.onclick = e => { if (e.target === D) D.close(); };
    $('#see').onclick = e => { e.preventDefault(); $('#about').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
    $('#gate').onsubmit = async e => {
      e.preventDefault(); const b = $('#gbtn'), er = $('#gerr'); er.textContent = '';
      if (!window.crypto || !crypto.subtle) { er.textContent = 'เบราว์เซอร์นี้เปิดระบบไม่ได้ ให้เปิดผ่านลิงก์ https ใน Chrome, Safari หรือ Edge รุ่นล่าสุด'; return; }
      b.disabled = true; b.textContent = 'กำลังตรวจรหัส…';
      try { if (await unlock($('#gcode').value, true)) return; er.textContent = 'รหัสไม่ถูกต้อง ลองคัดลอกจากข้อความที่ได้รับแล้ววางอีกครั้ง'; } catch (x) { er.textContent = 'โหลดข้อมูลไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'; }
      b.disabled = false; b.textContent = 'เข้าใช้งาน';
    };
  }
  document.addEventListener('click', e => { if (e.target.closest('#out')) { ss.set(null); location.href = location.pathname; } });
  const c = ss.get();
  c ? unlock(c, false).then(ok => ok || form()).catch(form) : form();
})();
