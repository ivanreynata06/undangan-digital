import { mountScene } from './scene.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const THEMES = { emerald: '#d4af37', burgundy: '#e0b88a', ivory: '#b8860b' };
const api = async (url, body) => {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan'); return j;
};
const setTheme = (t) => { document.body.dataset.theme = t; };

/* ROUTER: /i/<slug> = tampilan undangan; selain itu = halaman pembuat undangan */
const m = location.pathname.match(/^\/i\/([\w-]+)/);
m ? renderInvitation(m[1]) : renderBuilder();

/* ================= HALAMAN PEMBUAT (siapa pun bisa buat) ================= */
async function renderBuilder() {
  setTheme('emerald'); mountScene($('#bg'), THEMES.emerald);
  const cfg = await api('/api/config').catch(() => ({ midtransClientKey: '', snapUrl: '', plans: { basic: 49000, premium: 99000 } }));
  app.innerHTML = `
  <header class="hero"><h1>Aurelia</h1><p>Undangan pernikahan digital 3D. Isi data, bayar, bagikan link — selesai dalam 5 menit.</p></header>
  <main class="card" id="form">
    <h2>Data undangan</h2>
    <div class="grid">
      <label>Nama mempelai pria<input name="groom" placeholder="Raka"></label>
      <label>Nama mempelai wanita<input name="bride" placeholder="Salsa"></label>
      <label>Tanggal & jam<input name="date" type="datetime-local"></label>
      <label>Tempat<input name="venue" placeholder="Hotel Mulia, Jakarta"></label>
      <label>Link Google Maps<input name="map" placeholder="https://maps.google.com/..."></label>
      <label>Email (untuk bukti bayar)<input name="email" type="email"></label>
    </div>
    <label>Kata pembuka <button type="button" class="ghost" id="ai">✦ Tulis dengan AI</button>
      <textarea name="intro" rows="4" placeholder="Tulis sendiri atau minta Claude menuliskannya"></textarea></label>
    <h2>Tema & paket</h2>
    <div class="row" id="themes">${Object.keys(THEMES).map((t) => `<button type="button" class="chip ${t === 'emerald' ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
    <div class="row" id="plans">
      <button type="button" class="plan on" data-p="basic"><b>Basic</b><span>Rp ${cfg.plans.basic.toLocaleString('id')}</span><small>1 tema, RSVP</small></button>
      <button type="button" class="plan" data-p="premium"><b>Premium</b><span>Rp ${cfg.plans.premium.toLocaleString('id')}</span><small>Semua tema, ucapan tamu, nama tamu personal</small></button>
    </div>
    <div class="row"><button class="btn" id="preview" type="button">Lihat pratinjau</button><button class="btn gold" id="pay" type="button">Bayar & publikasikan</button></div>
    <p id="msg" role="status"></p>
  </main>`;
  let theme = 'emerald', plan = 'basic';
  const val = () => Object.fromEntries([...app.querySelectorAll('[name]')].map((e) => [e.name, e.value.trim()]).concat([['theme', theme]]));
  const msg = (t) => ($('#msg').textContent = t);
  $('#themes').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; theme = b.dataset.t; setTheme(theme);
    document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); };
  $('#plans').onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; plan = b.dataset.p;
    document.querySelectorAll('.plan').forEach((c) => c.classList.toggle('on', c === b)); };
  $('#ai').onclick = async () => {
    const d = val(); if (!d.groom || !d.bride) return msg('Isi nama mempelai dulu.');
    msg('Claude sedang menulis…');
    try { $('[name=intro]').value = (await api('/api/generate', d)).text; msg(''); } catch (e) { msg(e.message); }
  };
  const create = async () => { const d = val(); if (!d.groom || !d.bride || !d.date) throw new Error('Nama & tanggal wajib diisi.'); return api('/api/order', { data: d, plan }); };
  $('#preview').onclick = async () => { try { msg('Menyiapkan…'); const o = await create(); open(`/i/${o.slug}?preview=1`, '_blank'); msg('Pratinjau dibuka. Link aktif setelah pembayaran.'); } catch (e) { msg(e.message); } };
  $('#pay').onclick = async () => {
    try {
      msg('Membuka pembayaran…'); const o = await create();
      await new Promise((ok) => { const s = document.createElement('script'); s.src = cfg.snapUrl; s.dataset.clientKey = cfg.midtransClientKey; s.onload = ok; document.head.append(s); });
      window.snap.pay(o.token, {
        onSuccess: () => (location.href = `/i/${o.slug}`),
        onPending: () => msg(`Menunggu pembayaran. Link undangan: ${location.origin}/i/${o.slug}`),
        onError: () => msg('Pembayaran gagal, coba lagi.'), onClose: () => msg('Pembayaran ditutup.'),
      });
    } catch (e) { msg(e.message); }
  };
}

/* ================= TAMPILAN UNDANGAN ================= */
async function renderInvitation(slug) {
  const q = new URLSearchParams(location.search);
  let inv;
  try { inv = await api(`/api/invitation/${slug}?preview=${q.get('preview') || 0}`); }
  catch (e) { app.innerHTML = `<main class="card center"><h2>Undangan belum aktif</h2><p>${esc(e.message)}</p></main>`; return; }
  const d = inv.data, guest = q.get('to') || '';
  setTheme(d.theme); mountScene($('#bg'), THEMES[d.theme] || THEMES.emerald);
  const when = new Date(d.date);
  const dateStr = when.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = when.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const wish = (w) => `<li><b>${esc(w.name)}</b> ${w.attend ? '· hadir' : '· berhalangan'}<br>${esc(w.msg)}</li>`;

  app.innerHTML = `
  ${inv.status !== 'paid' ? '<div class="banner">PRATINJAU — belum dipublikasikan</div>' : ''}
  <section class="cover" id="cover">
    <p>The Wedding of</p><h1>${esc(d.groom)} <i>&amp;</i> ${esc(d.bride)}</h1>
    ${guest ? `<p class="to">Kepada Yth.<br><b>${esc(guest)}</b></p>` : ''}
    <button class="btn gold" id="open">Buka undangan</button>
  </section>
  <div id="content" hidden>
    <section class="panel"><p class="lead">${esc(d.intro || 'Dengan penuh syukur, kami mengundang Anda untuk menyaksikan hari bahagia kami.')}</p></section>
    <section class="panel"><h2>Hari bahagia</h2><p class="big">${esc(dateStr)}</p><p>${esc(timeStr)} WIB</p><p>${esc(d.venue)}</p>
      ${d.map ? `<a class="btn" target="_blank" rel="noopener" href="${esc(d.map)}">Buka peta</a>` : ''}
      <div class="count" id="count"></div></section>
    <section class="panel"><h2>Konfirmasi kehadiran</h2>
      <input id="rn" placeholder="Nama Anda" value="${esc(guest)}">
      <select id="ra"><option value="1">Saya akan hadir</option><option value="">Maaf, tidak bisa hadir</option></select>
      <textarea id="rm" rows="3" placeholder="Ucapan & doa"></textarea>
      <button class="btn gold" id="send">Kirim</button><p id="rs" role="status"></p></section>
    ${inv.plan === 'premium' || true ? `<section class="panel"><h2>Ucapan tamu</h2><ul id="wishes">${inv.wishes.map(wish).join('') || '<li>Jadilah yang pertama memberi ucapan.</li>'}</ul></section>` : ''}
  </div>`;

  $('#open').onclick = () => { $('#cover').classList.add('gone'); $('#content').hidden = false; scrollTo(0, 0); };
  const tick = () => {
    let s = Math.max(0, (when - Date.now()) / 1000);
    const parts = [['hari', 86400], ['jam', 3600], ['menit', 60], ['detik', 1]].map(([l, n]) => { const v = Math.floor(s / n); s -= v * n; return `<div><b>${v}</b>${l}</div>`; });
    $('#count').innerHTML = parts.join('');
  };
  tick(); setInterval(tick, 1000);
  $('#send').onclick = async () => {
    try {
      await api(`/api/rsvp/${slug}`, { name: $('#rn').value, attend: $('#ra').value, msg: $('#rm').value });
      $('#rs').textContent = 'Terima kasih, terkirim!';
      $('#wishes').insertAdjacentHTML('afterbegin', wish({ name: $('#rn').value, attend: $('#ra').value, msg: $('#rm').value }));
    } catch (e) { $('#rs').textContent = 'Nama wajib diisi.'; }
  };
}
