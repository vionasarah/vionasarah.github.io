// CERITA: semua kalimat di game ada di sini. Ubah sesukamu!
// Bentuknya: ['Nama pembicara', 'Kalimat'].  {nama} diganti nama pemain.
// Kata Jerman ditulis {Jerman|artinya}, dan otomatis masuk ke buku catatan.
export const CERITA = {
  // ---------- PASAR LOAK ----------
  mulai: [
    ['', 'Kassel, akhir November. Tiga bulan sejak {nama} pindah ke Jerman untuk kuliah vokasi.'],
    ['{nama}', 'Lampu kamar kosku mati lagi. Kata teman sekelas, di {Flohmarkt|pasar loak} semuanya murah.'],
  ],
  lampu: [
    ['Herr Yılmaz', '{Guten Morgen|Selamat pagi}! Cari apa, Nak? Radio? Jam? Setrika yang lebih tua dari saya?'],
    ['{nama}', 'Lampu meja. Yang murah, kalau ada.'],
    ['Herr Yılmaz', 'Lima euro, dan dia sudah setia tiga puluh tahun. Tapi kabelnya harus saya ganti dulu.'],
    ['Herr Yılmaz', 'Lihat-lihat saja dulu. Nanti saya panggil.'],
  ],
  lampuLagi: [['Herr Yılmaz', 'Sabar, sabar. Kabel tidak suka diburu-buru.']],
  buku: [
    ['Penjual buku', 'Dongeng Grimm, cetakan tua. Kamu tahu mereka pernah tinggal di kota ini?'],
    ['{nama}', 'Di Kassel?'],
    ['Penjual buku', 'Bertahun-tahun. Banyak {Märchen|dongeng} mereka dikumpulkan di sini, dari orang-orang yang masih ingat ceritanya.'],
    ['Penjual buku', 'Itu bagian terpentingnya, menurut saya. Harus ada yang ingat.'],
  ],
  omaBelum: [['{nama}', 'Figur kayu… cantik sekali. Tapi aku cari lampu dulu, sebelum kehabisan.']],
  pengunjung: [['Pengunjung', 'Saya ke sini tiap Sabtu dan tidak pernah beli apa-apa. Saya cuma suka mendengar orang menawar.']],
  oma1: [
    ['{nama}', 'Semua meja di sini ramai. Cuma meja ini yang tidak ada labelnya. Kecuali satu.'],
    ['{nama}', '"{Unverkäuflich|tidak dijual}". Barang di pasar, tapi tidak dijual?'],
    ['Oma Liesel', 'Kamu orang pertama hari ini yang membaca tulisannya sampai habis.'],
    ['Oma Liesel', 'Suamiku yang membuatnya. Emil. Empat puluh tahun dia berjualan di meja ini.'],
    ['Oma Liesel', 'Sekarang aku duduk di sini tiap Sabtu. Supaya mejanya tidak kosong.'],
  ],
  panggil: [['Herr Yılmaz', 'NAK! LAMPUNYA SUDAH JADI!']],
  jatuh1: [
    ['{nama}', 'Maaf! Maaf, ranselku… aku tidak lihat…'],
    ['{nama}', 'Pecahannya. Tadi pecahannya terbang. Oma lihat, kan?'],
    ['Oma Liesel', '…'],
    ['{nama}', 'Dia tidak melihatnya. Tidak ada yang melihatnya selain aku.'],
  ],
  jatuh2: [
    ['{nama}', 'Aku ganti. Berapa pun harganya, aku cicil.'],
    ['Oma Liesel', 'Ini tidak bisa dibeli lagi, Nak. Tangan yang membuatnya sudah tidak ada.'],
    ['{nama}', 'Kalau begitu izinkan aku memperbaikinya. Tolong.'],
    ['Oma Liesel', 'Kamu gemetar. Emil juga begitu waktu memecahkan vas ibuku.'],
    ['Oma Liesel', 'Bawalah. Tapi kembalikan sebelum {Heiligabend|malam Natal}. Itu malam kami biasa memajangnya bersama.'],
  ],
  // ---------- KAMAR KOS ----------
  kos: [
    ['', 'Malamnya, di kamar kos.'],
    ['{nama}', 'Dua belas meter persegi, dan masih terasa kosong.'],
  ],
  laptop: [
    ['{nama}', 'Tugas kuliah: cari satu baris yang janggal di antara ribuan catatan jaringan.'],
    ['{nama}', 'Dosenku bilang, jangan cari yang salah. Cari dulu polanya, nanti yang janggal kelihatan sendiri.'],
  ],
  jendela: [['{nama}', 'Salju. Di rumah sekarang pasti sudah pagi, dan ibu sedang menyapu halaman.']],
  kasur: [['{nama}', 'Belum bisa tidur. Kotak itu ada di kepalaku terus.']],
  foto: [['{nama}', 'Foto keluarga waktu di bandara. Semua tersenyum, dan mata semua orang merah.']],
  rak: [['{nama}', 'Rak kosong bawaan kamar. Aku belum punya apa pun untuk dipajang.']],
  rakIsi: [['{nama}', 'Rapunzel sudah berdiri di sini. Kamar ini mulai punya cerita.']],
  meja: [
    ['{nama}', 'Lampunya menyala. Terima kasih, Herr Yılmaz.'],
    ['{nama}', 'Oke. Kita lihat separah apa.'],
  ],
  rapunzel: [
    ['{nama}', 'Rapunzel. Kepangnya patah. Potongannya tidak ada di kotak.'],
    ['{nama}', 'Ada ukiran kecil di alasnya. "Trendelburg". Nama kota?'],
  ],
  putri: [['{nama}', 'Putri Tidur. Ada lubang kecil di tangannya, seukuran tangkai bunga. Di alasnya: "Sababurg".']],
  seruling: [['{nama}', 'Peniup Seruling, tanpa serulingnya. Di alasnya: "Hameln".']],
  musisi: [['{nama}', 'Keledai, anjing, kucing. Yang paling atas hilang. Di alasnya: "Bremen".']],
  perantau: [['{nama}', 'Yang ini tidak pecah. Tapi tidak punya wajah, dan alasnya kosong. Belum selesai dibuat?']],
  pola: [
    ['{nama}', 'Empat figur, empat bagian hilang, empat nama kota. Itu bukan kebetulan. Itu pola.'],
    ['Suara kecil', 'Aku mau pulang…'],
    ['{nama}', '…'],
    ['{nama}', 'Oke. Itu tidak ada di materi kuliah.'],
    ['{nama}', 'Di dasar kotak ada kertas terlipat. Peta perjalanan Emil.'],
  ],
  // ---------- KERETA ----------
  kereta: [
    ['', 'Sabtu pagi, kereta dari Kassel ke arah utara.'],
    ['Pesan dari Ibu', 'Sudah makan? Jangan lupa pakai baju tebal.'],
    ['{nama}', 'Sudah, Bu. Aku lagi jalan-jalan.'],
    ['Pesan dari Ibu', 'Sama siapa?'],
    ['{nama}', 'Sama Rapunzel. Panjang ceritanya.'],
    ['', 'Turun di Hofgeismar-Hümme, lalu naik bus menuju Trendelburg.'],
  ],
  // ---------- TRENDELBURG ----------
  tiba: [
    ['{nama}', 'Itu menaranya. Persis seperti di gambar Emil.'],
    ['{nama}', 'Di petanya ada catatan: "Tiga pita, seperti musim dingin pertama kita. Ikat dari simpul yang paling sedikit."'],
  ],
  penjaga: [
    ['Frau Brandt', '{Willkommen|Selamat datang}. Hati-hati, halamannya licin.'],
    ['{nama}', 'Apa Anda kenal Emil? Pembuat figur kayu dari Kassel.'],
    ['Frau Brandt', 'Emil dan Liesel! Tiap musim dingin mereka ke sini, dan selalu mengikat tiga pita. Satu di {Bank|bangku} luar tembok, satu di {Brunnen|sumur}, satu di {Linde|pohon tilia}.'],
    ['Frau Brandt', 'Sudah lama mereka tidak datang. Pitanya tidak pernah saya lepas.'],
  ],
  penjagaLagi: [['Frau Brandt', 'Bangku di luar tembok, sumur, dan pohon tilia di halaman. Coba dekati satu-satu.']],
  penjagaPuas: [['Frau Brandt', 'Sampaikan salam saya untuk Liesel. Bilang, menaranya masih menunggu.']],
  pitaMerah: [
    ['{nama}', 'Ada ukiran di bangku ini. "E + L". Di sebelahnya, pita merah.'],
    ['{nama}', 'Pita merah, dua simpul.'],
  ],
  pitaBiru: [['{nama}', 'Terikat di tiang sumur, sudah pudar kena cuaca. Pita biru, tiga simpul.']],
  pitaKuning: [['{nama}', 'Di dahan paling rendah. Mungkin Liesel yang mengikatnya. Pita kuning, satu simpul.']],
  pitaLengkap: [['{nama}', 'Tiga pita. Sekarang ke kaki menara, di bawah jendela itu.']],
  menaraBelum: [['{nama}', 'Menaranya tinggi sekali. Dari jendela itu menjuntai tali kosong, seperti menunggu dikepang.']],
  kepangMulai: [
    ['{nama}', 'Tiga pita, satu kepang. Kata Emil, mulai dari simpul yang paling sedikit.'],
  ],
  kepangSalah: ['Terlepas. Coba hitung lagi simpulnya.', 'Bukan yang itu. Urutannya dari simpul paling sedikit.', 'Pelan-pelan. Satu simpul, dua simpul, tiga simpul, lalu ulangi.'],
  rapunzelMuncul: [
    ['Rapunzel', 'Biasanya mereka memanggilku supaya rambutku turun. Kamu malah mengepangnya.'],
    ['{nama}', 'Maaf. Aku yang menjatuhkanmu.'],
    ['Rapunzel', 'Aku tahu. Aku juga yang paling dulu sampai ke lantai.'],
    ['Rapunzel', 'Emil mengukirku dari dahan pohon tilia itu. Waktu patah, yang tersisa di ingatanku cuma jalan ke sini.'],
    ['{nama}', 'Kamu mau tinggal di sini saja?'],
    ['Rapunzel', 'Aku tinggal di menara seumur hidup, dan yang kurindukan ternyata bukan menaranya. Tapi orang yang datang.'],
    ['Rapunzel', 'Bawa aku pulang. Liesel pasti sudah menyiapkan tempatnya.'],
  ],
  dapatKepang: [['', 'Kamu mendapat kepang Rapunzel.']],
  // ---------- PULANG ----------
  pulang: [
    ['', 'Malamnya, kembali di kamar kos.'],
    ['{nama}', 'Kepangnya masih hangat. Tinggal kucocokkan dengan patahannya.'],
  ],
  pasSalah: ['Belum pas. Putar sedikit lagi.'],
  kenangan: [
    ['Rapunzel', 'Lihat. Ini yang kusimpan untuk mereka.'],
    ['', 'Musim dingin, di kaki menara. Emil tidak bisa berdansa, dan Liesel tetap mengajaknya.'],
    ['{nama}', 'Oma harus tahu ini masih ada.'],
  ],
  akhir: [
    ['{nama}', 'Satu sudah pulang. Tiga lagi, sebelum malam Natal.'],
  ],
};
// Tujuan yang tampil di pojok layar
export const TUJUAN = {
  lampu: 'Cari lampu meja di pasar loak', tunggu: 'Sambil menunggu, lihat meja figur kayu', kotak: 'Buka kotaknya di meja belajar',
  periksa: 'Periksa figur-figurnya', peta: 'Pilih kota di peta', pita: 'Cari tiga pita milik Emil dan Liesel', menara: 'Pergi ke kaki menara',
  kepang: 'Kepang pitanya sesuai urutan simpul', pasang: 'Pasang kepang Rapunzel', bebas: 'Jelajahi kamarmu, atau buka peta di meja',
};
