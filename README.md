# Navigation Graph — Aplikasi Navigasi Multi-Tujuan

Aplikasi web interaktif berbasis peta untuk mensimulasikan perencanaan rute dengan banyak titik tujuan (multi-tujuan), mirip fitur multi-stop pada layanan transportasi online. Proyek ini dibuat sebagai implementasi materi Struktur Data (Graf Berbobot, Adjacency Matrix, dan Algoritma Greedy) secara client-side tanpa database.

---

## Deskripsi Proyek

Pengguna dapat menentukan satu titik awal (`P1`) dan beberapa titik tujuan (`P2`, `P3`, dan seterusnya) langsung di peta, kemudian membandingkan dua metode penentuan rute:

1. **Sesuai Urutan Titik**
   Titik tujuan dikunjungi secara berurutan persis sesuai urutan yang dimasukkan pengguna (`P1 -> P2 -> P3 -> ...`).
2. **Otomatis (Greedy Algorithm / Nearest Neighbor)**
   Urutan input tujuan diabaikan. Dari posisi saat ini, sistem selalu memilih titik tujuan yang jaraknya paling dekat dan belum dikunjungi hingga seluruh tujuan selesai dikunjungi.

Untuk kedua metode tersebut, aplikasi menampilkan:
- Garis rute pada peta OpenStreetMap.
- Urutan kunjungan titik tujuan.
- Jarak untuk setiap ruas (segmen) serta jarak tempuh total dalam kilometer (`km`).

---

## Fitur Utama

- **Titik Lokasi Dinamis (Tanpa Preset Awal)**: Saat pertama kali dibuka, daftar titik dalam keadaan kosong sehingga pengguna bebas menambahkan titik awal dan tujuan sendiri.
- **Tiga Cara Menentukan Posisi Titik**:
  - Klik langsung lokasi pada peta melalui tombol **Set via Peta**.
  - Cari nama tempat/alamat di Indonesia atau ketik koordinat (`lat, lng`) melalui kolom pencarian.
  - Geser (*drag and drop*) pin marker secara langsung di atas peta dengan pembaruan garis rute secara real-time.
- **Nama Titik Real-Time**: Mengubah nama titik di panel samping langsung memperbarui label marker di peta.
- **Opsi Pulang ke Titik Awal**: Sakelar opsional untuk menutup rute kembali ke `P1` setelah semua tujuan dikunjungi.
- **Animasi Perjalanan**: Marker lingkaran bergerak menyusuri rute yang terpilih dengan tombol Mulai, Jeda, Reset, serta pilihan kecepatan (`0.5x`, `1x`, `2x`, `4x`).
- **Panel Detail Struktur Data**:
  - Tab **Urutan & Jarak Ruas** untuk melihat urutan kunjungan, jarak per ruas, jarak total, dan evaluasi keputusan tiap langkah.
  - Tab **Adjacency Matrix** untuk melihat matriks jarak ($N \times N$) antar seluruh titik.

---

## Teknologi yang Digunakan

- **HTML5 & CSS3** (Vanilla CSS modular tanpa framework eksternal)
- **JavaScript (Vanilla JS)** dengan pemisahan modul per tanggung jawab
- **Leaflet.js (v1.9.4)** untuk rendering peta interaktif dan animasi marker
- **OpenStreetMap** sebagai penyedia layer peta gratis
- **Nominatim API (OpenStreetMap)** untuk fitur pencarian alamat/nama tempat
- **Font Awesome (v6.5.1)** dan **Google Fonts (Inter & JetBrains Mono)** untuk ikon dan tipografi

---

## Struktur Proyek

```text
Project_Rute_Strukdat/
├── index.html                 # Kerangka utama halaman web dan pemuatan aset CSS/JS
├── README.md                  # Dokumentasi proyek
│
├── css/                       # Folder styling tampilan (UI)
│   ├── base.css               # Variabel warna tema, tipografi, layout utama, dan tombol
│   ├── sidebar.css            # Styling panel kontrol kiri, kartu titik, algoritma, dan tabel
│   └── map.css                # Styling area peta, pin marker, label ruas, dan animasi traveler
│
└── js/                        # Folder logika aplikasi dan struktur data
    ├── graph.js               # Rumus jarak Haversine dan pembentuk Adjacency Matrix
    ├── algorithms.js          # Implementasi mode Sesuai Urutan dan Greedy Algorithm
    ├── map-controller.js      # Pengelola peta Leaflet, marker, polyline, dan animasi gerak
    ├── ui.js                  # Pengelola tampilan DOM sidebar, log, tabel, dan geocoding
    └── main.js                # Pengendali utama (RouteApp) yang menghubungkan semua modul
```

### Ringkasan Peran File JavaScript

| File | Simbol Utama | Fungsi |
| :--- | :--- | :--- |
| `js/graph.js` | `GraphUtils` | Menghitung jarak Haversine antar koordinat (`haversineDistance`, `getDistanceBetween`) dan menyusun matriks ketetanggaan (`buildAdjacencyMatrix`). |
| `js/algorithms.js` | `RouteAlgorithms` | Menyediakan metode `solveSequentialOrder` (Sesuai Urutan), `solveGreedyNearestNeighbor` (Greedy), `buildSegmentDetails`, dan `calculateTotalDistance`. |
| `js/map-controller.js` | `MapController` | Menginisialisasi peta Leaflet, menyinkronkan pin marker yang dapat digeser, menggambar garis rute beserta label jarak ruas, serta menjalankan loop animasi berbasis `requestAnimationFrame`. |
| `js/ui.js` | `UIManager` | Merender daftar kartu titik, tabel Adjacency Matrix, rincian urutan dan jarak ruas, metrik animasi, serta melakukan pencarian koordinat lewat Nominatim. |
| `js/main.js` | `RouteApp` | Menyimpan state daftar titik, menangani event pengguna (tambah, hapus, ubah nama, pilih titik di peta), dan mengoordinasikan pembaruan peta serta UI. |

---

## Konsep Struktur Data & Algoritma

### 1. Representasi Graf dan Rumus Haversine
Setiap lokasi direpresentasikan sebagai simpul (*node*/*vertex*) dengan atribut koordinat `(lat, lng)`. Bobot sisi (*edge*) antar dua simpul dihitung menggunakan rumus jarak **Haversine** pada permukaan bola bumi ($R = 6371\text{ km}$):

$$a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)$$
$$c = 2 \cdot \operatorname{atan2}\left(\sqrt{a}, \sqrt{1-a}\right)$$
$$d = R \cdot c$$

### 2. Perbandingan Dua Metode Rute
- **Sesuai Urutan Titik (`O(N)`)**: Mengikuti indeks array `points` dari `0` sampai `N - 1` sesuai urutan input pengguna.
- **Otomatis / Greedy Nearest Neighbor (`O(N^2)`)**: Dimulai dari `points[0]`, lalu pada setiap iterasi mencari kandidat pada daftar titik yang belum dikunjungi dengan nilai `getDistanceBetween(current, candidate)` terkecil sampai daftar tersebut habis.

---

## Cara Menjalankan

Aplikasi ini berjalan sepenuhnya di sisi klien (*client-side*) tanpa memerlukan database atau instalasi dependensi tambahan.

### Cara 1: Menjalankan dengan Server Lokal Python (Disarankan)
1. Buka terminal dan arahkan ke direktori proyek:
   ```bash
   cd /home/rasyhaaa/Documents/Project_Rute_Strukdat
   ```
2. Jalankan HTTP server lokal:
   ```bash
   python3 -m http.server 8000
   ```
3. Buka browser dan kunjungi alamat:
   ```text
   http://localhost:8000
   ```

### Cara 2: Membuka File HTML Secara Langsung
Buka file `index.html` secara langsung melalui file manager atau browser:
```bash
xdg-open index.html
```

Catatan: Koneksi internet diperlukan saat menjalankan aplikasi untuk memuat tile peta OpenStreetMap, CDN Leaflet/Font Awesome/Google Fonts, serta fitur pencarian alamat Nominatim.

---

## Panduan Penggunaan Singkat

1. Klik tombol **+ Tambah** (atau **Tambah Titik Pertama**) untuk membuat `P1` sebagai Titik Awal, lalu tambahkan titik-titik tujuan berikutnya (`P2`, `P3`, dan seterusnya).
2. Atur nama dan posisi masing-masing titik menggunakan tombol **Set via Peta**, ikon pencarian alamat, atau dengan menggeser pin langsung di peta.
3. Pilih metode rute pada bagian **Cara Menjalankan Rute**:
   - **1. Sesuai Urutan Titik**
   - **2. Otomatis (Greedy Algorithm)**
4. Klik **Tampilkan Rute** untuk melihat garis rute, urutan kunjungan, jarak tiap ruas, dan total jarak pada peta maupun panel **Urutan & Jarak Ruas**.
5. Klik tombol **Mulai** pada bagian **Animasi Perjalanan** untuk melihat simulasi pergerakan menyusuri rute.
