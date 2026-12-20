/* =========================================
   DormChef - data.js
   Semua data dummy ada di sini.
   Mau menambah data? Tambah objek baru di array,
   tampilan di halaman otomatis ikut bertambah.
   ========================================= */

/* ---------- Pilihan alat masak ----------
   Dipakai di: filter katalog dan form tambah makanan */
const DAFTAR_ALAT = ["Rice Cooker", "Panci Listrik", "Air Fryer"];

/* ---------- Ongkos kirim (kalau pembeli memilih diantar) ---------- */
const ONGKIR_ANTAR = 3000;

/* ---------- Akun demo ----------
   Supaya bisa langsung coba login tanpa daftar dulu.
   Akun baru yang didaftarkan disimpan di localStorage (lihat script.js). */
const AKUN_DEMO = {
  nama: "Anisa Rahmawati",
  email: "anisa.rahma@ui.ac.id",
  sandi: "123456",
  bergabung: "2026-01-15"
};

/* ---------- Daftar makanan ----------
   Dipakai di: katalog, hero, favorit, detail, pesan.

   Setiap makanan punya 2 "saklar":
     bisaMasak = true  -> pembuat membagikan resep (ada tombol Mulai Masak)
     bisaBeli  = true  -> pembuat menjual makanan  (ada tombol Beli)
   Boleh true semua, atau salah satu saja.

   Kalau bisaMasak : isi waktu, biaya (estimasi biaya bahan), bahan, langkah
   Kalau bisaBeli  : isi harga, stok, gizi, lokasi, jam, serahTerima, tahan, catatan
   serahTerima = "ambil" (ambil di tempat), "antar", atau "keduanya"

   gambar = link (URL) gambar. Foto dari Wikimedia Commons (lisensi bebas).
   Ganti dengan link foto milikmu kapan saja. */
const MAKANAN = [
  {
    id: "r1",
    nama: "Nasi Liwet Rice Cooker Teri",
    deskripsi: "Gurih wangi rempah dengan taburan teri krispi.",
    alat: "Rice Cooker",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/Nasi_Liwet_Solo.jpg?width=600",
    bisaMasak: true,
    bisaBeli: true,
    // --- data resep ---
    waktu: 20,
    biaya: 9500,
    bahan: ["1 cup beras", "2 sdm ikan teri", "2 siung bawang putih", "1 lembar daun salam", "Garam secukupnya"],
    langkah: ["Cuci beras, masukkan ke rice cooker.", "Tambah air, bawang, salam, garam.", "Tekan cook sampai matang.", "Aduk rata, taburi teri goreng."],
    // --- data penjualan ---
    penjual: "Dapur Anisa",
    harga: 12000,
    stok: 8,
    kkal: 380, protein: 18, karbo: 62, lemak: 7,
    lokasi: "Kos Melati, Jl. Margonda Raya No. 12",
    jam: "16.00 - 20.00",
    serahTerima: "keduanya",
    tahan: 6,
    catatan: "Mengandung ikan teri (seafood)."
  },
  {
    id: "r2",
    nama: "Tahu Tempe Ungkep Gurih",
    deskripsi: "Lauk murah meriah, bumbunya meresap.",
    alat: "Rice Cooker",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/Tahu_digoreng.JPG?width=600",
    bisaMasak: false,
    bisaBeli: true,
    bahan: [],
    langkah: [],
    penjual: "Warung Bu Tika",
    harga: 6000,
    stok: 12,
    kkal: 240, protein: 16, karbo: 14, lemak: 14,
    lokasi: "Gang Kenanga No. 5, belakang kampus",
    jam: "10.00 - 21.00",
    serahTerima: "ambil",
    tahan: 8,
    catatan: "Mengandung kedelai."
  },
  {
    id: "r3",
    nama: "Omelet Mie Telur",
    deskripsi: "Mie instan jadi omelet tebal, kenyang dan irit.",
    alat: "Rice Cooker",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/Mi_Goreng_GM.jpg?width=600",
    bisaMasak: true,
    bisaBeli: false,
    waktu: 10,
    biaya: 6000,
    bahan: ["1 bungkus mie instan", "2 butir telur", "1 sdm bumbu mie", "Daun bawang"],
    langkah: ["Rebus mie setengah matang, tiriskan.", "Campur dengan telur dan bumbu.", "Tuang ke rice cooker, masak 10 menit."],
    kkal: 310, protein: 14, karbo: 38, lemak: 12
  },
  {
    id: "r4",
    nama: "Ayam Krispi Sambal Korek",
    deskripsi: "Garing di luar, empuk di dalam, minim minyak.",
    alat: "Air Fryer",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/Ayam_goreng_kalasan.JPG?width=600",
    bisaMasak: true,
    bisaBeli: true,
    waktu: 18,
    biaya: 11000,
    bahan: ["200 g ayam", "Tepung bumbu", "5 cabai rawit", "2 siung bawang putih", "Garam"],
    langkah: ["Balur ayam dengan tepung bumbu.", "Air fryer 180 derajat selama 15 menit.", "Ulek cabai, bawang, garam jadi sambal.", "Sajikan ayam dengan sambal."],
    penjual: "Fryer Corner",
    harga: 15000,
    stok: 5,
    kkal: 320, protein: 26, karbo: 18, lemak: 16,
    lokasi: "Kos Putra Mawar, Jl. Kukusan Teknik",
    jam: "11.00 - 19.00",
    serahTerima: "antar",
    tahan: 4,
    catatan: "Pedas. Sambal bisa dipisah, tulis di catatan pesanan."
  },
  {
    id: "r5",
    nama: "Omelet Sayur Lipat Keju",
    deskripsi: "Protein tinggi dan kaya serat wortel kubis.",
    alat: "Panci Listrik",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/Omlette-fold.jpg?width=600",
    bisaMasak: false,
    bisaBeli: true,
    bahan: [],
    langkah: [],
    penjual: "Dapur Anisa",
    harga: 8000,
    stok: 0, // contoh stok habis
    kkal: 270, protein: 15, karbo: 8, lemak: 20,
    lokasi: "Kos Melati, Jl. Margonda Raya No. 12",
    jam: "06.00 - 10.00",
    serahTerima: "keduanya",
    tahan: 3,
    catatan: "Mengandung telur dan susu (keju)."
  },
  {
    id: "r6",
    nama: "Sup Ayam Tahu Bening",
    deskripsi: "Kuah kaldu segar penghangat saat tugas menumpuk.",
    alat: "Panci Listrik",
    gambar: "https://commons.wikimedia.org/wiki/Special:FilePath/KFC_Chicken_Soup.jpg?width=600",
    bisaMasak: true,
    bisaBeli: true,
    waktu: 12,
    biaya: 8500,
    bahan: ["100 g ayam suwir", "3 potong tahu", "1 wortel", "Bawang putih dan garam", "400 ml air"],
    langkah: ["Rebus air dengan bawang putih.", "Masukkan ayam, wortel, dan tahu.", "Masak 10 menit, beri garam."],
    penjual: "Warung Bu Tika",
    harga: 11000,
    stok: 4,
    kkal: 220, protein: 20, karbo: 10, lemak: 8,
    lokasi: "Gang Kenanga No. 5, belakang kampus",
    jam: "10.00 - 21.00",
    serahTerima: "keduanya",
    tahan: 5,
    catatan: "Mengandung kedelai."
  }
];

/* ---------- Slide hero (landing page) ----------
   Makanan di sisi kanan hero diambil acak dari MAKANAN di atas */
const HERO = [
  {
    tag: "Sahabat Masak Anak Kos No. 1",
    judul: "Masak Hemat dan Bergizi di Kamar Kos",
    deskripsi: "Menu lezat ramah kantong akhir bulan, cukup modal rice cooker dan dipandu asisten AI."
  },
  {
    tag: "Malas Masak? Tinggal Beli",
    judul: "Masak Sendiri atau Beli dari Sesama Anak Kos",
    deskripsi: "Ikuti resepnya, atau pesan langsung makanan buatan teman kosmu. Semua ada di satu tempat."
  },
  {
    tag: "Cuma Modal Satu Alat",
    judul: "Rice Cooker, Panci Listrik, Air Fryer",
    deskripsi: "Semua menu bisa dimasak tanpa kompor besar dan tanpa ribet cuci piring."
  }
];
