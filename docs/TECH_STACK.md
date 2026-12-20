# NextGen — Technology Stack (LOCKED)

Dokumen ini menetapkan keputusan teknologi untuk proyek NextGen. **Seluruh pilihan di bawah ini bersifat LOCKED dan tidak boleh diganti tanpa persetujuan eksplisit.**

---

## 1. Stack yang Digunakan

### Frontend
- **HTML5**
- **CSS3** (Vanilla CSS, tanpa framework CSS)
- **Vanilla JavaScript (ES Modules)**
- **Vite** sebagai development server dan build tool

### Backend
- **Firebase** sebagai Backend-as-a-Service (BaaS):
  - **Firebase Authentication** (Email & Password, Google Sign-In)
  - **Cloud Firestore** (Database utama)
- **Netlify Functions (JavaScript)** apabila diperlukan untuk operasi server-side khusus (misalnya operasi privileged Super Admin, validasi server-side tambahan, atau manajemen akun via Firebase Admin SDK).

### Database
- **Firebase Cloud Firestore** (NoSQL Document Database)
- Menggunakan struktur **Collection -> Document -> Field** (dan Subcollection jika sesuai).
- **TIDAK** menggunakan MySQL, PostgreSQL, SQLite, Laravel Migration, atau PHP.

### Hosting & Plan (Target Production Akhir)
- **Netlify Free Plan** (Frontend & Netlify Functions)
- **Firebase Spark Plan** (Auth & Firestore)

> **Penting**: Selama masa development, **tidak dilakukan deployment** ke Netlify maupun Firebase. Pengembangan dan pengujian dilakukan secara lokal (Vite Dev Server + Firebase Local Emulator Suite).

### Version Control
- **Git** & **GitHub**

---

## 2. Teknologi yang Dilarang (Restrictions)

**JANGAN** menggunakan teknologi/framework berikut tanpa persetujuan:
- Laravel / PHP
- React
- Vue
- Angular
- Next.js / Nuxt / SvelteKit
- Bootstrap / Tailwind CSS / framework CSS lainnya tanpa persetujuan
- Database relasional (MySQL, MariaDB, dll.)

---

## 3. Lingkungan Pengembangan Lokal (Session 0 Baseline)

| Komponen | Versi Terverifikasi |
| --- | --- |
| Node.js | v22.19.0 |
| npm | 11.21.2 |
| Vite | ^6.2.0 (v6.4.6 installed) |
| Tailwind CSS | ^4.0.0 (`@tailwindcss/vite`) |
| Firebase JS SDK | `firebase` `^13.5.1` (modular Client SDK, diinstal pada S3) |
| Firebase Admin SDK | `firebase-admin` (server-side Netlify Functions, diinstal pada S9) |
| Firebase CLI (Emulator) | `firebase-tools` `13.35.1` (devDependency lokal, kompatibel OpenJDK 21) |
| QR Code & Scanner | `qrcode` & `html5-qrcode` (lazy-loaded di S9) |
| Java (untuk Emulator) | OpenJDK 21.0.9 (`Android Studio\jbr\bin`) |
| Git | 2.44.0 |

### Dependensi Tambahan yang Direncanakan (Belum Diinstal di S3)
- `firebase-tools` (Local Emulator Suite CLI) — belum terinstal secara global; dapat dijalankan via `npx firebase-tools emulators:start` atau diinstal saat pengujian Emulator penuh.
- Library QR Code generator & scanner (client-side Vanilla JS, misal `qrcode` & `html5-qrcode`) — akan dievaluasi dan disepakati pada S6.
- Library client-side image compression (atau Canvas API bawaan browser) — akan ditentukan pada S8.
