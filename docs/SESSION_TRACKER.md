# NextGen — Session Tracker

Dokumen ini melacak progres pengembangan NextGen dari awal hingga siap deployment.

---

## Status Keseluruhan

| Session | Nama Session | Status | Ringkasan Scope |
| --- | --- | --- | --- |
| **Session 0** | Project Planning & Foundation | `COMPLETED` | Inspeksi direktori, inisialisasi Vite + Vanilla JS, struktur folder, dokumentasi lengkap, rancangan awal Firestore, persiapan environment lokal. |
| **Session 1** | Figma AI Design System & UI/UX Planning | `PENDING` | Penyusunan design specification dan prompt Figma AI (color palette monochrome, typography, layout editorial/fungsional, komponen UI) tanpa implementasi kode/routing/layout. |
| **Session 2** | Implementasi Desain Figma (Design System, Routing & Base Layouts) | `PENDING` | Implementasi hasil desain Figma ke proyek lokal: CSS design tokens, SPA router, base layouts (External, Internal, Admin), dan komponen UI dasar. |
| **Session 3** | Firebase Foundation & Database Integration | `PENDING` | Setup Firebase Client SDK & Local Emulator Suite, Auth (Email/Password + Google Sign-In), Self Sign-Up, profil `users/{uid}`, integrasi Firestore, route guards, dan baseline Security Rules. |
| **Session 4** | External Dashboard (Public) | `PENDING` | Halaman Home (Upcoming/Last Sermon, YouTube links, External SOP, Request Penayangan & Pembuatan via WhatsApp) dan About Us (Division Overview, Job Desc, PIC, Pendaftaran). |
| **Session 5** | Internal Dashboard — Core & Content Modules | `PENDING` | Internal Home (Visi/Misi/Value, Dokumentasi, Explore), About Department (Struktur Organisasi), Service Guide (Kids/Teens/Youth/Production), Upcoming Schedule & Project (Song List, Schedule/Event, Project), dan SOP Internal. |
| **Session 6** | Attendance System (QR Code) | `PENDING` | Pembuatan sesi absensi + QR Code unik, scan mandiri oleh anggota, validasi sesi & anti-duplikasi (On Time / Late), riwayat anggota, rekap bulanan/tahunan. |
| **Session 7** | Learning Center & Leaderboard | `PENDING` | Materi pembelajaran, Pre-test & Post-test (strict single-attempt via Transaction/server-side), auto-grading, dan Leaderboard tahunan dengan multi-division segmented progress bar. |
| **Session 8** | Super Admin Dashboard (Full CRUD) | `PENDING` | Manajemen anggota (multi-level membership, role, status), CRUD seluruh konten External & Internal, manajemen jadwal, sesi absensi, SOP, materi & soal quiz, serta optimasi gambar. |
| **Session 9** | Integration Testing, Security Audit & Stabilization | `PENDING` | Pengujian end-to-end lokal, audit Firebase Security Rules, pengecekan performa & responsivitas, perbaikan bug kritis. |
| **Session 10** | Production Readiness & Deployment (Final) | `PENDING` | Hanya setelah seluruh fitur stabil & disetujui: setup production Firebase Spark Plan + Netlify Free Plan, konfigurasi env, dan deployment akhir. |

> **Catatan**: Pembagian Session 1–10 di atas telah disesuaikan (S1: Figma AI Design System & UI/UX Planning, S2: Implementasi Desain Figma ke lokal, S3: Firebase Foundation & integrasi database) dan dapat disesuaikan kembali berdasarkan persetujuan pada awal setiap session.

---

## Log Session

### Session 0 — Project Planning & Foundation
- **Tanggal**: 2026-12-20
- **Status**: `COMPLETED` (seluruh Acceptance Criteria PASS).
- **Output Utama**:
  - Inisialisasi proyek Vite + Vanilla JS (`package.json`, `vite.config.js`, `index.html`).
  - Pembuatan struktur direktori modular (`public/`, `src/`, `database/`, `docs/`).
  - Pembuatan `.env.example` dan `.gitignore`.
  - Penyusunan dokumentasi proyek (`PROJECT_OVERVIEW.md`, `TECH_STACK.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `BUSINESS_RULES.md`, `DEVELOPMENT_WORKFLOW.md`, `SESSION_TRACKER.md`) serta `database/schema.md` dan `database/seed.js`.
  - Verifikasi `npm run dev` berjalan lokal tanpa error.
