# Wedding Planner Management System

Platform komprehensif untuk perencanaan dan manajemen pernikahan secara terstruktur, terukur, dan kolaboratif. Sistem ini mencakup seluruh siklus persiapan pernikahan: mulai dari perbandingan paket vendor/WO vs swakelola (DIY), alokasi anggaran dan pelunasan termin, tabungan multi-instrumen dan investasi, buku tamu digital dan integrasi RSVP WhatsApp, manajemen checklist dan kalender persiapan, hingga pemindaian QR code meja resepsionis Hari H dan pencatatan tanda kasih/amplop.

---

## 1. Arsitektur dan Teknologi

Proyek ini dibangun menggunakan struktur monorepo berbasis Bun Workspaces dengan pemisahan tanggung jawab (*separation of concerns*) yang ketat antara antarmuka, logika bisnis, dan tipe data bersama:

* **Runtime & Package Manager**: Bun (v1.2+)
* **Framework Web**: SvelteKit 2 dengan Svelte 5 (menggunakan paradigma modern Runes: `$state`, `$derived`, `$effect`, `$props`)
* **Bahasa**: TypeScript 5 (Strict Mode)
* **Styling**: Tailwind CSS v4 dengan palet tema warna *warm neutral stone & brass*
* **Ikonografi**: Lucide Svelte (SVG granular, tanpa penggunaan emotikon)
* **Database**: MySQL 8+
* **Object-Relational Mapping (ORM)**: Drizzle ORM dengan Drizzle Kit untuk manajemen migrasi
* **Autentikasi & Keamanan**: JSON Web Token (JWT) berbasis library `jose` yang disimpan dalam cookie HttpOnly `SameSite=Strict`, enkripsi kata sandi menggunakan `bcryptjs`
* **Validasi Skema**: Zod untuk seluruh validasi *payload* input API
* **Identifikasi Entitas**: ULID (*Universally Unique Lexicographically Sortable Identifier*) untuk seluruh kunci primer (primary key) tabel

---

## 2. Struktur Repositori

```text
wedding-planner/
├── apps/
│   └── web/                               # Aplikasi SvelteKit utama (Frontend + API Routes)
│       ├── src/
│       │   ├── hooks.server.ts            # Middleware verifikasi sesi JWT dan proteksi rute
│       │   ├── lib/
│       │   │   ├── components/            # Komponen UI (RichTextEditor, CurrencyInput, dsb.)
│       │   │   └── server/
│       │   │       ├── auth/              # Utilitas JWT, hashing password, dan cookie
│       │   │       ├── db/                # Drizzle schema (24 tabel MySQL), migrasi, dan seed demo
│       │   │       └── utils/             # Audit logs, response helpers, ULID generator, route guards
│       │   └── routes/                    # Halaman antarmuka dan REST API endpoints
│       │       ├── (auth)/                # Login dan registrasi akun
│       │       ├── api/                   # REST API publik dan terproteksi (/api/weddings/*)
│       │       ├── budget/                # Manajemen anggaran & pencatatan termin pembayaran
│       │       ├── check-in/              # Meja resepsionis Hari H (QR scanner & souvenir)
│       │       ├── comparator/            # Analisis pembanding paket WO vs paket mandiri (DIY)
│       │       ├── dashboard/             # Ringkasan KPI, countdown, dan ringkasan eksekutif
│       │       ├── gifts/                 # Buku tanda kasih & amplop digital/tunai
│       │       ├── guests/                # Buku tamu, alokasi pax, dan integrasi WhatsApp blast
│       │       ├── rsvp/[code]/           # Halaman publik konfirmasi kehadiran tamu
│       │       ├── savings/               # Tabungan bulanan & portofolio investasi persiapan
│       │       ├── settings/              # Konfigurasi data acara, target biaya, dan kolaborator
│       │       ├── timeline/              # Kalender bulanan, papan kanban, dan agenda persiapan
│       │       └── vendors/               # Direktori vendor, kategori dinamis, dan catatan WYSIWYG
│       ├── drizzle.config.ts              # Konfigurasi Drizzle Kit untuk MySQL
│       ├── svelte.config.js               # Konfigurasi SvelteKit adapter-node
│       └── vite.config.ts                 # Konfigurasi bundler Vite
├── packages/
│   ├── shared-types/                      # Kontrak tipe data TypeScript dan enum bersama
│   └── shared-utils/                      # Utilitas murni: perhitungan budget, tabungan, scoring vendor, formatting
├── package.json                           # Root manifest Bun workspace
└── README.md                              # Dokumentasi sistem
```

---

## 3. Fitur dan Modul Sistem

### A. Dashboard & Analitik Eksekutif (`/dashboard`)
* Ringkasan hitung mundur menuju tanggal pernikahan (H-Day countdown).
* Indikator KPI terpadu: realisasi anggaran terpakai vs target, saldo tabungan terkumpul, konfirmasi kehadiran tamu (hadir, ragu-ragu, tidak hadir), serta status vendor yang telah dipesan (*booked*).
* Riwayat log audit (*audit trail*) untuk memantau perubahan data oleh anggota tim/kolaborator.

### B. Modul Anggaran & Termin Pembayaran (`/budget`)
* Struktur biaya dua tingkat: Kategori Induk (*Category*) dan Rincian Pengeluaran (*Budget Item*).
* Pemantauan biaya ganda: Estimasi Rencana (*Planned Cost*) vs Biaya Negosiasi Riil (*Negotiated Cost*).
* Penugasan vendor (*vendor assignment*) pada kategori maupun item pengeluaran.
* Riwayat pembayaran bertahap (*subgrid partial payments*) untuk mencatat termin DP, termin lanjutan, dan pelunasan beserta nomor bukti transfer.
* Perhitungan otomatis sisa hari menuju batas waktu pelunasan per item.
* Format input nominal Rupiah dinamis dengan *thousand separator* otomatis.

### C. Modul Tabungan & Portofolio Investasi (`/savings`)
* Alokasi tabungan wajib bulanan berdasarkan sisa bulan persiapan menuju hari H.
* Mekanisme fleksibel: setoran dapat dicicil berkali-kali dalam masa jatuh tempo satu bulan.
* Pemindahan surplus otomatis: jika target kebutuhan bulan berjalan telah terpenuhi, kelebihan setoran dialokasikan sebagai pemasukan lain tanpa mengacaukan target bulan berikutnya.
* Manajemen multi-instrumen tabungan dan investasi:
  * Kas / Rekening Giro (Nilai stabil)
  * Reksa Dana Pasar Uang / Pendapatan Tetap (Nilai modal vs nilai pasar terkini, otomatis menghitung *floating profit/loss*)
  * Emas Batangan / Logam Mulia (Nilai modal vs nilai buyback terkini)
* Kartu sorotan (*highlight card*) total aset portofolio persiapan dan grafik proyeksi garis (*line chart*).

### D. Modul Direktori Vendor (`/vendors`)
* Master kategori dinamis: 14 kategori bawaan (Venue, Katering, Dekorasi, WO, Dokumentasi, MUA, Busana, Undangan, Musik, MC, Souvenir, Transportasi, dsb.) dengan kapabilitas menambah, mengedit, atau menghapus kategori kustom.
* Pengubah status instan (*1-click status switcher*): *Prospect*, *Contacted*, *Negotiating*, *Booked*, *Rejected*.
* Catatan teknis vendor terintegrasi editor teks kaya (WYSIWYG) untuk menyimpan klausul kontrak, rincian paket *include/exclude*, bonus, dan termin negosiasi.
* Filter pencarian cepat berdasarkan kategori dan status kerjasama.

### E. Modul Pembanding Paket WO vs DIY (`/comparator`)
* Matriks komparasi berdampingan antar Wedding Organizer (misalnya WO A vs WO B) serta paket-paket layanannya (Bronze, Silver, Gold, Platinum).
* Komparasi langsung dengan skenario swakelola (*Do-It-Yourself / DIY*).
* Analisis kesenjangan layanan (*gap analysis*): mendeteksi item layanan checklist pernikahan yang belum tercakup dalam paket terpilih sehingga mencegah biaya tak terduga.
* Master katalog layanan pernikahan yang dapat dikelola (tambah, edit nama, kelola kategori layanan).

### F. Modul Timeline & Checklist Persiapan (`/timeline`)
* Tiga mode tampilan fleksibel:
  1. **Kalender Bulanan (*Monthly Calendar*)**: Grid hari Senin – Minggu dengan navigasi bulan, penanda tanggal hari ini, highlight tanggal Hari H pernikahan, dan tombol tambah tugas langsung pada tanggal yang dipilih.
  2. **Papan Kanban**: Kolom status kerja (*To Do*, *In Progress*, *Blocked*, *Done*) dengan dependensi prasyarat antar-tugas.
  3. **Agenda Kronologis**: Daftar tugas urut waktu terdekat.
* Indikator hitung mundur relatif: tag *milestone* (H-12 bln, H-6, H-3, H-1M, H-1W, Hari H) dan hitungan hari tersisa (*Sisa N hari*, *Hari ini*, *Terlewat N hari*).
* Filter peringatan tugas terlewat (*overdue warning filter*).
* Centang cepat 1-klik (*quick complete*) langsung pada kartu.
* Catatan teknis dan instruksi PIC berbasis WYSIWYG editor.
* Tombol cetak rundown (*print-friendly view*) siap cetak untuk panduan tim lapangan.

### G. Modul Buku Tamu & WhatsApp Blast (`/guests`)
* Pengelompokan tamu (*family bride*, *family groom*, *friend bride*, *friend groom*, *colleague*, *other*).
* Alokasi jumlah pax dan perizinan pendamping (*plus one*).
* Generator QR Code unik per kelompok tamu untuk undangan fisik maupun digital.
* Integrasi sesi WhatsApp gateway untuk pengiriman undangan digital personal secara massal (*blast*) langsung ke nomor kontak tamu.

### H. Modul Check-In Meja Resepsionis (`/check-in`)
* Pemindai QR Code kamera langsung di meja resepsionis Hari H.
* Pencatatan kehadiran instan, jumlah pax riil yang hadir, verifikasi meja/VIP, dan penyerahan souvenir.
* Metrik kehadiran langsung (*live guest count*) untuk koordinasi dengan tim katering gedung.

### I. Modul Tanda Kasih & Amplop (`/gifts`)
* Pencatatan amplop tunai fisik pada kotak resepsi, transfer perbankan/QRIS, dan kado fisik.
* Terhubung langsung dengan basis data kelompok tamu dari modul Buku Tamu.
* Akses pintasan pencatatan 1-klik dari baris daftar tamu di modul Buku Tamu.

---

## 4. Prasyarat Sistem

Sebelum menjalankan aplikasi, pastikan sistem lokal Anda telah terpasang perangkat lunak berikut:

1. **Bun**: Versi 1.2.0 atau yang lebih baru ([https://bun.sh](https://bun.sh))
2. **MySQL**: Versi 8.0 atau yang lebih baru (aktif di *port* default 3306)
3. **Node.js**: (Opsional, untuk kompatibilitas utilitas eksternal) Versi 20 LTS

---

## 5. Panduan Instalasi dan Menjalankan Proyek

### Langkah 1: Kloning Repositori
```bash
git clone <url-repositori-anda>
cd wedding-planner
```

### Langkah 2: Pemasangan Dependensi
Jalankan perintah berikut di direktori utama (*root*):
```bash
bun install
```

### Langkah 3: Konfigurasi Environment Variables
Buka direktori `apps/web/`, duplikasi file konfigurasi contoh `.env.example` menjadi `.env`:
```bash
cp apps/web/.env.example apps/web/.env
```

Sesuaikan variabel koneksi database dan kredensial pada file `apps/web/.env`:
```env
# Koneksi Database MySQL
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=wedding_planner

# Kredensial Keamanan Sesi
JWT_SECRET=kunci_rahasia_jwt_minimal_64_karakter_acak_untuk_keamanan_produksi
JWT_EXPIRY_SECONDS=86400
REFRESH_TOKEN_EXPIRY_DAYS=30

# URL Aplikasi
APP_URL=http://localhost:5173

# Integrasi Layanan WhatsApp (Opsional untuk WhatsApp Blast)
WA_API_URL=http://localhost:3000
WA_SESSION_NAME=wedding
WA_API_SECRET=

# Konfigurasi Unggahan Dokumen
UPLOAD_DIR=./static/uploads
MAX_FILE_SIZE_MB=5
NODE_ENV=development
```

> **Catatan Database**: Pastikan basis data MySQL bernama `wedding_planner` telah dibuat terlebih dahulu di server MySQL lokal Anda:
> ```sql
> CREATE DATABASE IF NOT EXISTS wedding_planner CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
> ```

### Langkah 4: Migrasi Skema Database
Generate file migrasi SQL Drizzle dan jalankan migrasi ke database:
```bash
# Dari root monorepo:
bun run db:generate
bun run db:migrate
```

### Langkah 5: Mengisi Data Percontohan Lengkap (Opsional)
Untuk menguji seluruh fitur dengan data simulasi realistis (budget, vendor, paket WO, checklist timeline, data tamu, dan simulasi amplop):
```bash
bun run --cwd apps/web db:seed
```

### Langkah 6: Menjalankan Server Development
Jalankan aplikasi dalam mode pengembangan:
```bash
bun run dev
```

Aplikasi web dapat diakses melalui peramban di alamat: **`http://localhost:5173`**

---

## 6. Akun Uji Coba Bawaan (Demo Account)

Jika Anda telah menjalankan perintah `db:seed`, akun uji coba berikut siap digunakan:

* **Email**: `radengozal@gmail.com`
* **Password**: `password123`
* **Peran**: Calon Pengantin Pria (*Groom / Admin*)
* **Status Acara**: Pernikahan Terdaftar (*Puri Ardhya Garini Ballroom*)

---

## 7. Referensi Perintah (Script Reference)

| Perintah | Lokasi | Keterangan |
| :--- | :--- | :--- |
| `bun run dev` | Root | Menjalankan aplikasi web SvelteKit dalam mode development |
| `bun run build` | Root | Mengompilasi aplikasi web untuk siap rilis produksi (*node build*) |
| `bun run check` | `apps/web` | Menjalankan sinkronisasi SvelteKit dan pemeriksaan tipe TypeScript (*svelte-check*) |
| `bun run db:generate` | Root | Menghasilkan berkas migrasi SQL berdasarkan perubahan skema Drizzle |
| `bun run db:migrate` | Root | Menerapkan seluruh antrean migrasi SQL ke database MySQL |
| `bun run db:seed` | `apps/web` | Mengisi data percontohan lengkap (*comprehensive demo data*) |
| `bun run db:studio` | Root | Membuka antarmuka Drizzle Studio web GUI di browser untuk inspeksi tabel |

---

## 8. Standar Kode dan Konvensi Desain

1. **Integritas Antarmuka Tanpa Emotikon**:
   Seluruh antarmuka pengguna mengutamakan kejelasan tipografi dan menggunakan ikon vektor formal dari pustaka `lucide-svelte`. Hindari penambahan karakter emotikon/emoji pada teks, label, maupun notifikasi.
2. **Konsistensi Desain Visual**:
   Menggunakan hierarki desain bernuansa netral hangat (*warm stone* dan aksen *brass/amber*) dengan kontras tinggi yang ramah dibaca pada berbagai resolusi layar (desktop, tablet, dan smartphone).
3. **Format Mata Uang Standar**:
   Seluruh angka finansial wajib diformat menggunakan pemisah ribuan standar Indonesia (`Rp 150.000.000`) dan didukung kontrol input `CurrencyInput` agar terhindar dari salah ketik digit nol.
4. **Validasi dan Penanganan Tanggal**:
   Menggunakan zona waktu lokal Indonesia (`Asia/Jakarta`) dengan penanganan format tanggal ISO dan penamaan hari/bulan resmi Bahasa Indonesia.
