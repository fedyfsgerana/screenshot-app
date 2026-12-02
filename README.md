# ScreenShot

Aplikasi tangkap layar sederhana yang berjalan langsung di browser, tanpa instalasi dan tanpa server.

## Fitur

- Tangkap layar penuh, jendela aplikasi, atau tab browser
- Delay 0, 3, 5, atau 10 detik setelah sumber dipilih
- Crop area dengan mouse atau sentuhan, plus Reset ke gambar asli
- Hapus gambar dengan konfirmasi dua kali klik
- Salin ke clipboard, atau unduh sebagai PNG, JPG, atau WebP
- Tampilan responsif untuk desktop, tablet, dan mobile, tanpa scroll

## Shortcut

| Tombol     | Fungsi                          |
| ---------- | ------------------------------- |
| Esc        | Batal crop atau batal hapus     |
| Delete     | Hapus gambar (perlu konfirmasi) |
| Ctrl/⌘ + S | Unduh gambar                    |

## Menjalankan secara lokal

Fitur tangkap layar hanya berjalan lewat HTTPS atau localhost, jadi jangan buka `index.html` langsung dari folder. Gunakan salah satu cara ini:

- VS Code: pasang ekstensi Live Server, lalu klik "Go Live"
- Python: jalankan `python -m http.server` di folder ini, lalu buka http://localhost:8000

## Publikasi ke GitHub Pages

1. Unggah semua file ke repository publik.
2. Buka Settings, lalu Pages.
3. Pilih "Deploy from a branch", branch `main`, folder `/ (root)`, lalu Save.
4. Situs akan tersedia di `https://username.github.io/screenshot-app/`.

## Dukungan browser

Berjalan di Chrome, Edge, dan Firefox versi desktop. Browser di Android dan iOS belum mendukung tangkap layar dari halaman web.

## Struktur

```
screenshot-app/
├── index.html
├── style.css
├── script.js
├── favicon.svg
└── README.md
```
