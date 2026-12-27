# Product Requirements Document (PRD)
# LabSpace TI UMS: Perombakan Total Antarmuka & Pengalaman v70

**Versi Dokumen:** 1.0 (Overhaul v69 -> v70)
**Produk:** LabSpace TI UMS (Sistem Monitoring Ketersediaan & Reservasi Lab Komputer Gedung J FKI UMS)
**Lokasi Operasional:** Gedung J Lantai 2 (Ruang J.2.1, J.2.2, J.2.3, J.2.4), Fakultas Komunikasi dan Informatika, Universitas Muhammadiyah Surakarta, Kampus II Pabelan, Kartasura
**Stack Teknis:** Zero-dependency Static SPA (`server.mjs`, HTML5 semantik, CSS 3-layer tokens, Vanilla JS ES6+, GSAP 3 + ScrollTrigger lokal, `qrcode.min.js`)
**Mode Kualitas:** Antislop DURING, WCAG 2.2 AA, Responsive 320px - 1440px, Bilingual EN/ID, Light & Dark Mode

---

## 1. Latar Belakang & Pernyataan Masalah

LabSpace TI UMS v69 sudah memiliki logika fungsional yang lengkap untuk operasional laboratorium komputer Gedung J (jadwal harian dan mingguan, validasi anti-bentrok, verifikasi laboran, E-Ticket QR, surat izin cetak PDF, dan manajemen master data). Namun, dari sisi pengalaman visual dan interaksi, versi v69 memiliki masalah utama:

1. **Identitas visual terasa tertinggal dan tidak konsisten dengan merek:** Palet *Warm Stone* (krem-cokelat) dan tombol hitam datar tidak selaras dengan logo asli `LS` biru kobalt ([assets/logo-ls.png](assets/logo-ls.png)) maupun karakter laboratorium teknik informatika modern.
2. **Tombol dan kontrol terasa kaku ("jaman dulu"):** Tidak ada respon taktil saat hover dan tekan (*press feedback*), indikator tab berpindah secara instan tanpa kontinuitas spasial, dan hirarki tombol primer/sekunder lemah.
3. **Pola animasi terasa seperti template generik:** Pemakaian smooth-scroll *Lenis* (scroll-jacking) membuat scroll terasa lamban, sementara hampir setiap blok kartu memakai animasi *fade-up on scroll* yang repetitif.
4. **Aset foto laboratorium asli belum dimanfaatkan di halaman utama:** Foto ruang asli (`j21.webp` sampai `j24.webp`) tersedia di direktori aset tetapi tidak tampil di kartu showcase ruang pada halaman Landing.
5. **Detail kebersihan copy dan aksesibilitas perlu dirapikan:** Masih ada em dash pada teks FAQ, beberapa batas kontras non-teks di mode gelap perlu diperketat, dan navigasi responsif tablet/mobile perlu jarak aman yang lebih presisi.

---

## 2. Tujuan, Non-Tujuan, dan Anti-Tujuan

### 2.1 Tujuan Utama (Goals)
- **Tampilan modern yang langsung dikenali sebagai LabSpace TI UMS:** Menyelaraskan seluruh sistem warna, tipografi, dan komposisi ke arah **Architectural Cobalt Studio** yang berakar dari logo `LS` biru kobalt dan foto ruang Gedung J.
- **Interaksi tombol dan gerak yang hidup serta taktil:** Menghadirkan tombol berdimensi halus dengan respon hover/press presisi, *sliding pill indicator* pada tab dan kontrol segmen, serta koreografi GSAP yang terfokus (Hero entrance 1 kali, 4-step workflow sticky scroll, dan kedalaman spasial pada Live Snapshot serta E-Ticket Wallet).
- **Keterpakaian penuh di 10 view operasional:** Memastikan tampilan modern tidak mengorbankan kecepatan pindai jadwal, kejelasan formulir anti-bentrok, maupun efisiensi kerja Laboran di Admin Console 5 tab.
- **Kepatuhan penuh WCAG 2.2 AA dan Antislop DURING:** Seluruh pasangan warna terverifikasi kontrasnya di mode terang dan gelap, navigasi keyboard lengkap (`Tab`, `Enter`, `Space`, `Escape`), target sentuh minimal 44x44px, tanpa konten fiktif atau statistik karangan.

### 2.2 Non-Tujuan (Non-Goals)
- Tidak memigrasikan proyek ke framework berat (React/Next.js/Vite) atau menambah backend database eksternal. Proyek harus tetap berjalan mandiri di localhost melalui `npm run dev` (`node server.mjs`) dengan persistensi `localStorage`.
- Tidak mengubah struktur data inti `localStorage` (`labspace_ums_v4`) atau menghapus akun demo (`labspace123`) yang sudah dipakai untuk pengujian.
- Tidak menambahkan fitur fiktif yang tidak punya implementasi nyata (tidak ada tombol mati, tidak ada testimoni karangan, tidak ada metrik palsu).

### 2.3 Anti-Tujuan (Anti-Goals)
- **Bukan AI slop generik:** Dilarang menggunakan gradien biru-ungu generik, glow berlebihan di semua kartu, glassmorphism di seluruh permukaan, kartu fitur seragam yang berulang di tiap section, atau buzzword pemasaran kosong.
- **Bukan pameran animasi yang lamban:** Dilarang memakai scroll-jacking (*Lenis*) atau animasi lambat yang menghalangi mahasiswa mengecek ruang kosong dengan cepat.
- **Bukan desktop-only:** Tampilan mobile (320px, 390px) dan tablet (768px, 820px, 1024px) tidak boleh terpotong, meluap horizontal, atau tertutup bottom navigation.

---

## 3. Pendekatan Desain yang Dipertimbangkan & Keputusan

Sebelum penulisan spesifikasi, tiga pendekatan dievaluasi:

| Pendekatan | Ringkasan | Trade-off | Status |
|---|---|---|---|
| **Opsi A: Architectural Cobalt Studio (Precision Spatial)** | Identitas biru kobalt dari `logo-ls.png`, kanvas arsitektural terang/gelap presisi, tipografi Bricolage Grotesque + DM Sans + IBM Plex Mono, tombol taktil berdimensi, GSAP terukur, glassmorphism dibatasi maks 2 permukaan fokal. | Keseimbangan terbaik antara kesan modern berkarakter di Landing dan kenyamanan pindai tinggi di Jadwal & Admin Console. | **Dipilih User** |
| **Opsi B: Kinetic Dark-First Spatial** | Default Dark Mode pekat dengan rim-light kobalt dan respon pointer lebih agresif. | Kuat di Landing, namun lebih melelahkan untuk kerja operasional tabel dan jadwal harian. | Ditolak |
| **Opsi C: Swiss Technical Editorial** | Grid hairline ketat, sudut tajam 4-6px, gerak minimal tanpa kedalaman spasial. | Sangat cepat dipindai, namun terasa terlalu tenang dibanding keinginan user akan tombol dan animasi modern. | Ditolak |

---

## 4. Persona Pengguna & Alur Tugas Inti

1. **Pengunjung / Mahasiswa Belum Login (Guest)**
   - *Tujuan:* Mengecek ruang lab mana yang sedang kosong hari ini di Gedung J, melihat spesifikasi PC/software tiap ruang (`J.2.1` - `J.2.4`), memahami syarat pengambilan kunci, lalu masuk atau mendaftar akun UMS.
2. **Mahasiswa Terdaftar (Role: `mahasiswa`)**
   - *Tujuan:* Mencari blok waktu kosong 1-3 jam sesuai kebutuhan PC/software (Smart Slot Finder atau Lab Availability), mengajukan reservasi tanpa bentrok, mengedit atau membatalkan permohonan yang masih *Pending*, serta menyimpan/mencetak QR E-Ticket dan Surat Izin PDF setelah disetujui.
3. **Laboran / Admin Lab (Role: `laboran`)**
   - *Tujuan:* Memverifikasi antrean reservasi mahasiswa (Approve/Reject dengan catatan cepat dan validasi ulang bentrok), melakukan *Desk Key Handover & Ticket Check-In* di lantai 2, membuat booking langsung/blokir ruang, mengelola master ruang lab (termasuk toggle Maintenance), mengelola jadwal praktikum rutin, mengekspor laporan pemanfaatan CSV, dan mengelola akun pengguna.

---

## 5. Lingkup Fungsional Lengkap (10 View + Sistem Global)

Seluruh fitur eksisting harus tetap 100% fungsional setelah perombakan total:

### 5.1 Shell & Navigasi Global
- **Header Melayang Presisi:** Logo `LS` asli, judul brand + subjudul lokasi Gedung J, navigasi desktop dengan *sliding active indicator*, quick search terintegrasi (`Ctrl+K`) saat login, pemilih bahasa `EN / ID`, toggle tema `Light / Dark` yang sinkron penuh, lonceng notifikasi dengan popover, tombol aksi auth (Guest) atau tombol menu mobile.
- **Workspace Sidebar (`cf-sidebar`):** Muncul saat pengguna masuk, terstruktur berdasarkan kelompok destinasi (Workspace, Student Tools, Admin Center), mendukung tombol collapse (`aria-expanded`), penanda rute aktif yang tetap terlihat saat mode ikon, dan kartu akun dengan popover statistik + akses cepat profil/logout.
- **Mobile Bottom Nav & Mobile Drawer:** 5 destinasi utama maksimal di bilah bawah dengan *safe-area padding* yang tidak menutupi konten terakhir, serta drawer samping untuk pengaturan akun, bahasa, tema, dan reset sesi.
- **Floating Support Widget:** Tombol peluncur di pojok kanan bawah untuk membuka panel **LabSpace AI** (dengan prompt cepat dan kueri data lab nyata dari state aplikasi) serta **Chat CS / Lab Staff** (pilihan topik + histori pesan).

### 5.2 Daftar 10 View SPA
1. **View 0: Landing / Overview (`/`)**
   - **Hero Asimetris 1 Layar:** Judul tegas, subjudul singkat, 2 CTA utama (`Explore Lab Schedule` dan `Sign In / Register` yang dinamis saat sudah login), strip data live nyata dari state (Operational Labs `3 / 4`, Open Slots Today, Jam Operasional `07:00 - 21:00 WIB`), dan panel **Live Snapshot Building J** yang interaktif (klik ruang langsung lompat ke papan jadwal ruang tersebut).
   - **Alur Kerja 4 Langkah (Sticky Scroll Moment):** Kolom kiri menempel (*position: sticky*) menampilkan progres langkah `01 / 04` sampai `04 / 04` dan indikator bilah kemajuan yang tersinkronisasi dengan scroll native; kolom kanan berisi 4 langkah nyata (Cek Ketersediaan, Form Anti-Bentrok, Verifikasi Laboran, QR E-Ticket & Surat Izin).
   - **Kapabilitas Inti (Komposisi Berjenjang, Bukan Kartu Seragam):** Menampilkan 4 kapabilitas inti (Smart Slot Finder, Anti-Clash Engine, QR E-Ticket & Permit, LabSpace AI & Live CS) dengan hirarki visual berbeda agar tidak monoton.
   - **Showcase 4 Ruang Lab Gedung J (`J.2.1` - `J.2.4`) dengan Foto Asli:** Menampilkan foto nyata `j21.webp` sampai `j24.webp`, status live saat ini, kapasitas PC, ringkasan spesifikasi inti, jumlah slot kosong hari ini, dan tombol langsung `Check Slots`.
   - **Aturan Penggunaan & Service Desk Lantai 2:** Layout split 2 kolom: daftar 4 aturan penggunaan lab + kartu Service Desk (lokasi lantai 2, alamat Kampus II Pabelan, jam laboran, peta OpenStreetMap tertanam, dan tombol buka LabSpace AI / Chat CS).
   - **FAQ Operasional Gedung J:** 4 pertanyaan nyata terkait durasi verifikasi, edit/batal reservasi, aturan PIC kelompok, dan status Maintenance.
   - **Penutup CTA:** Blok kontras tinggi mengajak langsung membuka jadwal atau masuk akun UMS.
2. **View 1: Lab Availability (`/schedule` / `monitoring`)**
   - Strip 4 metrik nyata (Total Labs, Open Slots pada tanggal terpilih, Routine Practicums, Active Reservations).
   - Command bar: pencarian kode/spesifikasi lab, toggle Daily / Weekly dengan indikator geser, navigasi tanggal (Prev / Date Picker / Next / Today), filter chip (`All`, `Open Now`, `Has Open Slots`, `Maintenance`).
   - Legenda status (Available, Routine Practicum, Reserved, Pending) dengan warna + label teks (bukan warna saja).
   - Tab pemilihan ruang dan grid slot 07:00 - 21:00 WIB (klik slot hijau langsung mengisi form booking; klik slot terisi membuka modal detail).
   - State loading, empty state dengan aksi pemulihan (`Show All Labs`).
3. **View 2: Book a Lab (`reservasi`)**
   - Layout 2 kolom: Form pengajuan reservasi (pilih ruang dengan preview foto + spesifikasi + kapasitas, tanggal, jumlah peserta, jam mulai/selesai, keperluan, anggota tim) + panel live *Anti-Clash Check* real-time; kolom kanan menampilkan agenda terisi pada lab dan tanggal terpilih.
4. **View 3: My Bookings (`riwayat`)**
   - Filter chip status (`All`, `Pending`, `Approved`, `Rejected / Cancelled`), tombol `+ New Request`, tabel responsif (berubah menjadi kartu di mobile) dengan aksi Edit (untuk Pending), Cancel, dan buka QR E-Ticket / Surat Izin PDF (untuk Approved), serta empty state informatif.
5. **View 4: Lab Console / Admin Center (`laboran`)**
   - Role guard jika diakses non-laboran.
   - 4 kartu ringkasan operasional yang dapat diklik untuk melompat ke subpanel terkait.
   - 5 subtab dengan indikator aktif:
     - **Verification Queue:** Kartu *Desk Key Handover & Ticket Check-In* (verifikasi kode tiket `LS-2026-xxxx`), pencarian, filter status & lab, tombol `+ Direct Booking / Block`, tabel antrean dengan aksi Approve/Reject/Detail.
     - **Lab Rooms:** CRUD ruang lab dan toggle cepat Active / Maintenance.
     - **Practicum Schedule:** Pencarian, filter lab & hari, CRUD jadwal praktikum rutin.
     - **Usage Summary:** Filter periode (`All`, `This Week`, `This Month`), tabel rekap per lab, dan ekspor CSV nyata.
     - **User Accounts:** Pencarian akun dan CRUD akun mahasiswa/laboran.
6. **View 5: Smart Slot Finder (`finder`)**
   - Filter blok waktu berurutan (tanggal, durasi 1-3 jam, minimum PC, kata kunci software/lab), hasil grid blok siap pesan sekali klik, serta empty state spesifik.
7. **View 6: Lab Info & Practicum (`labs`)**
   - Direktori lengkap 4 lab Gedung J (foto asli, spesifikasi CPU/RAM/GPU/Storage/OS/Software/Network lengkap) + tabel Jadwal Praktikum Rutin Mingguan dengan filter lab.
8. **View 7: E-Ticket Wallet (`tickets`)**
   - Galeri kartu pas masuk QR E-Ticket berdesain spasial 3D halus (kode tiket, lab, jadwal, status check-in, QR code nyata dari `qrcode.min.js`, dan tombol cetak Surat Izin PDF), plus empty state.
9. **View 8: Sign In (`/login`)**
   - Split card modern: panel identitas Gedung J di sisi kiri, form masuk dengan UMS Email / NIM, toggle tampilkan sandi, tautan *Forgot Password* (OTP 2 langkah), tombol *Quick Fill* Student & Lab Technician untuk uji coba lokal, dan tautan ke Register.
10. **View 9: Register (`/register`)**
    - Split card registrasi akun mahasiswa UMS (Nama, NIM, Prodi, Email UMS, Password min 6 karakter) dengan validasi langsung di dekat field.

### 5.3 Sistem Modal & Dialog (11 Modal)
Seluruh modal tetap bekerja dengan *focus management*, penutupan via tombol `Escape` dan klik backdrop: Slot Detail, Edit Pending Reservation, E-Ticket & Printable Permit PDF, Verify Request (Laboran), Lab CRUD, Practicum Schedule CRUD, User Account CRUD, Admin Direct Booking/Block, Confirm Action, Account Settings (3 tab: Profile + Avatar Picker, Security, Preferences), dan Forgot Password OTP.

---

## 6. Spesifikasi Perombakan Teknis (v69 -> v70)

| File | Peran dalam v70 | Perubahan Utama |
|---|---|---|
| `tokens.css` *(Baru)* | Sumber kebenaran 3-layer design tokens (`Primitive -> Semantic -> Component`) untuk Light & Dark Mode | Memisahkan seluruh token warna, tipografi, spasi, radius, elevasi, dan durasi gerak agar `styles.css` bebas nilai mentah acak. |
| `styles.css` *(Rombak Total)* | Stylesheet arsitektur **Architectural Cobalt Studio** | Ditulis ulang dari nol untuk layout asimetris, tombol taktil modern, sliding indicators, galeri foto lab, tabel responsif, dark/light parity, print stylesheet untuk PDF Permit, dan breakpoint 320px-1440px. |
| `motion-engine.js` *(Baru)* | Engine interaksi & koreografi GSAP v70 | Menggantikan animasi generik lama: *Hero masked entrance*, *sticky 4-step workflow scrub*, *sliding active pill* untuk tab/segmen/filter, efek tekan taktil tombol, *spatial depth* terkendali pada 2 kartu fokal (Live Snapshot & E-Ticket), dan kepatuhan ketat `prefers-reduced-motion`. |
| `index.html` *(Rombak Struktur)* | Markup semantik HTML5 | Memuat font **Bricolage Grotesque**, **DM Sans**, dan **IBM Plex Mono**, menghapus pemuatan `lenis.min.js`, memperbarui struktur Landing agar sesuai komposisi asimetris, menambahkan dimensi `width`/`height` eksplisit pada gambar, membersihkan em dash, dan memastikan setiap kontrol memiliki atribut aksesibilitas lengkap. |
| `app.js` *(Sinkronisasi)* | Logika bisnis, state, i18n, dan render dinamis | Mempertahankan 100% fitur bisnis (anti-clash, CRUD, QR, AI/CS, auth), menghapus inisialisasi Lenis dan scroll-fade generik, mengintegrasikan foto asli `j21.webp` - `j24.webp` ke kartu showcase Landing, menghubungkan hook `window.LabSpaceMotion` untuk indikator geser & transisi view, serta membersihkan teks em dash pada kamus `I18N`. |

---

## 7. Kriteria Penerimaan & Rencana Verifikasi

Perombakan dinyatakan selesai (**PASS**) hanya jika seluruh kriteria berikut terbukti di browser nyata (`http://127.0.0.1:3000`):

1. **Zero Console & Runtime Errors:** Memuat dan menavigasi seluruh 10 view tanpa error JavaScript atau aset 404.
2. **Click-Through Lengkap (Antislop R-35):**
   - Landing -> klik Live Snapshot row -> masuk Monitoring lab terkait.
   - Landing -> toggle EN/ID & Light/Dark -> seluruh teks dan tema berubah mulus tanpa warna rusak.
   - Login -> klik *Fill Student Account* -> Sign In -> masuk Workspace dengan Sidebar aktif.
   - Monitoring -> ganti Daily/Weekly, filter chip, klik slot hijau -> masuk Book a Lab dengan slot terisi.
   - Book a Lab -> submit reservasi -> validasi anti-bentrok berjalan -> muncul di My Bookings.
   - Smart Slot Finder, Lab Info, E-Ticket Wallet -> seluruh data, filter, dan modal QR/Print Permit terbuka & tertutup dengan `Escape`.
   - Login Laboran -> verifikasi Admin Console 5 tab (Check-in tiket, Approve/Reject, Lab CRUD, Schedule CRUD, Rekap CSV, User CRUD).
   - Floating Support Widget -> buka, kirim pertanyaan ke LabSpace AI & CS, tutup.
3. **Audit Responsif (R-03):** Verifikasi visual dan *zero horizontal overflow* (`scrollWidth <= clientWidth`) pada lebar **320px**, **390px**, **768px**, **1024px**, dan **1440px**.
4. **Audit Kontras & Aksesibilitas (R-25, R-32, R-39):** Semua warna teks >= 4.5:1 (besar >= 3:1), batas kontrol >= 3:1 di kedua tema, `cursor: pointer` pada seluruh kontrol aktif, indikator `:focus-visible` jelas, `prefers-reduced-motion` mematikan gerak non-esensial.
5. **Antislop Delivery Gate (4 Blok):** Seluruh item Hard Gate, Purpose-Gate, Liveliness, dan Craftsmanship lulus dengan bukti tertulis.
