import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useScroll, useTransform } from 'framer-motion'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Gift, Heart, MapPin, Music, Send, X } from 'lucide-react'

/* ============ 1. DATA — ubah isi undangan HANYA di bagian ini ============ */
// Foto contoh dari Unsplash. Jika satu foto gagal dimuat, gradien senja tampil sebagai cadangan.
const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`
const SUNSET = 'linear-gradient(180deg,#2b2a5e 0%,#8a4f9e 30%,#e0709a 52%,#f4a65e 66%,#3a3566 82%,#132238 100%)'
const DUSK = 'linear-gradient(180deg,#132238 0%,#4a3a78 40%,#d9777f 75%,#f4a65e 100%)'
const DATA = {
  music: '/music.mp3', // taruh file musik di folder public/ dengan nama ini
  date: '2027-06-19T10:00:00+07:00',
  dateLabel: '19 . 06 . 27',
  hero: U('photo-1507525428034-b723cf961d3e'),
  closing: U('photo-1495616811223-4d98c6e9c869'),
  quote: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
  quoteSrc: 'QS. Ar-Rum: 21',
  cover: U('photo-1519741497674-611481863552'),
  groom: { name: 'Raka Pradipia', parents: 'Putra dari Bapak Hendra Pradipta & Ibu Sari Wulandari', ig: 'https://instagram.com/', photo: U('photo-1507003211169-0a1dd7228f2d') },
  bride: { name: 'Nadia Kirana', parents: 'Putri dari Bapak Arief Kirana & Ibu Dewi Lestari', ig: 'https://instagram.com/', photo: U('photo-1544005313-94ddf0286df2') },
  story: [
    { title: 'Pertama Bertemu', text: 'Sebuah senja yang hangat mempertemukan kami, dan sejak itu cerita kami dimulai.', img: U('photo-1511285560929-80b456fea0bc') },
    { title: 'Menjalin Rasa', text: 'Jarak Bandung dan Jakarta terasa dekat lewat surat dan telepon tiap senja.', img: U('photo-1537633552985-df8429e8048b') },
    { title: 'Engagement', text: 'Dua keluarga bertemu di tepi sungai dan merestui langkah kami.', img: U('photo-1465495976277-4387d4b0b4c6') },
  ],
  gallery: [U('photo-1519741497674-611481863552'), U('photo-1511285560929-80b456fea0bc'), U('photo-1537633552985-df8429e8048b'), U('photo-1465495976277-4387d4b0b4c6'), U('photo-1583939003579-730e3918a45a')],
  events: [
    { title: 'Solemnisation', day: 'Sabtu, 19 Juni 2027', time: '10.00 – 11.30 WIB', place: 'Gedung Serbaguna Senja', addr: 'Jl. Kenangan No. 12, Bandung', map: 'https://maps.google.com/?q=Bandung' },
    { title: 'Reception', day: 'Sabtu, 19 Juni 2027', time: '13.00 – 15.00 WIB', place: 'Taman Seine Ballroom', addr: 'Jl. Tepi Sungai No. 7, Bandung', map: 'https://maps.google.com/?q=Bandung' },
  ],
  banks: [{ bank: 'BCA', no: '1234567890', name: 'Raka Pradipia' }, { bank: 'Mandiri', no: '9876543210', name: 'Nadia Kirana' }],
}

/* ============ 2. Helper kecil ============ */
const BTN = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#132238] shadow-lg shadow-black/20 transition hover:brightness-110 active:scale-95'
const BTN_LINE = 'inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/70 px-6 py-2.5 text-sm text-[#D4AF37] transition hover:bg-[#D4AF37]/10 active:scale-95'
const FIELD = 'w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-[#F8F5F0] placeholder:text-[#F8F5F0]/40 outline-none transition focus:border-[#D4AF37]'
const EASE = [0.22, 1, 0.36, 1]
const bg = (url, fallback) => ({ backgroundImage: `url("${url}"), ${fallback}`, backgroundSize: 'cover', backgroundPosition: 'center' })

function usePersist(key, initial) {
  const [v, setV] = useState(() => { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : initial } catch { return initial } })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch {} }, [key, v])
  return [v, setV]
}
const calc = (t) => {
  let s = Math.max(0, Math.floor((new Date(t) - Date.now()) / 1000))
  const d = Math.floor(s / 86400); s -= d * 86400
  const h = Math.floor(s / 3600); s -= h * 3600
  const m = Math.floor(s / 60)
  return [['Hari', d], ['Jam', h], ['Menit', m], ['Detik', s - m * 60]]
}
function useCountdown(t) {
  const [n, setN] = useState(() => calc(t))
  useEffect(() => { const i = setInterval(() => setN(calc(t)), 1000); return () => clearInterval(i) }, [t])
  return n
}
const IgIcon = (p) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
)

/* Muncul naik perlahan saat masuk layar */
const Reveal = ({ children, delay = 0, y = 36, className = '' }) => (
  <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.9, delay, ease: EASE }}>{children}</motion.div>
)
/* Bingkai lengkung ganda */
function Arch({ src, fallback = DUSK, ratio = 'aspect-[3/4]', width = 'w-[76%]' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 50, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-80px' }} transition={{ duration: 1.1, ease: EASE }}
      className={`mx-auto ${width} rounded-t-full border border-[#D4AF37]/60 p-2`}>
      <div className="rounded-t-full border border-[#D4AF37]/30 p-1.5">
        <div role="img" className={`${ratio} w-full rounded-t-full rounded-b-2xl`} style={bg(src, fallback)} />
      </div>
    </motion.div>
  )
}
/* Latar parallax: gambar bergerak lebih lambat dari isi saat di-scroll */
function ParallaxSection({ src, fallback, className = '', children, id }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-9%', '9%'])
  return (
    <section ref={ref} id={id} className={`relative overflow-hidden ${className}`}>
      <motion.div aria-hidden style={{ y, ...bg(src, fallback) }} className="absolute -inset-y-[12%] inset-x-0" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#132238]/45 via-[#132238]/10 to-[#132238]" />
      <div className="relative z-10">{children}</div>
    </section>
  )
}
const Title = ({ small, children }) => (
  <Reveal className="text-center">
    {small && <p className="mb-2 text-[11px] tracking-[0.35em] text-[#F8F5F0]/60">{small}</p>}
    <h2 className="font-display text-4xl text-[#D4AF37]">{children}</h2>
  </Reveal>
)

/* ============ 3. Bagian-bagian halaman ============ */
function Hero({ guest, onOpen }) {
  return (
    <ParallaxSection src={DATA.hero} fallback={SUNSET} className="min-h-[100svh]">
      <div className="flex min-h-[100svh] flex-col items-center justify-between px-6 py-16 text-center">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 1.2 }}
          className="text-[11px] tracking-[0.4em] text-[#F8F5F0]/80">THE WEDDING OF</motion.p>
        <div>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 1.2, ease: EASE }}
            className="font-display text-6xl leading-none text-[#F8F5F0] drop-shadow-lg">
            Raka <span className="text-[#D4AF37]">&amp;</span> Nadia
          </motion.h1>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1, duration: 1 }} className="mx-auto my-5 h-px w-24 bg-[#D4AF37]" />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }}
            className="text-sm tracking-[0.5em] text-[#F8F5F0]">{DATA.dateLabel}</motion.p>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 1 }} className="flex flex-col items-center gap-4">
          {guest && <div className="rounded-2xl border border-white/20 bg-[#132238]/50 px-6 py-3 text-xs text-[#F8F5F0]/80 backdrop-blur">Kepada Yth.<b className="mt-0.5 block text-base font-semibold text-[#F8F5F0]">{guest}</b></div>}
          <button onClick={onOpen} className={BTN}>Buka Undangan</button>
        </motion.div>
      </div>
    </ParallaxSection>
  )
}

function Quote() {
  return (
    <section id="mulai" className="px-8 py-24 text-center">
      <Arch src={DATA.cover} />
      <Reveal delay={0.1} className="mt-12">
        <div className="mx-auto mb-6 h-px w-14 bg-[#D4AF37]" />
        <p className="font-display text-xl italic leading-relaxed text-[#F8F5F0]/90">“{DATA.quote}”</p>
        <p className="mt-4 text-xs tracking-widest text-[#D4AF37]">{DATA.quoteSrc}</p>
      </Reveal>
    </section>
  )
}

function Person({ p, role }) {
  return (
    <div className="px-8 py-14 text-center">
      <Reveal><p className="mb-6 text-[11px] tracking-[0.35em] text-[#F8F5F0]/60">{role}</p></Reveal>
      <Arch src={p.photo} />
      <Reveal delay={0.1} className="mt-8">
        <h3 className="font-display text-4xl text-[#D4AF37]">{p.name}</h3>
        <p className="mx-auto mt-3 max-w-[260px] text-sm leading-relaxed text-[#F8F5F0]/75">{p.parents}</p>
        <a href={p.ig} target="_blank" rel="noopener noreferrer" className={`${BTN_LINE} mt-5`}><IgIcon />Instagram</a>
      </Reveal>
    </div>
  )
}

function Story() {
  const list = { hidden: {}, show: { transition: { staggerChildren: 0.28 } } }
  const item = { hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } } }
  return (
    <section className="px-8 py-20">
      <Title small="PERJALANAN KAMI">Our Story</Title>
      <motion.ul variants={list} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="relative mt-12 ml-3 border-l border-[#D4AF37]/40 pl-8">
        {DATA.story.map((s) => (
          <motion.li key={s.title} variants={item} className="relative mb-12 last:mb-0">
            <span className="absolute -left-[41px] top-1 h-3 w-3 rounded-full bg-[#D4AF37] shadow-[0_0_0_5px_rgba(212,175,55,0.2)]" />
            <h3 className="font-display text-2xl tracking-wider text-[#D4AF37]">{s.title}</h3>
            <p className="mt-1 mb-4 text-sm leading-relaxed text-[#F8F5F0]/75">{s.text}</p>
            <div role="img" aria-label={s.title} className="aspect-[4/3] w-full rounded-2xl shadow-xl shadow-black/30" style={bg(s.img, DUSK)} />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  )
}

function Gallery() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const n = DATA.gallery.length
  const go = (d) => { setDir(d); setI((x) => (x + d + n) % n) }
  return (
    <section className="px-8 py-20">
      <Title small="PRE-WEDDING">Galeri Momen Senja</Title>
      <Reveal className="mt-10">
        <div className="relative mx-auto w-[76%] rounded-t-full border border-[#D4AF37]/60 p-2">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-full rounded-b-2xl">
            <AnimatePresence initial={false} custom={dir}>
              <motion.div key={i} custom={dir} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.3}
                onDragEnd={(_, info) => { if (info.offset.x < -60) go(1); else if (info.offset.x > 60) go(-1) }}
                variants={{ enter: (d) => ({ x: d * 100 + '%', opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (d) => ({ x: d * -100 + '%', opacity: 0 }) }}
                initial="enter" animate="center" exit="exit" transition={{ duration: 0.7, ease: EASE }}
                className="absolute inset-0 cursor-grab" role="img" aria-label={`Foto ${i + 1} dari ${n}`} style={bg(DATA.gallery[i], DUSK)} />
            </AnimatePresence>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-5">
          <button onClick={() => go(-1)} aria-label="Foto sebelumnya" className="rounded-full border border-[#D4AF37]/60 p-2 text-[#D4AF37] transition hover:bg-[#D4AF37]/10"><ChevronLeft size={20} /></button>
          <div className="flex gap-2">{DATA.gallery.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-[#D4AF37]' : 'w-1.5 bg-white/30'}`} />)}</div>
          <button onClick={() => go(1)} aria-label="Foto berikutnya" className="rounded-full border border-[#D4AF37]/60 p-2 text-[#D4AF37] transition hover:bg-[#D4AF37]/10"><ChevronRight size={20} /></button>
        </div>
      </Reveal>
    </section>
  )
}

function SaveDate() {
  const time = useCountdown(DATA.date)
  return (
    <section className="px-8 py-20">
      <Title small="SAVE THE DATE">The Big Day</Title>
      <Reveal className="mt-8 grid grid-cols-4 gap-2 text-center">
        {time.map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-white/10 bg-white/5 py-3">
            <b className="font-display block text-3xl text-[#D4AF37]">{String(v).padStart(2, '0')}</b>
            <span className="text-[10px] text-[#F8F5F0]/60">{l}</span>
          </div>
        ))}
      </Reveal>
      <div className="mt-10 space-y-5">
        {DATA.events.map((e, k) => (
          <Reveal key={e.title} delay={k * 0.15}>
            <article className="rounded-3xl border border-[#D4AF37]/30 bg-white/5 p-6 text-center backdrop-blur">
              <h3 className="font-display text-3xl text-[#D4AF37]">{e.title}</h3>
              <p className="mt-3 flex items-center justify-center gap-2 text-sm"><CalendarDays size={16} className="text-[#D4AF37]" />{e.day}</p>
              <p className="mt-1 text-sm text-[#F8F5F0]/75">{e.time}</p>
              <p className="mt-3 text-sm font-semibold">{e.place}</p>
              <p className="text-xs text-[#F8F5F0]/65">{e.addr}</p>
              <a href={e.map} target="_blank" rel="noopener noreferrer" className={`${BTN_LINE} mt-5`}><MapPin size={16} />View Location</a>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Rsvp() {
  const empty = { name: '', wa: '', address: '', status: 'hadir' }
  const [f, setF] = useState(empty)
  const [list, setList] = usePersist('rsvp', [])
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return setErr('Nama wajib diisi.')
    setErr(''); setList([...list, { ...f, at: Date.now() }]); setF(empty); setDone(true)
    setTimeout(() => setDone(false), 4500)
  }
  const opts = [['hadir', 'Hadir'], ['ragu', 'Masih ragu'], ['tidak', 'Tidak hadir']]
  return (
    <section className="px-8 py-20">
      <Title small="RSVP">Attendance</Title>
      <Reveal className="mt-8">
        <form onSubmit={submit} className="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-6">
          <input className={FIELD} placeholder="Nama lengkap" value={f.name} onChange={set('name')} aria-label="Nama" />
          <input className={FIELD} placeholder="No. WhatsApp" inputMode="tel" value={f.wa} onChange={set('wa')} aria-label="Nomor WhatsApp" />
          <textarea className={FIELD} rows={2} placeholder="Alamat" value={f.address} onChange={set('address')} aria-label="Alamat" />
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Status kehadiran">
            {opts.map(([v, l]) => (
              <button type="button" key={v} role="radio" aria-checked={f.status === v} onClick={() => setF({ ...f, status: v })}
                className={`rounded-2xl border px-2 py-2.5 text-xs transition ${f.status === v ? 'border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#132238]' : 'border-white/15 text-[#F8F5F0]/80'}`}>{l}</button>
            ))}
          </div>
          {err && <p role="alert" className="text-xs text-[#f2a1a1]">{err}</p>}
          <button className={`${BTN} w-full`}>Kirim Konfirmasi</button>
        </form>
      </Reveal>
      <AnimatePresence>
        {done && (
          <motion.div role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="mt-4 flex items-center gap-3 rounded-2xl bg-[#D4AF37] px-4 py-3 text-sm font-medium text-[#132238]">
            <Check size={18} />Terima kasih! Konfirmasi kehadiranmu sudah kami terima.
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'baru saja' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.floor(m / 60)} jam lalu` : `${Math.floor(m / 1440)} hari lalu` }
function GiftWishes() {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(null)
  const [wishes, setWishes] = usePersist('wishes', [
    { name: 'Keluarga Besar', msg: 'Selamat menempuh hidup baru, semoga sakinah, mawaddah, warahmah.', at: Date.now() - 86400000 * 2 },
    { name: 'Sahabat Kampus', msg: 'Bahagia selalu untuk kalian berdua!', at: Date.now() - 3600000 * 5 },
  ])
  const [w, setW] = useState({ name: '', msg: '' })
  useEffect(() => { const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const copy = async (no, k) => {
    try { await navigator.clipboard.writeText(no) } catch { const t = document.createElement('textarea'); t.value = no; document.body.append(t); t.select(); document.execCommand('copy'); t.remove() }
    setCopied(k); setTimeout(() => setCopied(null), 1800)
  }
  const send = (e) => {
    e.preventDefault()
    if (!w.name.trim() || !w.msg.trim()) return
    setWishes([{ ...w, at: Date.now() }, ...wishes]); setW({ name: '', msg: '' })
  }
  return (
    <section className="px-8 py-20">
      <Title small="WEDDING GIFT">Kirim Kado & Doa</Title>
      <Reveal className="mt-6 text-center">
        <p className="mx-auto mb-6 max-w-[300px] text-sm leading-relaxed text-[#F8F5F0]/75">Doa restu Anda adalah hadiah terindah. Namun jika ingin memberi tanda kasih, kami dengan senang hati menerimanya.</p>
        <button onClick={() => setOpen(true)} className={BTN}><Gift size={18} />Send A Gift</button>
      </Reveal>
      <Reveal className="mt-14">
        <h3 className="font-display mb-4 text-center text-3xl text-[#D4AF37]">Send A Wish</h3>
        <form onSubmit={send} className="space-y-3">
          <input className={FIELD} placeholder="Nama" value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} aria-label="Nama" />
          <textarea className={FIELD} rows={3} placeholder="Tulis ucapan & doa" value={w.msg} onChange={(e) => setW({ ...w, msg: e.target.value })} aria-label="Ucapan" />
          <button className={`${BTN} w-full`}><Send size={16} />Kirim Ucapan</button>
        </form>
      </Reveal>
      <ul className="mt-8 max-h-[380px] space-y-3 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {wishes.map((x) => (
            <motion.li layout key={x.at + x.name} initial={{ opacity: 0, y: -16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: EASE }}
              className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><Heart size={14} className="text-[#D4AF37]" />{x.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-[#F8F5F0]/80">{x.msg}</p>
              <p className="mt-2 text-[11px] text-[#F8F5F0]/45">{ago(x.at)}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div role="dialog" aria-modal="true" aria-label="Rekening hadiah" onClick={(e) => e.stopPropagation()}
              initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.95 }} transition={{ duration: 0.4, ease: EASE }}
              className="relative w-full max-w-[420px] rounded-3xl border border-[#D4AF37]/40 bg-[#132238] p-6 text-center">
              <button onClick={() => setOpen(false)} aria-label="Tutup" className="absolute right-4 top-4 text-[#F8F5F0]/60 hover:text-white"><X size={20} /></button>
              <h3 className="font-display mb-4 text-3xl text-[#D4AF37]">Wedding Gift</h3>
              <div className="space-y-3">
                {DATA.banks.map((b, k) => (
                  <div key={b.bank} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#F8F5F0]/60">{b.bank}</p>
                    <p className="my-1 text-xl font-semibold tracking-wider">{b.no}</p>
                    <p className="mb-3 text-xs text-[#F8F5F0]/70">a.n. {b.name}</p>
                    <button onClick={() => copy(b.no, k)} className={BTN_LINE}>{copied === k ? <><Check size={15} />Tersalin</> : <><Copy size={15} />Copy Rekening</>}</button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function Closing() {
  return (
    <ParallaxSection src={DATA.closing} fallback={DUSK} className="min-h-[88svh]">
      <div className="flex min-h-[88svh] flex-col items-center justify-end px-8 pb-16 text-center">
        <Reveal>
          <h2 className="font-display text-5xl text-[#F8F5F0]">Thank You</h2>
          <p className="mx-auto mt-4 max-w-[300px] text-sm leading-relaxed text-[#F8F5F0]/85">Merupakan kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.</p>
          <div className="mx-auto my-5 h-px w-20 bg-[#D4AF37]" />
          <p className="font-display text-4xl tracking-wide text-[#D4AF37]">Raka <span className="text-[#F8F5F0]">&amp;</span> Nadia</p>
        </Reveal>
      </div>
    </ParallaxSection>
  )
}

/* ============ 4. Aplikasi utama ============ */
export default function App() {
  const audio = useRef(null)
  const [playing, setPlaying] = useState(false)
  const guest = useMemo(() => new URLSearchParams(location.search).get('to'), [])
  const play = () => audio.current?.play().then(() => setPlaying(true)).catch(() => {})
  const toggle = () => { const a = audio.current; if (!a) return; if (a.paused) play(); else { a.pause(); setPlaying(false) } }
  const open = () => { document.getElementById('mulai')?.scrollIntoView({ behavior: 'smooth' }); if (audio.current?.paused) play() }
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#070d17]">
        <main className="relative mx-auto w-full max-w-[480px] overflow-x-clip bg-[#132238] font-body text-[#F8F5F0] shadow-2xl shadow-black/50">
          <audio ref={audio} src={DATA.music} loop preload="none" />
          <Hero guest={guest} onOpen={open} />
          <Quote />
          <Person p={DATA.groom} role="THE GROOM" />
          <Person p={DATA.bride} role="THE BRIDE" />
          <Story />
          <Gallery />
          <SaveDate />
          <Rsvp />
          <GiftWishes />
          <Closing />
        </main>
        <button onClick={toggle} aria-label={playing ? 'Jeda musik' : 'Putar musik'} style={{ right: 'max(1rem, calc(50vw - 240px + 1rem))' }}
          className="fixed bottom-5 z-40 grid h-12 w-12 place-items-center rounded-full border border-[#D4AF37] bg-[#132238]/85 text-[#D4AF37] shadow-lg backdrop-blur">
          <Music size={20} className={`spin-slow ${playing ? '' : 'is-paused opacity-60'}`} />
          {!playing && <span aria-hidden className="absolute h-7 w-[2px] rotate-45 rounded bg-[#D4AF37]" />}
        </button>
      </div>
    </MotionConfig>
  )
}
