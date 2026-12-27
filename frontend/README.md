# LabSpace TI UMS — Full Static Build (Localhost Ready)

Versi lengkap (`v69`) siap dijalankan & di-custom mandiri di **localhost** PC kamu tanpa koneksi ke domain/VPS maupun database.

## Cara Menjalankan di Localhost

### Opsi 1 — Node.js SPA Server (Paling Disarankan, support refresh `/login`, `/register`, `/schedule`)
```bash
npm run dev
# atau: node server.mjs
```
Lalu buka browser ke: **http://127.0.0.1:3000**

### Opsi 2 — VS Code / Antigravity Live Server
1. Buka folder `labspace-static` di VS Code / Antigravity.
2. Klik kanan `index.html` → **Open with Live Server**.

### Opsi 3 — Python / PHP Built-in Server
```bash
python3 -m http.server 3000
# atau
php -S 127.0.0.1:3000
```

## Akun Demo Bawaan
- **Mahasiswa / Laboran:** klik tombol **Fill Student Account** atau **Fill Lab Technician** di halaman Sign In (kata sandi default: `labspace123`).
- Semua data perubahan tersimpan di `localStorage` browser lokal kamu sendiri (tidak menyentuh server/domain manapun).
