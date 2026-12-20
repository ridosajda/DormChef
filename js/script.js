/* =========================================
   DormChef - script.js
   Satu file JavaScript untuk semua halaman.
   Bagian paling bawah memilih fungsi yang dijalankan
   sesuai halaman (lihat atribut data-halaman di <body>).

   Daftar isi:
    1. Fungsi bantu
    2. Penyimpanan (localStorage)
    3. Navbar & footer
    4. Kartu makanan
    5. Halaman landing   (index.html)
    6. Halaman katalog   (katalog.html)  -> filter & riwayat pencarian
    7. Halaman detail    (detail.html)
    8. Halaman pesan     (pesan.html)
    9. Halaman riwayat   (riwayat.html)
   10. Halaman favorit   (favorit.html)
   11. Halaman profil    (profil.html)   -> form tambah makanan
   12. Halaman login     (login.html)
   13. Jalankan sesuai halaman
   ========================================= */

/* =========================================
   1. FUNGSI BANTU
   ========================================= */

// Gambar pengganti kalau link gambar rusak
const GAMBAR_CADANGAN = "https://placehold.co/600x400/ee7a24/ffffff?text=DormChef";

// Mengubah teks agar aman dimasukkan ke HTML
function esc(teks) {
  return String(teks)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 9500 -> "Rp 9.500"
function rupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

// Ambil beberapa data secara acak dari sebuah array
function acak(daftar, jumlah) {
  return [...daftar].sort(() => Math.random() - 0.5).slice(0, jumlah);
}

// "2026-12-20T10:30:00.000Z" -> "20 Des 2026, 17.30"
function formatTanggal(iso) {
  return new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

// Nama file halaman yang sedang dibuka, contoh: "pesan.html?id=r1"
function halamanSaatIni() {
  const namaFile = location.pathname.split("/").pop() || "index.html";
  return namaFile + location.search;
}

/* =========================================
   2. PENYIMPANAN (localStorage, pakai async)
   ========================================= */

// Nama-nama "laci" di localStorage
const KUNCI_AKUN = "dormchef_akun";                 // semua akun yang sudah daftar
const KUNCI_USER_AKTIF = "dormchef_user_aktif";     // akun yang sedang login
const KUNCI_MAKANAN_SAYA = "dormchef_makanan_saya"; // makanan buatan pengguna
const KUNCI_TERJUAL = "dormchef_terjual";           // jumlah porsi yang sudah terjual per makanan

async function ambilData(kunci, awal) {
  const teks = localStorage.getItem(kunci);
  return teks ? JSON.parse(teks) : awal;
}

async function simpanData(kunci, nilai) {
  localStorage.setItem(kunci, JSON.stringify(nilai));
}

/* ----- Login -----
   Catatan belajar: di aplikasi sungguhan, sandi TIDAK BOLEH disimpan
   polos di browser dan pengecekan dilakukan di server.
   Di sini dibuat sederhana supaya mudah dipelajari. */

// Akun yang sedang login (null kalau belum login)
function userAktif() {
  const teks = localStorage.getItem(KUNCI_USER_AKTIF);
  return teks ? JSON.parse(teks) : null;
}

async function ambilAkun() {
  return ambilData(KUNCI_AKUN, [AKUN_DEMO]);
}

function masukkanUser(akun) {
  const dataUser = { nama: akun.nama, email: akun.email, bergabung: akun.bergabung };
  localStorage.setItem(KUNCI_USER_AKTIF, JSON.stringify(dataUser));
}

function keluarkanUser() {
  localStorage.removeItem(KUNCI_USER_AKTIF);
}

// Data pribadi (favorit, pesanan, riwayat cari) dipisah per akun.
// Contoh kunci: "dormchef_favorit_anisa.rahma@ui.ac.id"
function kunciUser(nama) {
  const user = userAktif();
  return "dormchef_" + nama + "_" + (user ? user.email : "tamu");
}

/* ----- Favorit ----- */
async function ambilFavorit() {
  return ambilData(kunciUser("favorit"), []);
}

// Tambah / hapus favorit. Hasil: true kalau sekarang jadi favorit
async function toggleFavorit(id) {
  const daftar = await ambilFavorit();
  const sudahAda = daftar.includes(id);
  const baru = sudahAda ? daftar.filter((x) => x !== id) : [...daftar, id];
  await simpanData(kunciUser("favorit"), baru);
  return !sudahAda;
}

/* ----- Makanan buatan pengguna ----- */
async function ambilMakananSaya() {
  return ambilData(KUNCI_MAKANAN_SAYA, []);
}

async function tambahMakananSaya(makanan) {
  const daftar = await ambilMakananSaya();
  daftar.unshift(makanan); // yang terbaru di depan
  await simpanData(KUNCI_MAKANAN_SAYA, daftar);
}

async function hapusMakananSaya(id) {
  const daftar = await ambilMakananSaya();
  await simpanData(KUNCI_MAKANAN_SAYA, daftar.filter((m) => m.id !== id));

  const favorit = await ambilFavorit();
  await simpanData(kunciUser("favorit"), favorit.filter((x) => x !== id));
}

// Makanan buatan pengguna + makanan dari data.js
async function ambilSemuaMakanan() {
  const saya = await ambilMakananSaya();
  return [...saya, ...MAKANAN];
}

/* ----- Stok -----
   Stok awal ada di data makanan (m.stok).
   Setiap ada pembelian, jumlah yang terjual dicatat di variabel "terjual",
   contoh: { r1: 2, r6: 1 }. Sisa stok = stok awal - terjual. */
let terjual = {};

function sisaStok(m) {
  return Math.max(0, (m.stok || 0) - (terjual[m.id] || 0));
}

/* ----- Pesanan ----- */
async function ambilPesanan() {
  return ambilData(kunciUser("pesanan"), []);
}

// Ubah status pesanan: "Diproses" -> "Selesai" atau "Dibatalkan"
async function ubahStatusPesanan(id, statusBaru) {
  const daftar = await ambilPesanan();
  const pesanan = daftar.find((p) => p.id === id);
  if (!pesanan) return;

  pesanan.status = statusBaru;
  await simpanData(kunciUser("pesanan"), daftar);

  // pesanan dibatalkan -> stok dikembalikan
  if (statusBaru === "Dibatalkan") {
    terjual = await ambilData(KUNCI_TERJUAL, {});
    terjual[pesanan.makananId] = Math.max(0, (terjual[pesanan.makananId] || 0) - pesanan.jumlah);
    await simpanData(KUNCI_TERJUAL, terjual);
  }
}

/* ----- Riwayat pencarian ----- */
const MAKS_RIWAYAT_CARI = 6;

async function ambilRiwayatCari() {
  return ambilData(kunciUser("riwayat_cari"), []);
}

async function tambahRiwayatCari(kata) {
  kata = kata.trim();
  if (kata === "") return;

  // hapus kata yang sama (kalau ada) supaya tidak dobel, lalu taruh di paling depan
  let daftar = await ambilRiwayatCari();
  daftar = daftar.filter((k) => k.toLowerCase() !== kata.toLowerCase());
  daftar.unshift(kata);

  await simpanData(kunciUser("riwayat_cari"), daftar.slice(0, MAKS_RIWAYAT_CARI));
}

async function hapusRiwayatCari(kata) {
  const daftar = await ambilRiwayatCari();
  await simpanData(kunciUser("riwayat_cari"), daftar.filter((k) => k !== kata));
}

async function hapusSemuaRiwayatCari() {
  await simpanData(kunciUser("riwayat_cari"), []);
}

/* =========================================
   3. NAVBAR & FOOTER (sama di semua halaman)
   ========================================= */
const MENU = [
  { id: "katalog", nama: "Katalog Makanan", link: "katalog.html" },
  { id: "favorit", nama: "Favorit", link: "favorit.html" },
  { id: "riwayat", nama: "Riwayat Pesanan", link: "riwayat.html" },
  { id: "chatbot", nama: "Chef Bot AI", link: "chatbot.html" },
  { id: "profil", nama: "Profil", link: "profil.html" }
];

function tampilkanNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  const halaman = document.body.dataset.halaman;
  // halaman detail & pesan dianggap bagian dari katalog
  const menuAktif = halaman === "detail" || halaman === "pesan" ? "katalog" : halaman;

  // Di landing page menu tengah dikosongkan
  let menu = "<div></div>";
  if (halaman !== "index") {
    const link = MENU.map(
      (m) =>
        `<a href="${m.link}" class="${m.id === menuAktif ? "aktif" : ""}">${m.nama}</a>`
    ).join("");
    menu = `<nav class="menu">${link}</nav>`;
  }

  // Tombol di kanan berbeda: sudah login atau belum
  const user = userAktif();
  const tombolAkun = user
    ? `<a href="profil.html" class="btn btn-garis btn-kecil"><i class="bi bi-person-circle"></i> <span class="nama-user">${esc(user.nama.split(" ")[0])}</span></a>
       <button type="button" class="btn btn-utama btn-kecil" id="btn-keluar"><i class="bi bi-box-arrow-right"></i> Keluar</button>`
    : `<a href="login.html" class="btn btn-garis btn-kecil"><i class="bi bi-box-arrow-in-right"></i> Masuk</a>
       <a href="login.html?tab=daftar" class="btn btn-utama btn-kecil"><i class="bi bi-person-plus"></i> Daftar</a>`;

  navbar.innerHTML = `
    <div class="navbar-isi">
      <a href="index.html" class="logo">
        <span class="logo-ikon"><i class="bi bi-egg-fried"></i></span> DormChef
      </a>
      ${menu}
      <div class="navbar-kanan">${tombolAkun}</div>
    </div>`;

  // Tombol Keluar: hapus sesi login lalu kembali ke beranda
  const tombolKeluar = document.getElementById("btn-keluar");
  if (tombolKeluar) {
    tombolKeluar.addEventListener("click", () => {
      keluarkanUser();
      location.href = "index.html";
    });
  }
}

function tampilkanFooter() {
  const footer = document.getElementById("footer");
  if (!footer) return;

  footer.innerHTML = `
    <div class="footer-atas">
      <div>
        <strong>DormChef</strong>
        <p>Dibuat khusus untuk anak kos pejuang skripsi dan rantau. Masak sendiri atau beli dari sesama anak kos, tetap hemat dan nikmat.</p>
      </div>
      <nav class="footer-menu">
        ${MENU.map((m) => `<a href="${m.link}">${m.nama}</a>`).join("")}
      </nav>
    </div>
    <div class="footer-bawah">
      <span>&copy; 2026 DormChef. Hak cipta dilindungi.</span>
      <span>Teman setia dapur rice cooker, panci listrik, dan air fryer.</span>
    </div>`;
}

/* =========================================
   4. KARTU MAKANAN (dipakai di banyak halaman)
   ========================================= */

// Kartu punya tombol sesuai jenis makanannya:
//   hanya resep  -> [Mulai Masak]
//   hanya dijual -> [Beli]
//   keduanya     -> [Mulai Masak] [Beli]
function buatKartu(m, favorit, bisaHapus) {
  const sisa = sisaStok(m);
  const linkDetail = `detail.html?id=${esc(m.id)}`;

  // Label jenis: Resep / Dijual
  let jenis = "";
  if (m.bisaMasak) jenis += '<span class="jenis-resep"><i class="bi bi-journal-text"></i> Resep</span>';
  if (m.bisaBeli) jenis += '<span class="jenis-jual"><i class="bi bi-bag"></i> Dijual</span>';

  // Harga: kalau dijual tampilkan harga jual, kalau hanya resep tampilkan estimasi biaya
  let hargaHtml = "";
  if (m.bisaBeli) {
    hargaHtml = `<p class="harga">${rupiah(m.harga)} <small>/ porsi</small></p>`;
    if (m.bisaMasak) {
      hargaHtml += `<p class="banding">Masak sendiri estimasi ${rupiah(m.biaya)}</p>`;
    }
  } else {
    hargaHtml = `<p class="harga">${rupiah(m.biaya)} <small>est. biaya / porsi</small></p>`;
  }

  // Info kecil: stok (kalau dijual), kalori, protein
  let info = "";
  if (m.bisaBeli) {
    const kelasStok = sisa === 0 ? "habis" : sisa <= 3 ? "menipis" : "";
    const teksStok = sisa === 0 ? "Stok habis" : `Stok: ${sisa} porsi`;
    info += `<span class="stok ${kelasStok}"><i class="bi bi-box-seam"></i> ${teksStok}</span>`;
  }
  if (m.kkal) info += `<span><i class="bi bi-fire"></i> ${esc(m.kkal)} kkal</span>`;
  if (m.protein) info += `<span class="protein">${esc(m.protein)}g Protein</span>`;

  // Tombol aksi
  let tombol = "";
  if (m.bisaMasak) {
    tombol += `<a href="${linkDetail}" class="btn-masak">Mulai Masak</a>`;
  }
  if (m.bisaBeli) {
    tombol += sisa > 0
      ? `<a href="pesan.html?id=${esc(m.id)}" class="btn-beli">Beli</a>`
      : '<span class="btn-beli habis">Stok Habis</span>';
  }
  if (bisaHapus) {
    tombol += `<button type="button" class="btn-hapus" data-aksi="hapus" data-id="${esc(m.id)}" aria-label="Hapus"><i class="bi bi-trash"></i></button>`;
  }

  return `
    <article class="kartu-resep">
      <div class="gambar">
        <a href="${linkDetail}" class="link-gambar">
          <img src="${esc(m.gambar)}" alt="${esc(m.nama)}"
               onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
        </a>
        <span class="tag">${esc(m.alat)}</span>
        <button type="button" class="btn-favorit ${favorit ? "aktif" : ""}"
                data-aksi="favorit" data-id="${esc(m.id)}" aria-label="Favoritkan">
          <i class="bi ${favorit ? "bi-heart-fill" : "bi-heart"}"></i>
        </button>
        ${m.bisaMasak && m.waktu ? `<span class="waktu"><i class="bi bi-clock"></i> ${esc(m.waktu)} mnt</span>` : ""}
      </div>
      <div class="detail">
        <div class="jenis">${jenis}</div>
        <h3><a href="${linkDetail}">${esc(m.nama)}</a></h3>
        <p class="deskripsi">${esc(m.deskripsi)}</p>
        ${hargaHtml}
        <div class="info">${info}</div>
        <div class="aksi-kartu">${tombol}</div>
      </div>
    </article>`;
}

// Mengubah tampilan tombol favorit (hati kosong / hati penuh)
function ubahTombolFavorit(tombol, status) {
  tombol.classList.toggle("aktif", status);
  const ikon = `<i class="bi ${status ? "bi-heart-fill" : "bi-heart"}"></i>`;
  if (tombol.dataset.besar) {
    tombol.innerHTML = ikon + (status ? " Difavoritkan" : " Favoritkan");
  } else {
    tombol.innerHTML = ikon;
  }
}

// Mengaktifkan tombol favorit & hapus di dalam sebuah wadah.
// setelahUbah = fungsi yang dijalankan sesudahnya (boleh dikosongkan)
function aktifkanTombol(wadah, setelahUbah) {
  wadah.addEventListener("click", async (e) => {
    const tombol = e.target.closest("[data-aksi]");
    if (!tombol) return;

    if (tombol.dataset.aksi === "favorit") {
      // favorit disimpan per akun, jadi harus login dulu
      if (!userAktif()) {
        location.href = "login.html?lanjut=" + encodeURIComponent(halamanSaatIni());
        return;
      }
      const status = await toggleFavorit(tombol.dataset.id);
      ubahTombolFavorit(tombol, status);
    }

    if (tombol.dataset.aksi === "hapus") {
      if (!confirm("Hapus makanan ini?")) return;
      await hapusMakananSaya(tombol.dataset.id);
    }

    if (setelahUbah) setelahUbah();
  });
}

/* =========================================
   5. HALAMAN LANDING (index.html)
   ========================================= */
let nomorSlide = 0;

// Isi satu slide hero
function buatSlide(slide, m) {
  const labelHarga = m.bisaBeli ? rupiah(m.harga) + " / porsi" : "Est. " + rupiah(m.biaya) + " / porsi";
  const labelKanan = m.bisaMasak
    ? `<i class="bi bi-clock"></i> ${esc(m.waktu)} mnt`
    : '<i class="bi bi-bag"></i> Dijual';

  return `
    <div class="hero-slide">
      <div class="hero-isi">
        <div class="hero-teks">
          <span class="tag-hero">${esc(slide.tag)}</span>
          <h1>${esc(slide.judul)}</h1>
          <p>${esc(slide.deskripsi)}</p>
          <div class="tombol-group">
            <a href="katalog.html" class="btn btn-putih">Jelajahi Katalog Makanan <i class="bi bi-arrow-right"></i></a>
            <a href="chatbot.html" class="btn btn-garis-putih"><i class="bi bi-robot"></i> Coba Chef Bot AI</a>
          </div>
          <p class="info-kecil"><i class="bi bi-people"></i> <strong>14.000+ Pejuang Kos Kampus</strong></p>
        </div>

        <a class="hero-visual" href="detail.html?id=${esc(m.id)}">
          <img class="hero-foto" src="${esc(m.gambar)}" alt="${esc(m.nama)}"
               onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
          <span class="label label-atas">${esc(m.nama)}</span>
          <span class="label label-kiri">${labelHarga}</span>
          <span class="label label-kanan">${labelKanan}</span>
        </a>
      </div>
    </div>`;
}

// Membuat semua slide sekali saja, berjajar ke samping
function tampilkanHero() {
  const makananAcak = acak(MAKANAN, HERO.length); // makanan acak untuk tiap slide

  // Slide terakhir adalah salinan slide pertama,
  // supaya dari slide terakhir tetap bergeser ke kanan (tidak mundur)
  const semuaSlide = [...HERO, HERO[0]];

  document.getElementById("hero-track").innerHTML = semuaSlide
    .map((slide, i) => buatSlide(slide, makananAcak[i % HERO.length] || MAKANAN[0]))
    .join("");

  document.getElementById("hero-dots").innerHTML = HERO.map(
    (_, i) => `<button type="button" class="dot" data-nomor="${i}" aria-label="Slide ${i + 1}"></button>`
  ).join("");

  geserKe(0);
}

// Menggeser hero ke slide nomor tertentu
function geserKe(nomor) {
  nomorSlide = nomor;
  document.getElementById("hero-track").style.transform = `translateX(-${nomor * 100}%)`;

  // titik penanda (slide salinan dihitung sebagai slide pertama)
  document.querySelectorAll(".dot").forEach((titik, i) => {
    titik.classList.toggle("aktif", i === nomor % HERO.length);
  });
}

async function tampilkanRekomendasi() {
  const favorit = await ambilFavorit();
  const rekomendasi = acak(MAKANAN, 3); // 3 makanan acak dari data yang sama dengan katalog

  document.getElementById("rekomendasi").innerHTML = rekomendasi
    .map((m) => buatKartu(m, favorit.includes(m.id), false))
    .join("");
}

function halamanIndex() {
  const track = document.getElementById("hero-track");

  tampilkanHero();
  tampilkanRekomendasi();
  aktifkanTombol(document.getElementById("rekomendasi"));

  // Setelah sampai di salinan slide pertama, loncat diam-diam ke slide pertama asli
  track.addEventListener("transitionend", (e) => {
    if (e.target !== track || nomorSlide !== HERO.length) return;
    track.style.transition = "none";
    geserKe(0);
    track.offsetWidth; // paksa browser menerapkan posisi baru
    track.style.transition = "";
  });

  // geser ke slide berikutnya tiap 6 detik
  if (HERO.length > 1) {
    setInterval(() => geserKe(nomorSlide + 1), 6000);
  }

  // klik titik untuk pindah slide
  document.getElementById("hero-dots").addEventListener("click", (e) => {
    const titik = e.target.closest(".dot");
    if (titik) geserKe(Number(titik.dataset.nomor));
  });
}

/* =========================================
   6. HALAMAN KATALOG (katalog.html)
   ========================================= */
async function halamanKatalog() {
  const semua = await ambilSemuaMakanan();
  let favorit = await ambilFavorit();

  const grid = document.getElementById("grid-resep");
  const kolomCari = document.getElementById("cari");
  const jumlah = document.getElementById("jumlah");
  const formCari = document.getElementById("form-cari");

  /* ----- Filter -----
     resep  : true -> hanya makanan yang punya resep
     dijual : true -> hanya makanan yang dijual
     alat   : ""   -> semua alat, atau nama alat yang dipilih
     Kalau resep & dijual aktif sekaligus, yang tampil adalah makanan
     yang bisa dimasak DAN bisa dibeli. */
  const filter = { resep: false, dijual: false, alat: "" };

  const tombolAlat = document.getElementById("filter-alat");
  const tombolResep = document.getElementById("filter-resep");
  const tombolDijual = document.getElementById("filter-dijual");
  const tombolReset = document.getElementById("filter-reset");
  const panelAlat = document.getElementById("panel-alat");

  // pilihan alat dibuat dari DAFTAR_ALAT di data.js
  panelAlat.innerHTML = DAFTAR_ALAT.map(
    (alat) => `<button type="button" class="chip-filter" data-alat="${esc(alat)}">${esc(alat)}</button>`
  ).join("");

  // Cek satu makanan: lolos filter atau tidak?
  function lolosFilter(m) {
    if (filter.resep && !m.bisaMasak) return false;
    if (filter.dijual && !m.bisaBeli) return false;
    if (filter.alat && m.alat !== filter.alat) return false;
    return true;
  }

  // Cek satu makanan: cocok dengan kata pencarian atau tidak?
  function cocokKata(m, kata) {
    const teks = [m.nama, m.alat, m.deskripsi, m.penjual || "", ...m.bahan].join(" ").toLowerCase();
    return teks.includes(kata);
  }

  // Ubah warna tombol filter sesuai kondisi filter
  function perbaruiTombolFilter() {
    tombolResep.classList.toggle("aktif", filter.resep);
    tombolDijual.classList.toggle("aktif", filter.dijual);
    tombolAlat.classList.toggle("aktif", filter.alat !== "");
    document.getElementById("teks-alat").textContent = filter.alat || "Alat Masak";

    panelAlat.querySelectorAll("[data-alat]").forEach((b) => {
      b.classList.toggle("aktif", b.dataset.alat === filter.alat);
    });

    // tombol Reset hanya muncul kalau ada filter aktif
    tombolReset.hidden = !(filter.resep || filter.dijual || filter.alat);
  }

  function tampilkan() {
    const kata = kolomCari.value.toLowerCase().trim();
    const hasil = semua.filter((m) => lolosFilter(m) && cocokKata(m, kata));

    jumlah.textContent = hasil.length + " Menu Tersedia";

    grid.innerHTML = hasil.length
      ? hasil.map((m) => buatKartu(m, favorit.includes(m.id), false)).join("")
      : '<div class="kosong"><strong>Makanan tidak ditemukan</strong>Coba kata lain atau ubah filter yang dipakai.</div>';
  }

  tombolAlat.addEventListener("click", () => {
    panelAlat.hidden = !panelAlat.hidden; // buka / tutup pilihan alat
  });

  panelAlat.addEventListener("click", (e) => {
    const pilihan = e.target.closest("[data-alat]");
    if (!pilihan) return;
    // klik alat yang sama sekali lagi = batal pilih
    filter.alat = filter.alat === pilihan.dataset.alat ? "" : pilihan.dataset.alat;
    panelAlat.hidden = true;
    perbaruiTombolFilter();
    tampilkan();
  });

  tombolResep.addEventListener("click", () => {
    filter.resep = !filter.resep;
    perbaruiTombolFilter();
    tampilkan();
  });

  tombolDijual.addEventListener("click", () => {
    filter.dijual = !filter.dijual;
    perbaruiTombolFilter();
    tampilkan();
  });

  tombolReset.addEventListener("click", () => {
    filter.resep = false;
    filter.dijual = false;
    filter.alat = "";
    panelAlat.hidden = true;
    perbaruiTombolFilter();
    tampilkan();
  });

  /* ----- Riwayat pencarian -----
     Kata yang dicari disimpan saat tekan Enter / tombol cari.
     Daftarnya muncul saat kolom cari diklik. */
  const kotakRiwayat = document.getElementById("riwayat-cari");
  const wadahCari = document.getElementById("wadah-cari");

  async function tampilkanRiwayatCari() {
    const ketik = kolomCari.value.toLowerCase().trim();
    const daftar = (await ambilRiwayatCari()).filter((k) => k.toLowerCase().includes(ketik));

    if (daftar.length === 0) {
      kotakRiwayat.hidden = true;
      return;
    }

    kotakRiwayat.innerHTML = `
      <div class="riwayat-kepala">
        <span>Pencarian terakhir</span>
        <button type="button" data-hapus-semua="ya">Hapus semua</button>
      </div>
      ${daftar.map((kata) => `
        <div class="riwayat-item">
          <button type="button" class="riwayat-kata" data-kata="${esc(kata)}">
            <i class="bi bi-clock-history"></i>${esc(kata)}
          </button>
          <button type="button" class="riwayat-x" data-hapus="${esc(kata)}" aria-label="Hapus">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>`).join("")}`;
    kotakRiwayat.hidden = false;
  }

  kolomCari.addEventListener("focus", tampilkanRiwayatCari);
  kolomCari.addEventListener("input", () => {
    tampilkan();
    tampilkanRiwayatCari();
  });

  // Enter / tombol cari -> simpan kata ke riwayat
  formCari.addEventListener("submit", async (e) => {
    e.preventDefault();
    await tambahRiwayatCari(kolomCari.value);
    kotakRiwayat.hidden = true;
    tampilkan();
  });

  // Klik di dalam daftar riwayat
  kotakRiwayat.addEventListener("click", async (e) => {
    const kata = e.target.closest("[data-kata]");
    const hapus = e.target.closest("[data-hapus]");
    const hapusSemua = e.target.closest("[data-hapus-semua]");

    if (kata) {
      kolomCari.value = kata.dataset.kata;
      await tambahRiwayatCari(kolomCari.value); // naikkan ke paling atas
      kotakRiwayat.hidden = true;
      tampilkan();
    }
    if (hapus) {
      await hapusRiwayatCari(hapus.dataset.hapus);
      tampilkanRiwayatCari();
    }
    if (hapusSemua) {
      await hapusSemuaRiwayatCari();
      kotakRiwayat.hidden = true;
    }
  });

  // Klik di luar kolom cari -> tutup daftar riwayat
  document.addEventListener("click", (e) => {
    if (!wadahCari.contains(e.target)) kotakRiwayat.hidden = true;
  });

  // Setiap klik favorit, ambil ulang daftar favorit agar tetap sinkron
  aktifkanTombol(grid, async () => {
    favorit = await ambilFavorit();
  });

  perbaruiTombolFilter();
  tampilkan();
}

/* =========================================
   7. HALAMAN DETAIL (detail.html?id=r1)
   ========================================= */
async function halamanDetail() {
  const id = new URLSearchParams(location.search).get("id");
  const semua = await ambilSemuaMakanan();
  const favorit = await ambilFavorit();
  const m = semua.find((x) => x.id === id);
  const wadah = document.getElementById("detail");

  if (!m) {
    wadah.innerHTML = '<div class="kosong"><strong>Makanan tidak ditemukan</strong><a href="katalog.html" class="btn btn-utama">Kembali ke katalog</a></div>';
    return;
  }

  document.title = m.nama + " - DormChef";
  const disukai = favorit.includes(m.id);
  const sisa = sisaStok(m);

  // Kotak fakta singkat (hanya tampil kalau datanya ada)
  const fakta = [];
  if (m.bisaMasak && m.waktu) fakta.push({ ikon: "bi-clock", label: "Waktu", nilai: m.waktu + " mnt" });
  if (m.bisaBeli) fakta.push({ ikon: "bi-tag", label: "Harga", nilai: rupiah(m.harga) });
  if (m.bisaMasak) fakta.push({ ikon: "bi-cash-coin", label: "Biaya Masak", nilai: rupiah(m.biaya) });
  if (m.bisaBeli) fakta.push({ ikon: "bi-box-seam", label: "Stok", nilai: sisa + " porsi" });
  if (m.kkal) fakta.push({ ikon: "bi-fire", label: "Kalori", nilai: m.kkal + " kkal" });
  if (m.protein) fakta.push({ ikon: "bi-lightning-charge", label: "Protein", nilai: m.protein + " g" });
  if (m.karbo) fakta.push({ ikon: "bi-basket2", label: "Karbohidrat", nilai: m.karbo + " g" });
  if (m.lemak) fakta.push({ ikon: "bi-droplet", label: "Lemak", nilai: m.lemak + " g" });

  const faktaHtml = fakta
    .map((f) => `<div><i class="bi ${f.ikon}"></i><small>${f.label}</small><strong>${esc(f.nilai)}</strong></div>`)
    .join("");

  // Tombol aksi
  let tombolBeli = "";
  if (m.bisaBeli) {
    tombolBeli = sisa > 0
      ? `<a href="pesan.html?id=${esc(m.id)}" class="btn btn-utama"><i class="bi bi-bag"></i> Beli Sekarang</a>`
      : '<span class="btn btn-habis">Stok Habis</span>';
  }

  // Panel bahan & langkah (hanya kalau resepnya dibagikan)
  let panelResep = "";
  if (m.bisaMasak) {
    const bahan = m.bahan.length
      ? m.bahan.map((b) => `<label class="cek"><input type="checkbox"><span>${esc(b)}</span></label>`).join("")
      : '<p class="teks-kosong">Belum ada bahan.</p>';

    const langkah = m.langkah.length
      ? `<ol class="langkah">${m.langkah.map((l) => `<li>${esc(l)}</li>`).join("")}</ol>`
      : '<p class="teks-kosong">Belum ada langkah.</p>';

    panelResep = `
      <div class="panel"><h2><i class="bi bi-basket"></i> Bahan</h2>${bahan}</div>
      <div class="panel"><h2><i class="bi bi-list-ol"></i> Langkah</h2>${langkah}</div>`;
  }

  // Panel info penjualan (hanya kalau makanannya dijual)
  let panelJual = "";
  if (m.bisaBeli) {
    const teksSerah = { ambil: "Ambil di tempat", antar: "Diantar ke kamar kos", keduanya: "Ambil di tempat atau diantar" }[m.serahTerima];
    const baris = [
      { ikon: "bi-shop", label: "Penjual", nilai: m.penjual },
      { ikon: "bi-geo-alt", label: "Lokasi pengambilan", nilai: m.lokasi },
      { ikon: "bi-clock", label: "Jam pengambilan", nilai: m.jam },
      { ikon: "bi-truck", label: "Serah terima", nilai: teksSerah },
      { ikon: "bi-hourglass-split", label: "Layak konsumsi", nilai: m.tahan ? m.tahan + " jam" : "" },
      { ikon: "bi-exclamation-triangle", label: "Catatan / alergen", nilai: m.catatan }
    ].filter((b) => b.nilai); // buang baris yang kosong

    panelJual = `
      <div class="panel penuh">
        <h2><i class="bi bi-bag-check"></i> Informasi Penjualan</h2>
        <dl class="info-jual">
          ${baris.map((b) => `<div><dt><i class="bi ${b.ikon}"></i> ${b.label}</dt><dd>${esc(b.nilai)}</dd></div>`).join("")}
        </dl>
      </div>`;
  }

  wadah.innerHTML = `
    <section class="detail-hero">
      <img class="detail-gambar" src="${esc(m.gambar)}" alt="${esc(m.nama)}"
           onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">

      <div class="detail-info">
        <div class="jenis">
          <span class="badge">${esc(m.alat)}</span>
          ${m.bisaMasak ? '<span class="jenis-resep"><i class="bi bi-journal-text"></i> Resep</span>' : ""}
          ${m.bisaBeli ? '<span class="jenis-jual"><i class="bi bi-bag"></i> Dijual</span>' : ""}
        </div>
        <h1>${esc(m.nama)}</h1>
        <p class="deskripsi">${esc(m.deskripsi)}</p>

        <div class="fakta">${faktaHtml}</div>

        <div class="aksi-detail">
          <button type="button" class="btn btn-favorit-besar ${disukai ? "aktif" : ""}"
                  data-aksi="favorit" data-id="${esc(m.id)}" data-besar="ya">
            <i class="bi ${disukai ? "bi-heart-fill" : "bi-heart"}"></i> ${disukai ? "Difavoritkan" : "Favoritkan"}
          </button>
          ${tombolBeli}
          ${m.bisaMasak ? '<a href="chatbot.html" class="btn btn-garis"><i class="bi bi-robot"></i> Tanya Chef Bot</a>' : ""}
        </div>
      </div>
    </section>

    <section class="detail-isi">
      ${panelResep}
      ${panelJual}
    </section>`;

  // Menu lainnya: 3 makanan acak dari data yang sama dengan katalog
  const lainnya = acak(semua.filter((x) => x.id !== m.id), 3);
  document.getElementById("resep-lainnya").innerHTML = lainnya
    .map((x) => buatKartu(x, favorit.includes(x.id), false))
    .join("");

  aktifkanTombol(wadah);
  aktifkanTombol(document.getElementById("resep-lainnya"));
}

/* =========================================
   8. HALAMAN PESAN (pesan.html?id=r1)
   Form order makanan. Harus login dulu.
   ========================================= */
async function halamanPesan() {
  const id = new URLSearchParams(location.search).get("id");
  const semua = await ambilSemuaMakanan();
  const m = semua.find((x) => x.id === id);
  const wadah = document.getElementById("pesan");
  const user = userAktif();

  // Kasus yang tidak bisa dipesan
  if (!m || !m.bisaBeli) {
    wadah.innerHTML = '<div class="kosong"><strong>Makanan ini tidak dijual</strong><a href="katalog.html" class="btn btn-utama">Kembali ke katalog</a></div>';
    return;
  }
  if (sisaStok(m) === 0) {
    wadah.innerHTML = '<div class="kosong"><strong>Maaf, stok sudah habis</strong>Coba lagi nanti atau pilih makanan lain.<br><br><a href="katalog.html" class="btn btn-utama">Kembali ke katalog</a></div>';
    return;
  }

  document.title = "Pesan " + m.nama + " - DormChef";
  const sisa = sisaStok(m);

  // Pilihan serah terima sesuai yang disediakan penjual
  const pilihan = [];
  if (m.serahTerima !== "antar") pilihan.push({ nilai: "ambil", label: "Ambil di tempat", ket: "Gratis" });
  if (m.serahTerima !== "ambil") pilihan.push({ nilai: "antar", label: "Diantar ke kamar kos", ket: "+ " + rupiah(ONGKIR_ANTAR) });

  wadah.innerHTML = `
    <div class="pesan-grid">
      <!-- Kiri: ringkasan makanan -->
      <section class="panel menu-ringkas">
        <img src="${esc(m.gambar)}" alt="${esc(m.nama)}"
             onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
        <h1>${esc(m.nama)}</h1>
        <p class="penjual"><i class="bi bi-shop"></i> ${esc(m.penjual)}</p>
        <p class="deskripsi">${esc(m.deskripsi)}</p>
        <p class="harga">${rupiah(m.harga)} <small>/ porsi</small></p>
        <div class="info">
          <span class="stok"><i class="bi bi-box-seam"></i> Stok: ${sisa} porsi</span>
          <span><i class="bi bi-fire"></i> ${esc(m.kkal)} kkal</span>
          <span class="protein">${esc(m.protein)}g Protein</span>
          <span>${esc(m.karbo)}g Karbo</span>
          <span>${esc(m.lemak)}g Lemak</span>
        </div>
        <p class="info-ambil"><i class="bi bi-geo-alt"></i> ${esc(m.lokasi)}</p>
        <p class="info-ambil"><i class="bi bi-clock"></i> Jam ambil: ${esc(m.jam)}</p>
        ${m.catatan ? `<p class="info-ambil"><i class="bi bi-exclamation-triangle"></i> ${esc(m.catatan)}</p>` : ""}
      </section>

      <!-- Kanan: form pesanan -->
      <form class="panel form-pesan" id="form-pesan">
        <h2><i class="bi bi-bag-check"></i> Detail Pesanan</h2>

        <div class="field">
          <label for="jumlah">Jumlah porsi (maks. ${sisa})</label>
          <div class="jumlah-kontrol">
            <button type="button" id="kurang" aria-label="Kurangi">-</button>
            <input type="number" id="jumlah" class="input" value="1" min="1" max="${sisa}">
            <button type="button" id="tambah" aria-label="Tambah">+</button>
          </div>
        </div>

        <div class="field">
          <label>Cara serah terima</label>
          <div class="pilihan">
            ${pilihan.map((p, i) => `
              <label class="opsi-radio">
                <input type="radio" name="serah" value="${p.nilai}" ${i === 0 ? "checked" : ""}>
                <span>${p.label}</span><small>${p.ket}</small>
              </label>`).join("")}
          </div>
        </div>

        <div class="field">
          <label for="penerima">Nama penerima</label>
          <input type="text" id="penerima" class="input" required value="${esc(user.nama)}">
        </div>

        <div class="field" id="field-alamat" hidden>
          <label for="alamat">Alamat / nomor kamar kos</label>
          <input type="text" id="alamat" class="input" placeholder="Contoh: Kos Melati kamar 12">
        </div>

        <div class="field">
          <label for="catatan">Catatan untuk penjual (opsional)</label>
          <input type="text" id="catatan" class="input" placeholder="Contoh: tidak pakai sambal">
        </div>

        <div class="field">
          <label for="bayar">Metode pembayaran</label>
          <select id="bayar" class="input">
            <option>Bayar di tempat (COD)</option>
            <option>Transfer bank</option>
            <option>QRIS / E-wallet</option>
          </select>
        </div>

        <div class="total-box">
          <div><span>Harga x <b id="t-jumlah">1</b></span><span id="t-subtotal"></span></div>
          <div><span>Ongkos kirim</span><span id="t-ongkir"></span></div>
          <div class="total"><span>Total</span><span id="t-total"></span></div>
        </div>

        <p class="pesan-error" id="error-pesan" hidden></p>
        <button type="submit" class="btn btn-utama"><i class="bi bi-check2-circle"></i> Pesan Sekarang</button>
      </form>
    </div>`;

  const form = document.getElementById("form-pesan");
  const kolomJumlah = document.getElementById("jumlah");
  const kolomAlamat = document.getElementById("alamat");

  // Jumlah selalu dijaga di antara 1 dan sisa stok
  function ambilJumlah() {
    let n = Number(kolomJumlah.value) || 1;
    n = Math.min(Math.max(n, 1), sisa);
    kolomJumlah.value = n;
    return n;
  }

  function ambilSerah() {
    return form.querySelector('input[name="serah"]:checked').value;
  }

  // Hitung ulang total tiap ada perubahan di form
  function hitungTotal() {
    const jumlah = ambilJumlah();
    const antar = ambilSerah() === "antar";
    const subtotal = m.harga * jumlah;
    const ongkir = antar ? ONGKIR_ANTAR : 0;

    document.getElementById("t-jumlah").textContent = jumlah;
    document.getElementById("t-subtotal").textContent = rupiah(subtotal);
    document.getElementById("t-ongkir").textContent = antar ? rupiah(ongkir) : "Gratis";
    document.getElementById("t-total").textContent = rupiah(subtotal + ongkir);

    // kolom alamat hanya muncul kalau pilih diantar
    document.getElementById("field-alamat").hidden = !antar;
    kolomAlamat.required = antar;
  }

  document.getElementById("kurang").addEventListener("click", () => {
    kolomJumlah.value = ambilJumlah() - 1;
    hitungTotal();
  });
  document.getElementById("tambah").addEventListener("click", () => {
    kolomJumlah.value = ambilJumlah() + 1;
    hitungTotal();
  });
  form.addEventListener("input", hitungTotal);
  form.addEventListener("change", hitungTotal);

  // Saat tombol Pesan Sekarang ditekan
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const jumlah = ambilJumlah();
    const antar = ambilSerah() === "antar";
    const pesanError = document.getElementById("error-pesan");

    // Cek stok sekali lagi (siapa tahu sudah dibeli orang lain)
    terjual = await ambilData(KUNCI_TERJUAL, {});
    if (jumlah > sisaStok(m)) {
      pesanError.textContent = "Maaf, stok tinggal " + sisaStok(m) + " porsi.";
      pesanError.hidden = false;
      return;
    }

    const ongkir = antar ? ONGKIR_ANTAR : 0;
    const pesanan = {
      id: "p" + Date.now(),
      makananId: m.id,
      nama: m.nama,
      gambar: m.gambar,
      penjual: m.penjual,
      harga: m.harga,
      jumlah: jumlah,
      ongkir: ongkir,
      total: m.harga * jumlah + ongkir,
      serah: antar ? "Diantar" : "Ambil di tempat",
      penerima: document.getElementById("penerima").value.trim(),
      alamat: antar ? kolomAlamat.value.trim() : m.lokasi,
      catatan: document.getElementById("catatan").value.trim(),
      bayar: document.getElementById("bayar").value,
      tanggal: new Date().toISOString(),
      status: "Diproses"
    };

    // 1) simpan pesanan ke riwayat
    const daftar = await ambilPesanan();
    daftar.unshift(pesanan);
    await simpanData(kunciUser("pesanan"), daftar);

    // 2) kurangi stok
    terjual[m.id] = (terjual[m.id] || 0) + jumlah;
    await simpanData(KUNCI_TERJUAL, terjual);

    // 3) tampilkan pesan berhasil
    wadah.innerHTML = `
      <div class="sukses">
        <i class="bi bi-check-circle-fill ikon-besar"></i>
        <h1>Pesanan Berhasil!</h1>
        <p>${jumlah} porsi <strong>${esc(m.nama)}</strong> sudah dipesan.<br>
           Total ${rupiah(pesanan.total)} &middot; ${esc(pesanan.serah)}</p>
        <div class="tombol-group">
          <a href="riwayat.html" class="btn btn-utama">Lihat Riwayat Pesanan</a>
          <a href="katalog.html" class="btn btn-garis">Kembali ke Katalog</a>
        </div>
      </div>`;
  });

  hitungTotal();
}

/* =========================================
   9. HALAMAN RIWAYAT PESANAN (riwayat.html)
   ========================================= */
function buatKartuPesanan(p) {
  const kelasStatus = {
    "Diproses": "status-proses",
    "Selesai": "status-selesai",
    "Dibatalkan": "status-batal"
  }[p.status];

  // tombol Diterima / Batalkan hanya untuk pesanan yang masih diproses
  const tombolStatus = p.status === "Diproses"
    ? `<button type="button" class="btn btn-utama btn-kecil" data-aksi="selesai" data-id="${esc(p.id)}">Pesanan Diterima</button>
       <button type="button" class="btn btn-garis btn-kecil" data-aksi="batal" data-id="${esc(p.id)}">Batalkan</button>`
    : "";

  return `
    <article class="pesanan">
      <img src="${esc(p.gambar)}" alt="${esc(p.nama)}"
           onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
      <div class="pesanan-isi">
        <div class="pesanan-atas">
          <div>
            <h3>${esc(p.nama)}</h3>
            <p>${esc(p.penjual)} &middot; ${formatTanggal(p.tanggal)}</p>
          </div>
          <span class="status ${kelasStatus}">${p.status}</span>
        </div>
        <p>${p.jumlah} porsi x ${rupiah(p.harga)} &middot; ${esc(p.serah)} &middot; ${esc(p.bayar)}</p>
        ${p.catatan ? `<p>Catatan: ${esc(p.catatan)}</p>` : ""}
        <p class="pesanan-total">${rupiah(p.total)}</p>
        <div class="aksi-pesanan">
          ${tombolStatus}
          <a href="pesan.html?id=${esc(p.makananId)}" class="btn btn-garis btn-kecil">Pesan Lagi</a>
        </div>
      </div>
    </article>`;
}

async function halamanRiwayat() {
  const wadah = document.getElementById("daftar-pesanan");
  const jumlah = document.getElementById("jumlah");

  async function tampilkan() {
    const pesanan = await ambilPesanan();
    jumlah.textContent = pesanan.length + " Pesanan";

    wadah.innerHTML = pesanan.length
      ? pesanan.map(buatKartuPesanan).join("")
      : '<div class="kosong"><strong>Belum ada pesanan</strong>Yuk pesan makanan pertamamu dari katalog.<br><br><a href="katalog.html" class="btn btn-utama">Lihat Katalog</a></div>';
  }

  wadah.addEventListener("click", async (e) => {
    const tombol = e.target.closest("[data-aksi]");
    if (!tombol) return;

    if (tombol.dataset.aksi === "selesai") {
      await ubahStatusPesanan(tombol.dataset.id, "Selesai");
    }
    if (tombol.dataset.aksi === "batal") {
      if (!confirm("Batalkan pesanan ini?")) return;
      await ubahStatusPesanan(tombol.dataset.id, "Dibatalkan");
    }
    tampilkan();
  });

  tampilkan();
}

/* =========================================
   10. HALAMAN FAVORIT (favorit.html)
   ========================================= */
async function halamanFavorit() {
  const grid = document.getElementById("grid-favorit");
  const jumlah = document.getElementById("jumlah");

  async function tampilkan() {
    const idFavorit = await ambilFavorit();
    const semua = await ambilSemuaMakanan();
    const daftar = semua.filter((m) => idFavorit.includes(m.id));

    jumlah.textContent = daftar.length + " Favorit";

    grid.innerHTML = daftar.length
      ? daftar.map((m) => buatKartu(m, true, false)).join("")
      : '<div class="kosong"><strong>Belum ada favorit</strong>Tekan ikon hati di kartu makanan untuk menyimpannya di sini.<br><br><a href="katalog.html" class="btn btn-utama">Cari Makanan</a></div>';
  }

  // kartu yang di-unfavorit langsung hilang dari halaman ini
  aktifkanTombol(grid, tampilkan);
  tampilkan();
}

/* =========================================
   11. HALAMAN PROFIL (profil.html)
   ========================================= */
async function halamanProfil() {
  const user = userAktif();
  const gridSaya = document.getElementById("grid-saya");
  const form = document.getElementById("form-resep");
  const tombolTambah = document.getElementById("btn-tambah");

  // Tampilkan ulang kartu profil, statistik, dan daftar makanan saya
  async function tampilkan() {
    const semua = await ambilSemuaMakanan();
    const idFavorit = await ambilFavorit();
    const jumlahFavorit = semua.filter((m) => idFavorit.includes(m.id)).length;
    const pesanan = await ambilPesanan();
    const saya = (await ambilMakananSaya()).filter((m) => m.pemilik === user.email);

    const sejak = new Date(user.bergabung).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

    document.getElementById("profil").innerHTML = `
      <div class="profil-atas">
        <div class="avatar"><i class="bi bi-person-fill"></i></div>
        <div>
          <h1>${esc(user.nama)}</h1>
          <p class="email">${esc(user.email)}</p>
          <p class="lokasi"><i class="bi bi-calendar-check"></i> Bergabung sejak ${sejak}</p>
        </div>
      </div>
      <div class="statistik">
        <a class="stat" href="favorit.html">
          <small><i class="bi bi-heart"></i> FAVORIT</small>
          <strong>${jumlahFavorit}</strong>
          <span>Makanan & resep tersimpan</span>
        </a>
        <div class="stat">
          <small><i class="bi bi-journal-plus"></i> MAKANAN SAYA</small>
          <strong>${saya.length}</strong>
          <span>Dibagikan atau dijual</span>
        </div>
        <a class="stat" href="riwayat.html">
          <small><i class="bi bi-receipt"></i> PESANAN</small>
          <strong>${pesanan.length}</strong>
          <span>Riwayat pembelian</span>
        </a>
      </div>`;

    gridSaya.innerHTML = saya.length
      ? saya.map((m) => buatKartu(m, idFavorit.includes(m.id), true)).join("")
      : '<div class="kosong"><strong>Belum ada makanan buatanmu</strong>Tekan "Tambah Makanan" untuk membagikan resep atau menjual makananmu.</div>';
  }

  /* ----- Form tambah makanan ----- */
  const cekResep = document.getElementById("cek-resep");
  const cekJual = document.getElementById("cek-jual");
  const bagianResep = document.getElementById("bagian-resep");
  const bagianJual = document.getElementById("bagian-jual");
  const errorJenis = document.getElementById("error-jenis");

  // pilihan alat dibuat dari DAFTAR_ALAT di data.js
  document.getElementById("f-alat").innerHTML = DAFTAR_ALAT.map(
    (alat) => `<option>${esc(alat)}</option>`
  ).join("");

  // Tampilkan / sembunyikan satu bagian form.
  // Kolom bertanda data-wajib hanya "required" kalau bagiannya tampil,
  // kalau tidak, kolom tersembunyi akan menghalangi tombol Simpan.
  function tampilkanBagian(bagian, tampil) {
    bagian.hidden = !tampil;
    bagian.querySelectorAll("[data-wajib]").forEach((kolom) => {
      kolom.required = tampil;
    });
  }

  function aturBagian() {
    tampilkanBagian(bagianResep, cekResep.checked);
    tampilkanBagian(bagianJual, cekJual.checked);
    errorJenis.hidden = true;
  }

  cekResep.addEventListener("change", aturBagian);
  cekJual.addEventListener("change", aturBagian);

  tombolTambah.addEventListener("click", () => {
    form.hidden = false;
    tombolTambah.hidden = true;
  });

  document.getElementById("btn-batal").addEventListener("click", () => {
    form.reset();
    aturBagian();
    form.hidden = true;
    tombolTambah.hidden = false;
  });

  // Satu baris = satu bahan / langkah
  function pecahBaris(teks) {
    return teks.split("\n").map((b) => b.trim()).filter((b) => b !== "");
  }

  // Ubah isi kolom angka jadi number (kosong jadi 0)
  function angka(nilai) {
    return Number(nilai) || 0;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Harus memilih minimal satu: bagikan resep atau jual makanan
    if (!cekResep.checked && !cekJual.checked) {
      errorJenis.hidden = false;
      return;
    }

    const data = new FormData(form);

    // Data umum (selalu ada)
    const baru = {
      id: "u" + Date.now(),
      pemilik: user.email,
      penjual: user.nama,
      nama: data.get("nama").trim(),
      deskripsi: data.get("deskripsi").trim(),
      alat: data.get("alat"),
      gambar: data.get("gambar").trim(),
      bisaMasak: cekResep.checked,
      bisaBeli: cekJual.checked,
      bahan: [],
      langkah: []
    };

    // Data resep (kalau memilih Bagikan Resep)
    if (cekResep.checked) {
      baru.waktu = angka(data.get("waktu"));
      baru.biaya = angka(data.get("biaya"));
      baru.bahan = pecahBaris(data.get("bahan"));
      baru.langkah = pecahBaris(data.get("langkah"));
    }

    // Data penjualan (kalau memilih Jual Makanan)
    if (cekJual.checked) {
      baru.harga = angka(data.get("harga"));
      baru.stok = angka(data.get("stok"));
      baru.kkal = angka(data.get("kkal"));
      baru.protein = angka(data.get("protein"));
      baru.karbo = angka(data.get("karbo"));
      baru.lemak = angka(data.get("lemak"));
      baru.lokasi = data.get("lokasi").trim();
      baru.jam = data.get("jam").trim();
      baru.serahTerima = data.get("serah");
      baru.tahan = angka(data.get("tahan"));
      baru.catatan = data.get("catatan").trim();
    }

    await tambahMakananSaya(baru);

    form.reset();
    aturBagian();
    form.hidden = true;
    tombolTambah.hidden = false;
    tampilkan();
  });

  aktifkanTombol(gridSaya, tampilkan);

  aturBagian();
  tampilkan();
}

/* =========================================
   12. HALAMAN LOGIN (login.html)
   Daftar -> akun disimpan di localStorage.
   Masuk  -> cek email & sandi, lalu simpan sesi login.
   ========================================= */

// Pindah ke halaman tujuan setelah login (misalnya ?lanjut=pesan.html?id=r1)
function pindahSetelahLogin() {
  const tujuan = new URLSearchParams(location.search).get("lanjut");
  // hanya izinkan nama file .html milik kita sendiri (supaya aman)
  const aman = tujuan && /^[a-z]+\.html(\?.*)?$/.test(tujuan);
  location.href = aman ? tujuan : "katalog.html";
}

async function halamanLogin() {
  // sudah login? tidak perlu lihat halaman ini lagi
  if (userAktif()) {
    pindahSetelahLogin();
    return;
  }

  const tabMasuk = document.getElementById("tab-masuk");
  const tabDaftar = document.getElementById("tab-daftar");
  const formMasuk = document.getElementById("form-masuk");
  const formDaftar = document.getElementById("form-daftar");
  const errorMasuk = document.getElementById("error-masuk");
  const errorDaftar = document.getElementById("error-daftar");

  function pilihTab(nama) {
    const masuk = nama !== "daftar";
    tabMasuk.classList.toggle("aktif", masuk);
    tabDaftar.classList.toggle("aktif", !masuk);
    formMasuk.hidden = !masuk;
    formDaftar.hidden = masuk;
    errorMasuk.hidden = true;
    errorDaftar.hidden = true;
    document.getElementById("judul-form").textContent = masuk ? "Selamat Datang, Sobat Kos!" : "Gabung Jadi Pejuang Kos";
  }

  tabMasuk.addEventListener("click", () => pilihTab("masuk"));
  tabDaftar.addEventListener("click", () => pilihTab("daftar"));

  // ----- Masuk -----
  formMasuk.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email-masuk").value.trim().toLowerCase();
    const sandi = document.getElementById("password-masuk").value;

    const daftarAkun = await ambilAkun();
    const akun = daftarAkun.find((a) => a.email === email && a.sandi === sandi);

    if (!akun) {
      errorMasuk.textContent = "Email atau kata sandi salah.";
      errorMasuk.hidden = false;
      return;
    }

    masukkanUser(akun);
    pindahSetelahLogin();
  });

  // ----- Daftar -----
  formDaftar.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nama = document.getElementById("nama-daftar").value.trim();
    const email = document.getElementById("email-daftar").value.trim().toLowerCase();
    const sandi = document.getElementById("password-daftar").value;

    const daftarAkun = await ambilAkun();

    if (daftarAkun.some((a) => a.email === email)) {
      errorDaftar.textContent = "Email ini sudah terdaftar. Silakan masuk.";
      errorDaftar.hidden = false;
      return;
    }

    const akunBaru = { nama, email, sandi, bergabung: new Date().toISOString() };
    daftarAkun.push(akunBaru);
    await simpanData(KUNCI_AKUN, daftarAkun);

    masukkanUser(akunBaru); // langsung login setelah daftar
    pindahSetelahLogin();
  });

  // login.html?tab=daftar langsung membuka tab Daftar
  pilihTab(new URLSearchParams(location.search).get("tab"));
}

/* =========================================
   13. JALANKAN SESUAI HALAMAN
   ========================================= */

// Halaman yang hanya boleh dibuka setelah login
const HALAMAN_WAJIB_LOGIN = ["profil", "pesan", "riwayat", "favorit"];

async function mulai() {
  const halaman = document.body.dataset.halaman;

  // belum login tapi membuka halaman khusus member -> arahkan ke login
  if (HALAMAN_WAJIB_LOGIN.includes(halaman) && !userAktif()) {
    location.href = "login.html?lanjut=" + encodeURIComponent(halamanSaatIni());
    return;
  }

  tampilkanNavbar();
  tampilkanFooter();

  // muat data stok dulu supaya kartu bisa menampilkan sisa porsi
  terjual = await ambilData(KUNCI_TERJUAL, {});

  if (halaman === "index") halamanIndex();
  if (halaman === "katalog") halamanKatalog();
  if (halaman === "detail") halamanDetail();
  if (halaman === "pesan") halamanPesan();
  if (halaman === "riwayat") halamanRiwayat();
  if (halaman === "favorit") halamanFavorit();
  if (halaman === "profil") halamanProfil();
  if (halaman === "login") halamanLogin();
}

mulai();
