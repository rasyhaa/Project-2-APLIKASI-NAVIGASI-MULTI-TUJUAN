# Navigation Graph — Simulasi Rute Terdekat (Struktur Data)

Aplikasi web interaktif berbasis peta (Leaflet.js & OpenStreetMap) untuk navigasi multi-tujuan (1 titik awal + beberapa titik tujuan) dengan dua metode: **Sesuai Urutan** dan **Otomatis (Greedy Algorithm)**, lengkap dengan animasi pergerakan marker, jarak tiap ruas, dan jarak total.

---

## 📁 Struktur Berkas (Sudah Dipecah Agar Mudah Dipelajari)

```text
Project_Rute_Strukdat/
├── index.html                 # Kerangka utama halaman HTML
├── README.md                  # Dokumentasi & panduan fungsi tiap file
│
├── css/                       # Folder khusus TAMPILAN (Styling)
│   ├── base.css               # Warna tema, jenis font, layout utama, & gaya tombol
│   ├── sidebar.css            # Tampilan panel kiri (kartu titik, algoritma, animasi, tabel)
│   └── map.css                # Tampilan area peta, pin P1/P2/P3, & lingkaran traveler
│
└── js/                        # Folder khusus LOGIKA & INTERAKSI (JavaScript)
    ├── graph.js               # Rumus jarak Haversine & pembuatan Adjacency Matrix
    ├── algorithms.js          # Dua metode rute: Sesuai Urutan & Otomatis (Greedy Algorithm)
    ├── map-controller.js      # Mengatur peta Leaflet, marker, garis rute, & animasi jalan
    ├── ui.js                  # Mengatur tampilan kartu titik, tabel matriks, log, & cari alamat
    └── main.js                # Pengendali utama yang menghubungkan tombol dengan semua modul
```

---

## 📚 Panduan Belajar Tiap File

* **Ingin ubah tampilan / warna / ukuran?**
  * Buka folder `css/` (`base.css`, `sidebar.css`, `map.css`) atau `index.html`.
* **Ingin belajar materi Struktur Data (Graf & Matriks)?**
  * Buka `js/graph.js` — di sini ada rumus jarak **Haversine** dan pembuatan **Adjacency Matrix ($N \times N$)**.
* **Ingin belajar algoritma rutenya untuk presentasi?**
  * Buka `js/algorithms.js` — kode metode **Sesuai Urutan** (`solveSequentialOrder`) dan **Otomatis (Greedy Algorithm)** (`solveGreedyNearestNeighbor`) terpisah rapi di sini.
* **Ingin lihat cara kerja peta & animasi lingkaran bergerak?**
  * Buka `js/map-controller.js`.
* **Ingin lihat cara HTML di-update dari JavaScript?**
  * Buka `js/ui.js` dan `js/main.js`.

---

## 💻 Cara Menjalankan

Buka terminal di folder proyek lalu jalankan server lokal:
```bash
python3 -m http.server 8000
```
Kemudian buka `http://localhost:8000` di browser (atau bisa juga langsung buka `index.html`).
