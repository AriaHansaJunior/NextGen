# NextGen — Application Architecture

Dokumen ini menjelaskan arsitektur tingkat tinggi aplikasi NextGen yang dibangun menggunakan **Vite + Vanilla JavaScript (ES Modules)** dan **Firebase (Auth + Firestore)** serta **Netlify Functions** bila diperlukan.

---

## 1. Gambaran Arsitektur Sistem

```text
+-------------------------------------------------------------------+
|                     Browser (Client — Vanilla JS)                 |
|  +------------------+  +------------------+  +-----------------+  |
|  | External Area    |  | Internal Area    |  | Super Admin     |  |
|  | (Public Routes)  |  | (Member Routes)  |  | (Admin Routes)  |  |
|  +--------+---------+  +--------+---------+  +--------+--------+  |
|           |                     |                     |           |
|           +---------------------+---------------------+           |
|                                 |                                 |
|                 Client Router & Auth Route Guard                  |
|                                 |                                 |
|                     Service Layer (src/services/)                 |
+--------------------+---------------------------+------------------+
                     |                           |
                     v                           v
      +-----------------------------+  +-----------------------------+
      | Firebase Client SDK         |  | Netlify Functions (JS)      |
      | - Firebase Auth             |  | (Operasi Server-Side Khusus)|
      | - Cloud Firestore           |  | - Admin user management     |
      | (Protected by Security Rules|  | - Privileged validation     |
      |  & Transactions)            |  | - Server-side timestamps    |
      +-----------------------------+  +--------------+--------------+
                                                      |
                                                      v
                                       +-----------------------------+
                                       | Firebase Admin SDK          |
                                       | (Firestore & Auth)          |
                                       +-----------------------------+
```

> Selama development lokal, seluruh panggilan Firebase diarahkan ke **Firebase Local Emulator Suite** (Auth Emulator & Firestore Emulator).

---

## 2. Struktur Direktori & Tanggung Jawab

```text
NextGen/
├── public/                 # Aset statis yang disalin apa adanya saat build
│   └── assets/
│       ├── images/
│       ├── icons/
│       └── fonts/
├── src/
│   ├── assets/             # Aset yang diproses/di-bundle oleh Vite
│   ├── components/         # Komponen UI reusable (navbar, modal, card, table, toast)
│   ├── layouts/            # Kerangka layout per area (ExternalLayout, InternalLayout, AdminLayout)
│   ├── pages/
│   │   ├── external/       # Halaman publik (Home, About Us)
│   │   ├── internal/       # Halaman member (Home, About Dept, Service Guide, Schedule, Absensi, SOP, Learning)
│   │   └── admin/          # Halaman Super Admin (CRUD & manajemen seluruh modul)
│   ├── services/
│   │   └── firebase/       # Inisialisasi Firebase, Auth service, Firestore repositories
│   ├── styles/             # Stylesheet global, design tokens, layout & component CSS
│   ├── utils/              # Helper murni (formatter tanggal, image optimizer, validator, router)
│   └── main.js             # Entry point aplikasi
├── database/
│   ├── schema.md           # Referensi ringkas skema Firestore
│   ├── seed.js             # Script seed lokal untuk emulator (belum diimplementasi di Session 0)
│   └── validators/         # Validator payload & aturan data (akan diisi per session)
├── docs/                   # Dokumentasi arsitektur, bisnis, workflow, dan session tracker
├── .env.example            # Template environment variables
├── .gitignore              # Daftar file/folder yang dikecualikan dari Git
├── index.html              # Single entry HTML untuk Vite
├── package.json            # Manifest npm dan script lokal
└── vite.config.js          # Konfigurasi Vite dan path alias
```

---

## 3. Strategi Routing & Akses (Direncanakan)

Aplikasi dirancang sebagai Single Page Application (SPA) ringan menggunakan Vanilla JS History API / Hash Router (keputusan final router pada Session 1/2):

- **Public Routes** (`/`, `/about`, `/login`, `/signup`): dapat diakses tanpa login.
- **Internal Routes** (`/internal/...`): dilindungi oleh route guard (wajib login + status akun aktif + sudah memiliki penetapan role/akses).
- **Super Admin Routes** (`/admin/...`): dilindungi oleh route guard (wajib login + role `super_admin`).

> **Prinsip Keamanan**: Route guard dan penyembunyian menu di frontend **bukan** mekanisme keamanan utama. Seluruh pembatasan akses wajib ditegakkan melalui **Firebase Security Rules** dan **validasi server-side** (Firestore Transactions / Netlify Functions).

---

## 4. Alur Autentikasi & Otorisasi

1. Pengguna mengakses halaman Login atau Sign Up (integrasi UI ke service Firebase dilakukan pada session berikutnya; service fondasi sudah tersedia di `src/services/firebase/`).
2. Modul fondasi S3 yang tersedia:
   - `src/services/firebase/config.js` — pembacaan `.env` terpusat (`VITE_FIREBASE_*`, deteksi missing env, gate emulator khusus `DEV`).
   - `src/services/firebase/app.js` — inisialisasi lazy & aman Firebase App, Auth, dan Firestore (tidak crash saat `.env` belum diisi).
   - `src/services/firebase/auth.js` — `registerWithEmail`, `loginWithEmail`, `loginWithGoogle`, `logoutUser`, `observeAuthState`, `getCurrentUser`.
   - `src/services/firebase/firestore.js` — `COLLECTIONS`, `USER_ROLES`, `USER_STATUS`, helper deterministic ID (`attendanceRecordPath`, `quizAttemptId`), `getUserProfile`, dan `createInitialUserProfile`.
   - `src/services/firebase/index.js` — barrel export.
3. Saat Sign Up mandiri:
   - Akun Firebase Auth langsung aktif.
   - Dokumen profil pengguna dibuat di Firestore dengan `role: 'unassigned'`, `status: 'active'`, `levelIds: []`, `divisionIds: []` (ditegakkan ketat oleh `firestore.rules`).
4. **Super Admin** menetapkan role (`member` atau `super_admin`), status aktif, divisi, dan jenjang (`levelIds`: `kids`, `teens`, `youth` — multi-level).
5. Setelah akses ditetapkan, pengguna dapat mengakses Internal Dashboard sesuai hak aksesnya.

---

## 5. Pola Pengelolaan Data & Keamanan

- **Repository / Service Pattern**: Halaman (`src/pages/`) tidak memanggil Firestore SDK secara langsung; semua akses data melewati modul di `src/services/`.
- **Optimasi Media**: Gambar dioptimalkan di sisi client (menjaga rasio aspek, memperkecil ukuran file, menjaga kualitas visual) sebelum disimpan. Video eksternal menggunakan direct link YouTube.
- **Operasi Kritis (Anti-Tampering)**:
  - **Absensi QR Code**: Validasi token sesi, masa berlaku sesi, pencegahan duplikasi (1 user = 1 record per sesi), serta penentuan `on_time` / `late` menggunakan waktu server (`serverTimestamp()` / server-side validation), bukan jam perangkat client.
  - **Learning Center (Single Attempt)**: Pembatasan 1 attempt per test per user ditegakkan menggunakan deterministik document ID (`{testId}_{userId}`) + Firestore Transaction + Security Rules (`allow create` hanya jika dokumen belum ada, `allow update, delete: if false` untuk member).
  - **Leaderboard**: Agregasi skor per tahun kalender (`2026`, `2027`, dst.) dan per divisi dihitung dari hasil test yang sah.

---

## 6. Keputusan Arsitektur yang Masih Pending

Daftar keputusan teknis yang sengaja ditunda hingga session terkait:
1. **Strategi Storage Gambar**: Apakah gambar teroptimasi disimpan di Firebase Storage (Spark Plan), layanan eksternal gratis (misal Cloudinary), atau mekanisme lain — perlu dikonfirmasi sebelum session CRUD media.
2. **Mekanisme Server-Side Privileged Operations**: Penggunaan Netlify Functions + Firebase Admin SDK vs Firestore Security Rules murni untuk operasi tertentu (misalnya pembuatan/penghapusan akun Firebase Auth oleh Super Admin).
3. **Jenis Routing SPA**: History API (`/` + Netlify `_redirects` di akhir) vs Hash Routing (`#/`).
4. **Penentuan Role di Security Rules**: Custom Claims Firebase Auth vs pembacaan dokumen `users/{uid}` di Firestore Rules.
