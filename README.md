# Dhammagita

Situs lagu Buddhis Indonesia bergaya Netflix. Lagu diambil otomatis dari YouTube dan disusun mengikuti kalender Buddhis. Proyek sekolah, tanpa iklan dan tanpa login.

## Menjalankan

Buat berkas `.env.local` berisi `YOUTUBE_API_KEY=` diikuti kunci YouTube Data API v3 milikmu. Berkas ini tidak ikut ke GitHub.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Untuk memeriksa data dan aturan filter: `npm test`.

## Data

- `data/sources.json`: channel tepercaya, kata kunci per tema, aturan filter, dan lagu tentang ibu khusus Desember.
- `data/events.json`: tema tiap bulan, hari raya, dan hari Uposatha 2027 beserta sumbernya.

Channel bermode `khusus` hanya berisi lagu Buddhis. Channel `campuran` juga mengunggah hal lain, jadi judulnya harus memuat salah satu kata di `wajib`. Channel di `blockedChannels` tidak pernah tampil, termasuk dari hasil pencarian.

## Setiap tahun

Tanggal bertanda `provisional: true` belum dicocokkan dengan kalender Sangha. Setiap akhir tahun, tambahkan tanggal tahun berikutnya ke `data/events.json`. Jika belum ditambahkan, tema bulanan tetap berjalan tanpa tanggal.
