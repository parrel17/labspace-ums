# LabSpace TI UMS — Warm Stone Editorial

## Arah visual

LabSpace membantu mahasiswa memilih ruang di Gedung J dan laboran mengelola peminjaman. Gunakan kesan cetakan editorial, warna batu hangat, garis halus dan fotografi lab yang tenang. Jaga agar waktu, nomor lab dan status lebih cepat dipindai daripada dekorasi.

## Struktur berkas

- `tokens.css` menyimpan palet, keluarga font, ukuran, warna status dan variabel komponen.
- `styles.css` menyimpan fondasi tata letak dan aturan cetak izin yang sudah ada.
- `stone.css` dimuat terakhir. Mayoritas aturan berlaku di media layar. Definisi font lokal juga tersedia untuk cetak.
- `assets/fonts` menyimpan font Latin dan lisensi. Newsreader digunakan untuk judul, DM Sans untuk navigasi dan teks, serta IBM Plex Mono untuk jam dan kode.
- `index.html` memuat struktur tampilan, ikon dan aset. Teks dinamis ID dan EN mengikuti kamus di `app.js`.

## Warna dan hirarki

| Peran | Terang | Gelap |
| --- | --- | --- |
| Latar | #F6F3ED | #191815 |
| Permukaan | #FFFDF9 | #24221F |
| Teks utama | #26231F | #F5F0E7 |
| Teks sekunder | #645E55 | #C2BAAF |
| Tembaga | #814927 | #DFB98C |
| Garis | #DAD4C9 | #433F38 |

Tombol utama memakai kontras tinta dan kertas. Aksen tembaga menandai pilihan, tautan dan fokus. Hijau untuk ruang tersedia, merah bata untuk bentrok, biru sabak untuk reservasi dan oker untuk status menunggu. Sertakan label pada setiap status. Gunakan ikon garis SVG berujung bulat. Pertahankan warna karakter profil dan logo pada dokumen resmi.

## Permukaan

- Beranda menempatkan judul dan tindakan bersama ilustrasi ruang. Direktori ringkas memakai foto, kode dan status ruang. Saat WebGL tidak tersedia atau pengurangan gerak aktif, gambar statis tetap tersedia.
- Masuk dan daftar memakai foto monokrom hangat di sisi formulir. Pada HP, isi pendukung berada setelah formulir.
- Jadwal dan konsol memakai navigasi samping, ringkasan angka, filter dan area kerja terpisah. Tabel memakai label per kolom pada layar lebar dan label per nilai pada layar sempit.
- Formulir menjaga label, petunjuk, nilai dan validasi tetap berdekatan. QR tetap di atas bidang putih, dengan kode dan waktu di dekatnya.
- Navigasi HP, dialog dan tombol bantuan mempertahankan kontrol yang sudah ada. Gunakan interaksi singkat serta hormati preferensi pengurangan gerak.

## Pemeriksaan visual

Tinjau pada lebar 320, 390, 720, 768, 960, 1024, 1180 dan 1440 piksel, dalam kedua bahasa dan tema. Sertakan kode ruang panjang, status praktikum, pesan kesalahan, tabel kosong, dialog dan pratinjau cetak. Jangan mengubah aturan jadwal, data pengguna atau alur pengajuan melalui lapisan tampilan.
