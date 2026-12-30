# SEISML LAB
Platform belajar dan analisis seismik: teori + rumus, 14 lab Python (di browser, via Pyodide), machine learning, dan Supabase.

## Jalankan di komputer sendiri
    npm ci
    npm run dev
Butuh Node.js 20.19+ atau 22.12+, dan internet (Python/Pyodide diunduh dari jsDelivr saat lab pertama dijalankan).

## Hosting di GitHub Pages
1. Buat repository baru di GitHub, lalu unggah **isi** folder ini ke branch `main`:

       git init -b main
       git add .
       git commit -m "SEISML LAB"
       git remote add origin https://github.com/USERNAME/seisml-lab.git
       git push -u origin main

   Gunakan git atau GitHub Desktop agar folder `.github` ikut terunggah.
2. Di repository: **Settings > Pages > Source: GitHub Actions**.
3. Buka tab **Actions** dan tunggu "Deploy ke GitHub Pages" hijau. Bila workflow berjalan sebelum langkah 2, jalankan ulang (Run workflow).

## Supabase (opsional, untuk login dan penyimpanan cloud)
1. Buat project di supabase.com.
2. **SQL Editor**: jalankan `supabase/schema.sql`.
3. **Authentication > URL Configuration**: isi Site URL dengan alamat GitHub Pages Anda.
4. Di GitHub: **Settings > Secrets and variables > Actions > Variables**, tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (kunci *anon/publishable*).
5. Jalankan ulang workflow. Untuk lokal, salin `.env.example` menjadi `.env`.

Jangan pernah memakai kunci `service_role`/secret di aplikasi ini. Kunci anon aman di frontend karena data dilindungi Row Level Security.
Setelah akun Anda dibuat, Anda bisa mematikan pendaftaran baru di pengaturan Authentication.

## Struktur
| Folder | Isi |
|---|---|
| `src/py` | kernel Python tiap lab |
| `src/theory` | materi modul, langkah lab, kuis |
| `src/labs.json` | daftar lab dan parameternya |
| `supabase` | skema database |
| `tests` | uji kernel dan pembaca file |

## Uji
    pip install -r requirements-dev.txt
    python tests/test_kernels.py
    python tests/test_io.py

## Batasan
- Data asli: refraksi Königsee, 100 gempa STEAD, contoh BW.RJOB (lihat `public/data/ATTRIBUTION.md`). Lab lainnya masih **sintetik**.
- Data refleksi prestack asli belum disertakan.
- Deep learning hanya CNN kecil. U-Net, LSTM, PhaseNet, EQTransformer: teori saja.
- Tomografi memakai sinar lurus; migrasi Kirchhoff disederhanakan.
- Belum ada peta WebGIS.

## Seismic Processing Laboratory (`#/alur`)
Sepuluh tahap pada satu model sintetik: akuisisi, shot gather, pra-pengolahan, first break, tomografi refraksi & statik,
analisis kecepatan, NMO, stacking, migrasi, interpretasi. Kode: `src/py/proses.py`; uji: `python tests/test_proses.py`.

Batasan: data hasil pemodelan (Born/Kirchhoff, kecepatan efektif per reflektor), bukan data lapangan;
belum ada residual statics, dekonvolusi dalam alur, maupun impor SEG-Y ke alur ini.

## Gambar

Foto dan diagram ada di `public/img`. Periksa izin tiap gambar sebelum web dipublikasikan (lihat `public/img/SUMBER.md`).
