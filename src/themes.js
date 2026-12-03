/* Dipakai bersama oleh server (validasi harga) dan browser (tampilan). Ubah harga & fitur DI SINI. */
export const THEMES = {
  emerald:  { name: 'Emerald Gold',   metal: '#d9b45b', dust: '#ecd699', dustSize: 0.03,  swatch: ['#1d3a31', '#d9b45b'] },
  ivory:    { name: 'Ivory Garden',   metal: '#b98e3c', dust: '#b98e3c', dustSize: 0.03,  swatch: ['#f1e8da', '#b98e3c'] },
  rose:     { name: 'Rose Quartz',    metal: '#e3a995', dust: '#f4cbbd', dustSize: 0.045, swatch: ['#4a2b33', '#e3a995'] },
  midnight: { name: 'Midnight Pearl', metal: '#cfd8ee', dust: '#dfe6fa', dustSize: 0.03,  swatch: ['#18223f', '#cfd8ee'] },
};
export const PLANS = {
  basic: { name: 'Basic', price: 49000, photos: 1, ai: false, customSlug: false, themes: ['emerald', 'ivory'],
    perks: ['2 tema pilihan', '1 foto sampul', 'RSVP & ucapan tamu'] },
  premium: { name: 'Premium', price: 99000, photos: 6, ai: true, customSlug: false, themes: ['emerald', 'ivory', 'rose', 'midnight'],
    perks: ['Semua 4 tema', '6 foto + galeri', 'Percantik foto dengan AI', 'RSVP & ucapan tamu'] },
  exclusive: { name: 'Exclusive', price: 179000, photos: 12, ai: true, customSlug: true, themes: ['emerald', 'ivory', 'rose', 'midnight'],
    perks: ['Semua tema', '12 foto + galeri', 'Percantik foto dengan AI', 'Link kustom (nama-kalian)', 'RSVP & ucapan tamu'] },
};
