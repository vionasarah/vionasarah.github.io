/* Semua isian tinggal di perangkat pengunjung. Tidak ada yang dikirim ke mana pun. */
const ISIAN = [
  ['brand', 'Nama brand', '', 'NAMA BRAND', 'Kopi Senja'],
  ['produk', 'Produkmu', '', 'PRODUK', 'kopi susu botolan'],
  ['pembeli', 'Siapa yang beli', '', 'PEMBELI', 'pekerja kantor umur 20-35'],
  ['kesan', 'Kesan yang kamu mau', 'Tiga kata cukup.', 'KESAN', 'hangat, segar, rapi'],
  ['awal', 'Ceritanya mulai dari mana', 'Bahan asal atau tahap paling awal.', 'AWAL CERITA', 'biji kopi di kebun'],
  ['tahap', 'Tahap pembuatannya', 'Berurutan, 3 sampai 5 tahap.', 'TAHAP PEMBUATAN', 'dipetik, disangrai, digiling, diseduh, dibotolkan', 1],
  ['buka', 'Gerakan di pembuka', 'Apa yang terjadi pada produkmu?', 'GERAKAN PEMBUKA', 'susu dituang ke kopi, es jatuh, botol tertutup', 1],
  ['judul', 'Judul besar di web', 'Paling enak 2 sampai 5 kata.', 'JUDUL WEB', 'Dari kebun ke botol'],
  ['varian', 'Pilihan varian', '', 'VARIAN', 'original, gula aren, vanila'],
  ['tambahan', 'Pilihan tambahan', '', 'TAMBAHAN', 'es, oat milk, extra shot'],
  ['harga', 'Harga', '', 'HARGA', 'mulai Rp18.000'],
  ['pesan', 'Pesan lewat mana', '', 'CARA PESAN', 'WhatsApp'],
];
/* {kunci} terisi dari form. [KURUNG] diisi nanti, setelah melihat hasilnya. */
const PROMPT = [
  ['Rencana dulu, jangan coding', `Aku mau bikin web satu halaman untuk produkku.

Brand: {brand}
Produk: {produk}
Pembeli: {pembeli}
Kesan: {kesan}
Cerita mulai dari: {awal}
Tahap pembuatan: {tahap}
Pilihan: {varian}
Tambahan: {tambahan}
Harga: {harga}
Pesan lewat: {pesan}

Ceritanya satu perjalanan yang nyambung, dari {awal} sampai jadi {produk}. Saat layar digeser, benda dari satu bagian pindah ke bagian berikutnya, jadi tidak terasa seperti potongan halaman yang terpisah.

Jangan tulis kode dulu. Kasih aku:
1. Urutan bagian dari atas sampai bawah, dan apa yang terjadi di tiap bagian
2. Benda yang menyambungkan tiap bagian
3. Usulan warna untuk tiap bagian dan jenis hurufnya
4. Bagian mana yang bisa disentuh atau dimainkan pengunjung

Pakai bahasa sederhana. Tunggu aku setuju sebelum lanjut.`, 'Baca rencananya sampai habis. Mengubah rencana jauh lebih cepat daripada mengubah web yang sudah jadi.'],
  ['Prototipe polos', `Aku setuju dengan rencananya. Sekarang buat versi abu-abu dulu: bentuk sederhana, tanpa foto dan tanpa hiasan.

Tujuannya cuma mengetes gerakan dan urutan cerita. Pastikan:
- gerakannya halus saat digeser turun, dan kembali benar saat digeser naik
- perpindahan antar bagian terasa nyambung
- nyaman dilihat di HP

Tunjukkan hasilnya dan sebutkan bagian yang menurutmu masih lemah.`, 'Memang jelek, dan memang harusnya begitu. Yang dinilai baru gerakannya.'],
  ['Pilih tampilan produknya', `Gerakannya sudah cocok. Sekarang tentukan tampilan {produk}.

Buat 4 pilihan tampilan, beri nama A, B, C, D. Bedanya harus jelas, misalnya di warna, bahan, atau kemasannya. Tampilkan berdampingan dengan ukuran dan cahaya yang sama supaya gampang dibandingkan.

Tampilannya harus seperti foto asli: teksturnya kelihatan, cahayanya wajar, dan terasa {kesan}.

Tunggu aku pilih satu.`, 'Kalau kamu punya foto produknya, lampirkan di sini.'],
  ['Pasang gambar aslinya', `Aku pilih yang [A / B / C / D]. Pakai itu sebagai tampilan utama di seluruh web.

Ganti semua bentuk abu-abu dengan gambar yang realistis, mengikuti tahap ini: {tahap}.

Tiap bagian punya warna latar sendiri, sesuai rencana yang sudah kita setujui. Perpindahan warnanya lembut, jangan terpotong. Arah cahaya semua gambar harus sama.

Jangan ubah gerakan yang sudah aku setujui.`, 'Ganti [A / B / C / D] dengan pilihanmu.'],
  ['Pembuka yang bergerak', `Buat pembukanya bergerak sejak detik pertama, sekitar 6 sampai 8 detik.

Urutannya: {produk} muncul dalam bentuk polos, lalu {buka}. Setelah itu tetap ada gerakan kecil yang alami, jangan diam total.

Judulnya "{judul}" muncul huruf demi huruf, mulai sebelum 1 detik. Di layar lebar: tulisan di kiri, produk di kanan. Di HP: produk di atas, tulisan di bawah, jaraknya rapat.

Tombol pesan harus cepat kelihatan. Jangan tunggu animasinya selesai.`, 'Ini bagian yang paling banyak aku revisi. Sabar di sini.'],
  ['Pilih sendiri dan pesan', `Tambahkan dua bagian di akhir:

1. Racik sendiri: pengunjung memilih varian ({varian}), lalu tambahan ({tambahan}). Gambar produknya langsung berubah.
2. Pesan: pengunjung memilih beberapa produk, melihat rincian dan totalnya, lalu menekan tombol pesan. Pesanannya terbuka di {pesan} dengan isi pesan yang sudah tertulis rapi.

Harga: {harga}. Tombol pesan selalu gampang ditemukan, tapi jangan menutupi isi halaman.`, 'Coba pesan sendiri sampai akhir. Pastikan totalnya benar.'],
  ['Revisi', `Ada yang perlu diperbaiki:

1. Bagian: [NAMA BAGIAN]
   Masalahnya: [contoh: gambar dan tulisan terlalu jauh]
   Maunya: [contoh: gambar di kanan, tulisan di kiri]

2. Bagian: [NAMA BAGIAN]
   Masalahnya: [...]
   Maunya: [...]

Cari tahu dulu penyebabnya, baru perbaiki. Bagian lain yang sudah bagus jangan diubah. Setelah selesai, tunjukkan sebelum dan sesudahnya.`, 'Pakai berkali-kali, kapan saja. Bagian dalam kurung kamu isi setelah melihat hasilnya.'],
  ['Tes sebelum dibagikan', `Tes webnya seperti pengunjung sungguhan di 3 tampilan: HP biasa, HP dalam mode desktop, dan laptop.

Cek:
- semua tombol dan pilihan jalan, termasuk pesan sampai akhir
- hitungan totalnya benar
- tidak ada tulisan yang terpotong atau bertumpuk
- tidak ada jarak kosong yang terlalu besar
- halaman cepat terbuka di HP

Laporkan apa adanya: mana yang lolos, mana yang gagal, dan mana yang belum bisa dites. Perbaiki yang gagal, lalu tes lagi.`, 'Tetap buka sendiri di HP-mu juga.'],
  ['Siap online', `Siapkan web {brand} supaya bisa aku online-kan sendiri di Cloudflare Pages.

Kasih aku satu file zip yang isinya lengkap, lalu jelaskan langkah mengunggahnya seperti menjelaskan ke pemula. Pastikan tidak ada kata sandi atau kunci rahasia di dalam filenya.`, 'Setelah online, kirim linknya ke satu teman dulu sebelum diposting.'],
];
const PENDEK = ['Jaraknya terlalu jauh. Rapatkan, dan cek juga di HP.', 'Belum kelihatan seperti foto asli. Perbaiki cahaya dan teksturnya dulu.', 'Gerakannya terlalu cepat. Bikin lebih pelan dan lebih alami.', 'Tulisannya susah dibaca di atas gambar ini.', 'Ini sudah pas. Kunci, jangan diubah lagi.', 'Jelaskan dulu rencanamu. Jangan dikerjakan sebelum aku setuju.'];

const $ = s => document.querySelector(s), KUNCI = 'yoona-prompt-web3d', label = Object.fromEntries(ISIAN.map(i => [i[0], i[3]]));
const buat = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e };
let data = {}; try { data = JSON.parse(localStorage.getItem(KUNCI)) || {} } catch { }
const nilai = k => (data[k] || '').trim(), simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(data)) } catch { } };

for (const [k, nama, ket, , contoh, panjang] of ISIAN) {
  const l = buat('label', '', nama), i = buat(panjang ? 'textarea' : 'input'); l.htmlFor = i.id = 'f-' + k; if (ket) l.append(buat('small', '', ket));
  if (panjang) i.rows = 2; i.placeholder = 'Contoh: ' + contoh; i.value = data[k] || ''; i.oninput = () => { data[k] = i.value; simpan(); isiUlang() };
  const d = buat('div'); d.append(l, i); $('#form').append(d);
}
$('#form').onsubmit = e => e.preventDefault();

const slot = {};
PROMPT.forEach(([judul, teks, tips], n) => {
  const li = buat('li', 'kartu'), atas = buat('div', 'atas'), b = buat('button', 'salin', 'Salin'), t = buat('div', 'teks'); b.type = 'button'; b.setAttribute('aria-label', `Salin prompt ${n + 1}`); b.onclick = () => salin(rakit(teks), b, kosong(teks));
  atas.append(buat('h3', '', `${n + 1}. ${judul}`), b);
  for (const p of teks.split(/(\{\w+\}|\[[^\]]+\])/)) {
    if (p[0] === '{') { const k = p.slice(1, -1), s = buat('button', 'slot'); s.type = 'button'; s.onclick = () => keIsian(k); (slot[k] ||= []).push(s); t.append(s) }
    else if (p[0] === '[') t.append(buat('span', 'nanti', p)); else t.append(p);
  }
  li.append(atas, t, buat('p', 'tips', tips)); $('#prompt').append(li);
});
for (const p of PENDEK) { const li = buat('li'), b = buat('button', 'salin', 'Salin'); b.type = 'button'; b.setAttribute('aria-label', 'Salin: ' + p); b.onclick = () => salin(p, b, 0); li.append(buat('span', '', p), b); $('#pendek').append(li) }

const rakit = t => t.replace(/\{(\w+)\}/g, (_, k) => nilai(k) || `[${label[k]}]`), kosong = t => new Set((t.match(/\{\w+\}/g) || []).filter(m => !nilai(m.slice(1, -1)))).size;
function isiUlang() {
  for (const k in slot) for (const s of slot[k]) { const v = nilai(k); s.textContent = v || `[${label[k]}]`; s.classList.toggle('isi', !!v); s.setAttribute('aria-label', v ? `${v}, ubah` : `Isi ${label[k].toLowerCase()}`) }
  $('#hitung').textContent = `${ISIAN.filter(i => nilai(i[0])).length} dari ${ISIAN.length} terisi`;
}
function keIsian(k) { const i = $('#f-' + k), d = i.parentElement; i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'center' }); d.classList.add('sorot'); setTimeout(() => d.classList.remove('sorot'), 1800) }

let jam; const kabar = t => { const e = $('#info'); e.textContent = t; e.classList.add('ada'); clearTimeout(jam); jam = setTimeout(() => e.classList.remove('ada'), 3200) };
function salinLama(t) { const a = buat('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy') } catch { } a.remove(); return ok }
async function salin(t, b, sisa, pesan) {
  let ok = false; try { await navigator.clipboard.writeText(t); ok = true } catch { ok = salinLama(t) }      // browser di dalam Instagram sering menolak cara pertama
  if (!ok) return kabar('Belum tersalin. Tekan lama teksnya, lalu pilih Salin.');
  if (b) { const asal = b.dataset.asal ||= b.textContent; b.textContent = 'Tersalin'; b.classList.add('sudah'); clearTimeout(b.jam); b.jam = setTimeout(() => { b.textContent = asal; b.classList.remove('sudah') }, 2200) }
  kabar(sisa ? `Tersalin, tapi ${sisa} isian masih kosong.` : pesan || 'Tersalin. Tempel di chat AI-mu.');
}
$('#semua').onclick = () => { const t = PROMPT.map(([j, t], n) => `PROMPT ${n + 1}: ${j}\n\n${rakit(t)}`).join('\n\n----------\n\n'); salin(t, null, kosong(PROMPT.map(p => p[1]).join('')), 'Semua tersalin. Simpan di catatan, lalu kirim satu per satu.') };
$('#hapus').onclick = () => { if (!ISIAN.some(i => nilai(i[0]))) return kabar('Isiannya memang masih kosong.'); if (!confirm('Kosongkan semua isian?')) return; data = {}; simpan(); for (const i of ISIAN) $('#f-' + i[0]).value = ''; isiUlang() };

/* Bilah bawah muncul setelah pembuka, dan minggir saat orang mengetik di HP atau sampai di penutup. */
let buka = true, tutup = false, ketik = false; const atur = () => $('#bilah').classList.toggle('sembunyi', buka || tutup || ketik);
const gulir = () => { buka = scrollY < $('.buka').offsetHeight * .5; atur() }; addEventListener('scroll', gulir, { passive: true }); gulir(); new IntersectionObserver(([e]) => { tutup = e.isIntersecting; atur() }, { rootMargin: '0px 0px -15% 0px' }).observe($('footer'));
const sentuh = matchMedia('(pointer:coarse)').matches; $('#form').addEventListener('focusin', () => { ketik = sentuh; atur() }); $('#form').addEventListener('focusout', () => { ketik = false; atur() });
atur(); isiUlang();
