# NextGen — Project Overview

## 1. Identitas Aplikasi

- **Nama Aplikasi**: NextGen
- **Domain**: Manajemen Departemen Multimedia Gereja
- **Jenis Aplikasi**: Web Application (bukan sekadar company profile atau landing page)

> **Catatan Identitas Visual**: **GAZU** BUKAN nama aplikasi dan BUKAN identitas branding NextGen. GAZU hanya digunakan sebagai referensi visual (color palette, styling, typography, visual direction, dan layout inspiration). Nama dan branding aplikasi tetap **NextGen**.

---

## 2. Tujuan Aplikasi

NextGen dirancang untuk mengelola seluruh aktivitas operasional, informasi, dokumentasi, dan pengembangan kompetensi departemen Multimedia Gereja:

1. Menyediakan informasi departemen Multimedia kepada pihak eksternal (jemaat, komisi lain, pelayanan terkait).
2. Menjadi pusat informasi dan koordinasi anggota departemen Multimedia.
3. Mengelola jadwal pelayanan, event, song list, dan project departemen.
4. Mengelola pencatatan kehadiran (absensi) anggota berbasis QR Code serta pelaporannya.
5. Menyediakan panduan operasional (Service Guide dan SOP) dan materi pembelajaran teknis.
6. Memantau perkembangan kemampuan anggota melalui Pre-test, Post-test, dan Leaderboard.
7. Memusatkan pengelolaan seluruh konten, anggota, dan data operasional melalui Super Admin Dashboard.

---

## 3. Tiga Area Utama Aplikasi

### A. External Dashboard (Public — Tanpa Login)

Dapat diakses oleh publik tanpa autentikasi. Memiliki dua menu utama:

1. **Home**
   - **Upcoming Sermon**: jadwal ibadah selama satu minggu ke depan.
   - **Last Sermon**: dokumentasi kegiatan selama satu minggu terakhir.
   - **Direct YouTube Link**: tautan langsung ke video YouTube terkait.
   - **SOP untuk Pihak Eksternal**: panduan prosedur permintaan/kerja sama.
   - **Request Penayangan**: poster, video, dan kebutuhan penayangan lainnya.
   - **Request Pembuatan**: poster, logo, video, dan kebutuhan kreatif lainnya.
   - **Contact Action**: diarahkan ke WhatsApp pihak terkait.

2. **About Us**
   - **Division Overview**: gambaran umum setiap divisi di departemen Multimedia.
   - **Job Description**: uraian tugas masing-masing divisi.
   - **Daftar PIC**: daftar Person in Charge untuk setiap divisi.
   - **Informasi Pendaftaran Pelayanan**: panduan bergabung menjadi pelayan Multimedia.
   - **Contact Action**: diarahkan ke WhatsApp pihak terkait.

---

### B. Internal Dashboard (Member — Wajib Login & Terotorisasi)

Hanya dapat diakses oleh anggota yang sudah login dan telah memperoleh penetapan role/akses oleh Super Admin.

Memiliki enam menu utama ditambah modul **Learning Center**:

1. **Home**
   - Visi, misi, dan value departemen.
   - Dokumentasi kegiatan terbaru.
   - Explore section: akses cepat ke **Service Guide**, **Upcoming Schedule and Project**, dan **Learning Center**.

2. **About Department**
   - Struktur organisasi departemen.
   - Jabatan dan nama anggota yang relevan.
   - Informasi role dalam departemen.

3. **Service Guide**
   - Panduan pelayanan per kategori:
     - **Kids**
     - **Teens**
     - **Youth**
     - **Production**
   - Berisi persiapan sebelum pelayanan, jadwal latihan, tugas, checklist, dan ketentuan masing-masing pelayanan.

4. **Upcoming Schedule and Project**
   - **Song List** (dibagi menjadi tiga kategori: **Cornerstone**, **Teens**, **Kids**).
   - **Schedule and Event**.
   - **Project**.

5. **Absensi**
   - Sistem QR Code per sesi absensi.
   - Pencatatan kehadiran oleh anggota melalui scan mandiri.
   - Attendance report (rekap bulanan dan tahunan).
   - Riwayat kehadiran per anggota.
   - Persentase **On Time** dan **Late**.

6. **SOP**
   - Do & Don't.
   - Basic Rules.
   - Panduan teknis pengoperasian.
   - Konten dapat ditampilkan sebagai halaman penuh atau popup/modal.

7. **Learning Center** (Modul Utama Internal)
   - Materi pembelajaran teknis.
   - Pre-test dan Post-test (maksimal 1 attempt per test per user, tanpa batas waktu).
   - Tingkat kesulitan.
   - Penilaian otomatis.
   - Leaderboard tahunan dengan progress bar per divisi (warna sesuai divisi, ranking berdasarkan total skor).

---

### C. Super Admin Dashboard (Administration)

Hanya dapat diakses oleh pengguna dengan role **Super Admin**.

Fungsi pengelolaan menyeluruh:
- CRUD konten External Dashboard.
- CRUD konten Internal Dashboard.
- CRUD anggota (create, read, update, deactivate, delete).
- Pengelolaan role dan jenjang (multi-level membership).
- Pengelolaan struktur organisasi.
- Pengelolaan jadwal, event, song list, dan project.
- Pengelolaan sesi absensi, QR Code, dan laporan kehadiran.
- Pengelolaan SOP dan Service Guide.
- Pengelolaan Learning Center, materi, quiz, dan soal.
- Pengelolaan leaderboard dan data terkait.

---

## 4. Arah Desain (Design Direction)

- **Gaya Visual**: Monochrome (dominan hitam, putih, dan abu-abu), minimalist, modern, clean, editorial layout, whitespace yang cukup, dan typography yang tegas.
- **Referensi Visual**: Mengacu pada gaya GAZU untuk palet warna, tipografi sementara (heading, subheading, body text, description, caption), dan arah layout.
- **Perbedaan Karakter Area**:
  - **External Dashboard**: Layout editorial yang lebih ekspresif.
  - **Internal & Super Admin Dashboard**: Layout lebih fungsional dengan tetap mempertahankan design language NextGen.
- **Status Desain**: Desain final belum dibuat pada Session 0 dan akan dikerjakan pada tahap berikutnya (menggunakan Figma AI). Font final juga belum ditetapkan.
