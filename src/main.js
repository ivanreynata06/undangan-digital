import { mountScene } from './scene.js';
import { PLANS, THEMES } from './themes.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const scene = mountScene($('#bg'));
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID');
const fmtDate = (v) => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
const api = async (url, body) => {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan'); return j;
};
const setTheme = (t) => { document.body.dataset.theme = t; scene.setTheme(THEMES[t]); };

/* ---------- FOTO: ubah ukuran, kompres, dan perbaikan otomatis ---------- */
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function toCanvas(src, max = 1400) {
  const img = await loadImg(src), k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
const fileToCanvas = async (f) => { const u = URL.createObjectURL(f); try { return await toCanvas(u); } finally { URL.revokeObjectURL(u); } };
const toUrl = (c) => c.toDataURL('image/jpeg', 0.86);
/* Perbaikan otomatis: atur tingkat terang-gelap, tambah kehangatan & warna, lalu pertajam halus. */
function localEnhance(c) {
  const ctx = c.getContext('2d'), w = c.width, h = c.height, id = ctx.getImageData(0, 0, w, h), d = id.data, hist = new Uint32Array(256), n = w * h;
  for (let i = 0; i < d.length; i += 4) hist[(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0]++;
  let lo = 0, hi = 255, a = 0;
  for (; lo < 255 && (a += hist[lo]) < n * 0.01; lo++);
  for (a = 0; hi > 0 && (a += hist[hi]) < n * 0.01; hi--);
  const sc = 255 / Math.max(1, hi - lo), cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < d.length; i += 4) {
    const r = (d[i] - lo) * sc, g = (d[i + 1] - lo) * sc, b = (d[i + 2] - lo) * sc, l = r * 0.299 + g * 0.587 + b * 0.114;
    d[i] = cl(l + (r - l) * 1.12 + 4); d[i + 1] = cl(l + (g - l) * 1.12 + 1); d[i + 2] = cl(l + (b - l) * 1.12 - 3);
  }
  ctx.putImageData(id, 0, 0);
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tc = t.getContext('2d'); tc.filter = 'blur(1.4px)'; tc.drawImage(c, 0, 0);
  const bl = tc.getImageData(0, 0, w, h).data, o = ctx.getImageData(0, 0, w, h), od = o.data;
  for (let i = 0; i < od.length; i += 4) for (let k = 0; k < 3; k++) od[i + k] = cl(od[i + k] + (od[i + k] - bl[i + k]) * 0.6);
  ctx.putImageData(o, 0, 0); return c;
}

const m = location.pathname.match(/^\/i\/([\w-]+)/);
m ? renderInvitation(m[1]) : renderBuilder();

/* ================= PEMBUAT UNDANGAN (wizard 4 langkah) ================= */
async function renderBuilder() {
  const cfg = await api('/api/config').catch(() => ({ midtransClientKey: '', snapUrl: '' }));
  const S = { step: 0, plan: 'premium', theme: 'emerald', photos: [], d: { groom: '', bride: '', date: '', venue: '', map: '', email: '', intro: '', slug: '' } };
  const STEPS = ['Paket & tema', 'Data acara', 'Foto', 'Tinjau'];
  const plan = () => PLANS[S.plan];
  setTheme(S.theme); scene.setLayout('side');
  app.innerHTML = `<div class="shell"><header class="brand"><b>Aurelia</b><span>Undangan pernikahan digital 3D</span></header>
    <div class="split"><section class="card wiz"><nav id="steps" aria-label="Langkah"></nav><div id="pane"></div><p id="msg" role="status"></p>
    <div class="nav"><button class="btn" id="back">Kembali</button><button class="btn gold" id="next">Lanjut</button></div></section>
    <aside class="pv" id="pv" aria-label="Pratinjau"></aside></div></div>`;
  const msg = (t = '') => ($('#msg').textContent = t);

  function drawPv() {
    const p = S.photos[0]?.url, ini = ((S.d.groom || 'A')[0] + (S.d.bride || 'B')[0]).toUpperCase();
    $('#pv').innerHTML = `<div class="pvcard"><div class="arch" ${p ? `style="background-image:url('${p}')"` : ''}>${p ? '' : `<span>${esc(ini)}</span>`}</div>
      <small>The Wedding of</small><h3>${esc(S.d.groom || 'Mempelai')} <i>&amp;</i> ${esc(S.d.bride || 'Mempelai')}</h3>
      <p>${esc(fmtDate(S.d.date) || 'Tanggal acara')}</p><p>${esc(S.d.venue || 'Tempat acara')}</p></div>`;
  }
  function draw() {
    $('#steps').innerHTML = STEPS.map((s, i) => `<span class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}">${s}</span>`).join('');
    $('#back').style.visibility = S.step ? 'visible' : 'hidden';
    $('#next').textContent = S.step === 3 ? 'Bayar & publikasikan' : 'Lanjut';
    const P = plan(), pane = $('#pane');
    if (S.step === 0) pane.innerHTML = `<h2>Pilih paket</h2><div class="plans">${Object.entries(PLANS).map(([k, p]) =>
        `<button class="plan ${S.plan === k ? 'on' : ''}" data-plan="${k}">${k === 'premium' ? '<em>Terpopuler</em>' : ''}<b>${p.name}</b><span class="price">${rp(p.price)}</span><ul>${p.perks.map((x) => `<li>${x}</li>`).join('')}</ul></button>`).join('')}</div>
      <h2>Pilih tema</h2><div class="themes">${Object.entries(THEMES).map(([k, t]) =>
        `<button class="theme ${S.theme === k ? 'on' : ''}" data-theme-id="${k}"><i style="background:linear-gradient(135deg,${t.swatch[0]},${t.swatch[1]})"></i><b>${t.name}</b><small>${P.themes.includes(k) ? 'Termasuk paket ini' : 'Perlu paket lebih tinggi'}</small></button>`).join('')}</div>`;
    if (S.step === 1) pane.innerHTML = `<h2>Data acara</h2><div class="grid">
      ${[['groom', 'Mempelai pria', 'Raka'], ['bride', 'Mempelai wanita', 'Salsa'], ['venue', 'Tempat', 'Hotel Mulia, Jakarta'], ['map', 'Link Google Maps', 'https://maps.google.com/…'], ['email', 'Email (bukti bayar)', 'nama@email.com']]
        .map(([k, l, ph]) => `<label>${l}<input data-k="${k}" value="${esc(S.d[k])}" placeholder="${ph}"></label>`).join('')}
      <label>Tanggal & jam<input type="datetime-local" data-k="date" value="${esc(S.d.date)}"></label>
      ${P.customSlug ? `<label>Link kustom<input data-k="slug" value="${esc(S.d.slug)}" placeholder="raka-salsa"></label>` : ''}</div>
      <label>Kata pembuka <button type="button" class="ghost" id="ai">Tulis dengan Claude</button>
      <textarea data-k="intro" rows="4" placeholder="Tulis sendiri atau minta Claude menuliskannya">${esc(S.d.intro)}</textarea></label>`;
    if (S.step === 2) pane.innerHTML = `<h2>Foto <small>${S.photos.length}/${P.photos}</small></h2>
      <label class="drop"><input type="file" id="file" accept="image/*" multiple hidden><b>Pilih foto</b><span>Foto pertama jadi foto sampul. JPG atau PNG.</span></label>
      <div class="thumbs">${S.photos.map((p, i) => `<figure><img src="${p.url}" alt="Foto ${i + 1}"><button data-rm="${i}" aria-label="Hapus foto ${i + 1}">×</button>${p.done ? '<em>Diperindah</em>' : ''}</figure>`).join('')}</div>
      ${P.ai ? `<button class="btn gold" id="enh" ${S.photos.length ? '' : 'disabled'}>Percantik foto dengan AI</button><p class="hint">Foto dicerahkan, warnanya diseimbangkan, dan ketajamannya ditingkatkan.</p>`
             : `<p class="hint">Percantik foto dengan AI tersedia di paket Premium dan Exclusive.</p>`}`;
    if (S.step === 3) pane.innerHTML = `<h2>Tinjau</h2><dl class="sum"><dt>Paket</dt><dd>${P.name}</dd><dt>Tema</dt><dd>${THEMES[S.theme].name}</dd>
      <dt>Mempelai</dt><dd>${esc(S.d.groom)} &amp; ${esc(S.d.bride)}</dd><dt>Acara</dt><dd>${esc(fmtDate(S.d.date))}</dd><dt>Foto</dt><dd>${S.photos.length}</dd>
      <dt>Total</dt><dd class="total">${rp(P.price)}</dd></dl><button class="btn" id="prev">Lihat pratinjau penuh</button>`;
    drawPv();
  }

  const pane = $('#pane');
  pane.oninput = (e) => { const k = e.target.dataset.k; if (k) { S.d[k] = e.target.value; drawPv(); } };
  pane.onchange = async (e) => {
    if (e.target.id !== 'file') return;
    const room = plan().photos - S.photos.length;
    if (room <= 0) return msg(`Paket ${plan().name} maksimal ${plan().photos} foto.`);
    for (const f of [...e.target.files].slice(0, room)) { try { S.photos.push({ url: toUrl(await fileToCanvas(f)), done: false }); } catch {} }
    msg(''); draw();
  };
  pane.onclick = async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.plan) { S.plan = t.dataset.plan; if (!plan().themes.includes(S.theme)) { S.theme = plan().themes[0]; setTheme(S.theme); } S.photos = S.photos.slice(0, plan().photos); draw(); }
    else if (t.dataset.themeId) {
      const id = t.dataset.themeId;
      if (!plan().themes.includes(id)) { S.plan = Object.keys(PLANS).find((k) => PLANS[k].themes.includes(id)); msg(`Tema ini ada di paket ${plan().name}, paket otomatis disesuaikan.`); }
      S.theme = id; setTheme(id); draw();
    }
    else if (t.dataset.rm) { S.photos.splice(+t.dataset.rm, 1); draw(); }
    else if (t.id === 'enh') {
      t.disabled = true; msg('Memperindah foto…');
      for (const p of S.photos) {
        if (p.done) continue;
        try { const r = await api('/api/photo/enhance', { image: p.url }), c = await toCanvas(r.image); if (r.mode !== 'ai') localEnhance(c); p.url = toUrl(c); p.done = true; } catch {}
        draw();
      }
      msg('Selesai, foto sudah diperindah.');
    }
    else if (t.id === 'ai') {
      if (!S.d.groom || !S.d.bride) return msg('Isi nama mempelai dulu.');
      msg('Claude sedang menulis…');
      try { S.d.intro = (await api('/api/generate', S.d)).text; draw(); msg(''); } catch (er) { msg('Fitur ini butuh kunci Claude di file .env.'); }
    }
    else if (t.id === 'prev') { try { msg('Menyiapkan…'); const o = await create(); open(`/i/${o.slug}?preview=1`, '_blank'); msg('Pratinjau dibuka di tab baru.'); } catch (er) { msg(er.message); } }
  };
  const create = () => api('/api/order', { plan: S.plan, data: { ...S.d, theme: S.theme, photos: S.photos.map((p) => p.url) } });
  $('#back').onclick = () => { S.step--; msg(); draw(); };
  $('#next').onclick = async () => {
    if (S.step === 1 && (!S.d.groom || !S.d.bride || !S.d.date)) return msg('Nama kedua mempelai dan tanggal wajib diisi.');
    if (S.step < 3) { S.step++; msg(); return draw(); }
    try {
      msg('Menyiapkan…'); const o = await create();
      if (!o.token) { open(`/i/${o.slug}?preview=1`, '_blank'); return msg('Mode uji: pembayaran belum diaktifkan. Pratinjau dibuka di tab baru.'); }
      await new Promise((ok) => { const s = document.createElement('script'); s.src = cfg.snapUrl; s.dataset.clientKey = cfg.midtransClientKey; s.onload = ok; document.head.append(s); });
      window.snap.pay(o.token, {
        onSuccess: () => (location.href = `/i/${o.slug}`),
        onPending: () => msg(`Menunggu pembayaran. Link undangan: ${location.origin}/i/${o.slug}`),
        onError: () => msg('Pembayaran gagal, coba lagi.'), onClose: () => msg('Pembayaran ditutup.'),
      });
    } catch (e) { msg(e.message); }
  };
  draw();
}

/* ================= TAMPILAN UNDANGAN ================= */
async function renderInvitation(slug) {
  const q = new URLSearchParams(location.search);
  let inv;
  try { inv = await api(`/api/invitation/${slug}?preview=${q.get('preview') || 0}`); }
  catch (e) { app.innerHTML = `<main class="card center narrow"><h2>Undangan belum aktif</h2><p>${esc(e.message)}</p></main>`; return; }
  const d = inv.data, guest = q.get('to') || '', ph = d.photos || [], when = new Date(d.date);
  setTheme(d.theme in THEMES ? d.theme : 'emerald'); scene.setLayout('center');
  const wish = (w) => `<li><b>${esc(w.name)}</b> <small>${w.attend ? 'hadir' : 'berhalangan'}</small><p>${esc(w.msg)}</p></li>`;
  app.innerHTML = `${inv.status !== 'paid' ? '<div class="banner">Pratinjau, belum dipublikasikan</div>' : ''}
  <section class="cover" id="cover"><small>The Wedding of</small>
    ${ph[0] ? `<div class="arch big" style="background-image:url('${ph[0]}')"></div>` : ''}
    <h1>${esc(d.groom)} <i>&amp;</i> ${esc(d.bride)}</h1><p>${esc(fmtDate(d.date))}</p>
    ${guest ? `<div class="to">Kepada Yth.<b>${esc(guest)}</b></div>` : ''}<button class="btn gold" id="open">Buka undangan</button></section>
  <div id="content" hidden>
    <section class="panel"><p class="lead">${esc(d.intro || 'Dengan penuh syukur, kami mengundang Anda untuk menyaksikan hari bahagia kami.')}</p></section>
    <section class="panel"><h2>Hari bahagia</h2><p class="big-t">${esc(fmtDate(d.date))}</p><p>${esc(when.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))} WIB</p><p>${esc(d.venue)}</p>
      ${d.map ? `<a class="btn" target="_blank" rel="noopener" href="${esc(d.map)}">Buka peta</a>` : ''}<div class="count" id="count"></div></section>
    ${ph.length > 1 ? `<section class="panel"><h2>Galeri</h2><div class="gallery">${ph.slice(1).map((p, i) => `<img src="${p}" alt="Galeri ${i + 1}" loading="lazy">`).join('')}</div></section>` : ''}
    <section class="panel"><h2>Konfirmasi kehadiran</h2><div class="form">
      <input id="rn" placeholder="Nama Anda" value="${esc(guest)}"><select id="ra"><option value="1">Saya akan hadir</option><option value="">Maaf, tidak bisa hadir</option></select>
      <textarea id="rm" rows="3" placeholder="Ucapan & doa"></textarea><button class="btn gold" id="send">Kirim</button><p id="rs" role="status"></p></div></section>
    <section class="panel"><h2>Ucapan tamu</h2><ul id="wishes">${inv.wishes.map(wish).join('') || '<li>Jadilah yang pertama memberi ucapan.</li>'}</ul></section></div>`;
  $('#open').onclick = () => { $('#cover').classList.add('gone'); $('#content').hidden = false; scrollTo(0, 0); };
  const tick = () => {
    let s = Math.max(0, (when - Date.now()) / 1000);
    $('#count').innerHTML = [['hari', 86400], ['jam', 3600], ['menit', 60], ['detik', 1]].map(([l, n]) => { const v = Math.floor(s / n); s -= v * n; return `<div><b>${v}</b>${l}</div>`; }).join('');
  };
  tick(); setInterval(tick, 1000);
  $('#send').onclick = async () => {
    const body = { name: $('#rn').value, attend: $('#ra').value, msg: $('#rm').value };
    try { await api(`/api/rsvp/${slug}`, body); $('#rs').textContent = 'Terima kasih, terkirim!'; $('#wishes').insertAdjacentHTML('afterbegin', wish(body)); }
    catch { $('#rs').textContent = 'Nama wajib diisi.'; }
  };
}
