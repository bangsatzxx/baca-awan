# Baca Awan

Aplikasi web sederhana buat belajar *nowcasting*: memperkirakan peluang hujan 0-3 jam ke depan dari bentuk awan, perubahan langit, kecepatan dan arah angin, kelembapan, serta tanda tambahan seperti guntur.

Proyek ini dimulai dari pengamatan langit di Bakti Jaya, Setu, Tangerang Selatan.

## Fitur

- Pilih lokasi cepat, cari kota/kecamatan, atau pakai GPS
- Data cuaca pendukung dari Open-Meteo untuk lokasi terpilih
- Skor peluang hujan 0-100
- Penjelasan alasan di balik skor
- Panduan memperkirakan kecepatan angin dari pohon dan benda di sekitar
- Jadwal foto langit pukul 09.00, 11.00, 13.00, dan 15.00 WIB
- Riwayat pengamatan yang tersimpan di browser

## Menjalankan lokal

Tidak ada dependensi yang perlu dipasang. Jalankan server statis dari folder proyek:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Tes

```bash
node --test
```

## Catatan

Baca Awan adalah alat belajar, bukan pengganti prakiraan dan peringatan resmi BMKG. Kalau terdengar guntur, segera cari tempat aman.
