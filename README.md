# MeTIKcine

Aplikasi web layanan pengambilan, peminjaman, dan donasi obat P3K (pertolongan pertama pada kecelakaan) untuk mahasiswa Jurusan Teknik Informatika dan Komputer (TIK) Politeknik Negeri Jakarta (PNJ).

Website: https://metikcine-frontend.vercel.app/

Proyek akhir mata kuliah Rekayasa Perangkat Lunak Multimedia, Program Studi Teknik Multimedia Desain, Jurusan TIK PNJ, 2026.

## Fitur

**Mahasiswa**
- Registrasi dan login, termasuk login dengan akun Google
- Katalog obat dan perlengkapan P3K dengan pencarian, filter kategori, jumlah stok, dan aturan pakai
- Pengajuan pengambilan obat sekali pakai (maksimal 3 item per hari)
- Pengajuan peminjaman alat kesehatan (maksimal 7 hari) dan pengajuan pengembalian
- Donasi obat layak pakai dengan validasi tanggal kedaluwarsa dan unggah foto
- Riwayat pengajuan dan notifikasi

**Admin**
- Dasbor ringkasan aktivitas
- Pengelolaan data obat (tambah, ubah, hapus, stok)
- Persetujuan atau penolakan pengajuan, pencatatan penyerahan dan pengembalian
- Verifikasi donasi dengan pembaruan stok otomatis
- Daftar mahasiswa terdaftar

Pendaftaran mahasiswa dibatasi untuk email kampus berdomain `@stu.pnj.ac.id`.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React, Vite, React Router, Axios, Tailwind CSS |
| Backend | Node.js, Express (REST API, awalan `/api/v1`) |
| Basis data | Supabase PostgreSQL |
| Penyimpanan berkas | Supabase Storage |
| Autentikasi | JSON Web Token (JWT) dan Google OAuth |
| Deployment | Vercel (frontend dan backend sebagai dua project terpisah) |
| Kontrol versi | Git dan GitHub |

## Struktur repositori

```
MeTIKcine/
├── frontend/     # Aplikasi React + Vite
├── backend/      # REST API Node.js + Express
├── docs.api.md   # Dokumentasi endpoint API
└── README.md
```

## Menjalankan secara lokal

1. Pasang Node.js (versi LTS terbaru) dan Git.
2. Kloning repositori:
   ```bash
   git clone https://github.com/anggikmyp/MeTIKcine.git
   cd MeTIKcine
   ```
3. Siapkan proyek Supabase (basis data PostgreSQL dan bucket Storage) serta kredensial Google OAuth, lalu isi variabel lingkungan di `backend/.env` dan `frontend/.env` mengikuti berkas `.env.example` pada masing-masing folder. Jangan unggah berkas `.env` ke GitHub.
4. Jalankan backend:
   ```bash
   cd backend
   npm install
   npm start
   ```
5. Jalankan frontend di terminal lain:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Deployment

Frontend dan backend di-deploy ke Vercel sebagai dua project terpisah. Basis data dan penyimpanan berkas memakai Supabase, sehingga aplikasi dapat diakses secara daring tanpa menjalankan server lokal.

## Tim pengembang

Kelas TMD 3B, Politeknik Negeri Jakarta.

- Satrio Eko Saputra (Ketua)
- Alifa Ghafira Mustafiddin
- Anggi Komyati Purba
- Aline Lakhiza Indraswara
- Izzan Zhillan
- Myisha Asyari