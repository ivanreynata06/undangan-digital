import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createVite } from 'vite';

const PORT = process.env.PORT || 3000;
const DB_FILE = './data/db.json';
fs.mkdirSync('./data', { recursive: true });
const PLANS = { basic: 49000, premium: 99000 };               // harga (Rupiah)
const MT_SERVER = process.env.MIDTRANS_SERVER_KEY || '';
const MT_API = process.env.MIDTRANS_PRODUCTION === 'true'
  ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';

/* ---------- "Database" file JSON (ganti ke Supabase/Firebase saat produksi) ---------- */
const load = () => (fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : {});
const save = (db) => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
const makeSlug = (a, b) =>
  `${a}-${b}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomBytes(2).toString('hex');

const app = express();
app.use(express.json({ limit: '1mb' }));

/* Konfigurasi publik untuk frontend (hanya client key, AMAN) */
app.get('/api/config', (_, res) => res.json({
  midtransClientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  snapUrl: `${MT_API}/snap/snap.js`, plans: PLANS,
}));

/* AI: Claude menulis kata pembuka / doa. API key tersimpan di server. */
app.post('/api/generate', async (req, res) => {
  try {
    const { groom, bride, tone } = req.body;
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6', max_tokens: 400,
        messages: [{ role: 'user', content: `Tulis kata pembuka undangan pernikahan (maks 60 kata, Bahasa Indonesia, nada ${tone || 'elegan dan hangat'}) untuk ${groom} dan ${bride}. Hanya teksnya saja.` }],
      }),
    });
    const j = await r.json();
    res.json({ text: j.content?.[0]?.text?.trim() || '' });
  } catch (e) { res.status(500).json({ error: 'Gagal memanggil Claude' }); }
});

/* Buat order + transaksi Midtrans Snap */
app.post('/api/order', async (req, res) => {
  const { data, plan } = req.body;
  if (!data?.groom || !data?.bride || !PLANS[plan]) return res.status(400).json({ error: 'Data tidak lengkap' });
  const slug = makeSlug(data.groom, data.bride);
  const db = load();
  db[slug] = { slug, data, plan, status: 'pending', rsvp: [], createdAt: Date.now() };
  save(db);
  if (!MT_SERVER) return res.json({ slug, token: null }); // mode uji tanpa pembayaran
  try {
    const r = await fetch(`${MT_API}/snap/v1/transactions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(MT_SERVER + ':').toString('base64') },
      body: JSON.stringify({
        transaction_details: { order_id: slug, gross_amount: PLANS[plan] },
        customer_details: { first_name: data.groom, email: data.email || undefined },
        item_details: [{ id: plan, price: PLANS[plan], quantity: 1, name: `Undangan Digital ${plan}` }],
      }),
    });
    const j = await r.json();
    if (!j.token) return res.status(502).json({ error: j.error_messages?.join(', ') || 'Midtrans menolak' });
    res.json({ slug, token: j.token });
  } catch (e) { res.status(500).json({ error: 'Gagal terhubung ke Midtrans' }); }
});

/* Webhook Midtrans: verifikasi tanda tangan, lalu aktifkan undangan */
app.post('/api/midtrans/notify', (req, res) => {
  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = req.body;
  const expected = crypto.createHash('sha512').update(order_id + status_code + gross_amount + MT_SERVER).digest('hex');
  if (expected !== signature_key) return res.status(403).end();
  const db = load();
  if (db[order_id]) {
    const ok = ['settlement', 'capture'].includes(transaction_status) && fraud_status !== 'deny';
    if (ok) db[order_id].status = 'paid';
    else if (['expire', 'cancel', 'deny'].includes(transaction_status)) db[order_id].status = 'failed';
    save(db);
  }
  res.json({ ok: true });
});

/* Ambil undangan (hanya jika lunas, atau mode pratinjau) */
app.get('/api/invitation/:slug', (req, res) => {
  const inv = load()[req.params.slug];
  if (!inv) return res.status(404).json({ error: 'Tidak ditemukan' });
  const preview = req.query.preview === '1' && inv.status !== 'paid';
  if (inv.status !== 'paid' && !preview) return res.status(402).json({ error: 'Belum dibayar' });
  res.json({ data: inv.data, plan: inv.plan, status: inv.status, wishes: inv.rsvp.slice(-30).reverse() });
});

/* RSVP & ucapan tamu */
app.post('/api/rsvp/:slug', (req, res) => {
  const db = load(); const inv = db[req.params.slug];
  if (!inv) return res.status(404).end();
  const { name, attend, msg } = req.body;
  if (!name) return res.status(400).end();
  inv.rsvp.push({ name: String(name).slice(0, 60), attend: !!attend, msg: String(msg || '').slice(0, 300), at: Date.now() });
  save(db); res.json({ ok: true });
});

/* Vite berjalan di dalam server yang sama → 1 proses saja (cocok untuk StackBlitz) */
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist'));
  app.get('*', (_, res) => res.sendFile(process.cwd() + '/dist/index.html'));
} else {
  const vite = await createVite({ server: { middlewareMode: true, hmr: false }, appType: 'spa' });
  // Ganti klien HMR Vite dengan versi kosong supaya halaman tidak reload terus di StackBlitz
  app.get('/@vite/client', (_, res) => res.type('js').send(
    'export const createHotContext=()=>({accept(){},dispose(){},prune(){},on(){},send(){}});export const updateStyle=()=>{};export const removeStyle=()=>{};'
  ));
  app.use(vite.middlewares);
}
app.listen(PORT, () => console.log('Jalan di port', PORT));
