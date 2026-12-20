# NextGen — Business Rules

Dokumen ini merangkum seluruh aturan bisnis yang sudah disepakati dan **wajib dipertahankan** sepanjang proses development NextGen.

---

## 1. Authentication & User Access

1. **Metode Login**:
   - Email & Password (Firebase Authentication).
   - Google Sign-In (Firebase Authentication).
2. **Self Sign-Up**:
   - Pengguna baru dapat mendaftar sendiri.
   - Akun langsung aktif setelah registrasi di Firebase Auth.
3. **Penetapan Role & Jenjang**:
   - Super Admin menentukan role dan jenjang (level) setiap anggota.
   - Super Admin memiliki hak penuh untuk membuat, membaca, memperbarui, menonaktifkan, dan menghapus akun anggota.
4. **Proteksi Akses Default**:
   - Pengguna yang sudah registrasi tetapi **belum mendapatkan role atau penetapan akses** dari Super Admin **TIDAK BOLEH** memperoleh akses ke halaman/data Internal Dashboard.

---

## 2. Access Control (3 Tingkat Akses)

| Tingkat Akses | Deskripsi | Cakupan |
| --- | --- | --- |
| **External** | Publik (belum login atau belum memiliki role internal) | Hanya dapat mengakses halaman publik (External Dashboard). |
| **Member** | Anggota terdaftar, aktif, dan sudah diberi role oleh Super Admin | Dapat mengakses External Dashboard + Internal Dashboard sesuai hak akses & jenjangnya. |
| **Super Admin** | Administrator departemen | Dapat mengakses seluruh area serta mengelola (CRUD) seluruh konten, anggota, dan konfigurasi aplikasi. |

**Aturan Keamanan**:
- Keamanan wajib diterapkan melalui **Firebase Security Rules** dan **validasi server-side** untuk operasi privileged.
- Menyembunyikan tombol, link, atau menu di frontend **tidak dianggap** sebagai mekanisme keamanan yang cukup.

---

## 3. Multi-Level Membership

- Seorang anggota dapat tergabung dalam **lebih dari satu jenjang** sekaligus (relasi **many-to-many** antara user dan jenjang).
- Contoh kombinasi jenjang yang valid:
  - `Kids`
  - `Teens`
  - `Youth`
  - `Kids + Teens`
  - `Teens + Youth`
  - `Kids + Teens + Youth`
- **Larangan**: Jangan membuat struktur data yang mengasumsikan satu anggota hanya memiliki satu jenjang (misal field string tunggal `level`).
- **Keputusan Desain Akses (S5)**: Multi-level membership menggunakan **filter default**, bukan hard restriction: anggota `Kids`/`Teens`/`Youth` secara default melihat kategori sesuai jenjangnya (atau gabungan jika multi-level), namun tetap dapat beralih ke kategori lain apabila konten tersebut bersifat umum bagi anggota internal.

---

## 4. Attendance (Absensi QR Code)

### Alur Resmi
1. Admin membuat sesi absensi (menentukan jadwal, batas waktu On Time, masa berlaku sesi).
2. Sistem menghasilkan QR Code unik untuk sesi tersebut.
3. QR Code ditampilkan di lokasi pelayanan.
4. Anggota melakukan scan secara mandiri melalui perangkat masing-masing (dalam keadaan login).
5. Sistem mencatat kehadiran anggota.

### Aturan Ketat
- QR Code memiliki **validitas sesi** (aktif hanya selama sesi berlaku).
- QR Code **tidak dapat digunakan** untuk sesi lain.
- **Satu anggota hanya boleh memiliki satu catatan absensi per sesi** (anti-duplikasi).
- Sistem menentukan status **On Time** atau **Late** berdasarkan ketentuan jadwal sesi.
- Pencatatan dan validasi **tidak boleh** hanya mengandalkan validasi frontend (harus ditegakkan di Firestore Security Rules / Transaction / Server-side).
- Laporan harus menyediakan:
  - Rekap bulanan dan tahunan.
  - Riwayat kehadiran per anggota.
  - Persentase **On Time** dan **Late**.
- **Keputusan Final S6 — Koreksi Attendance Record**: Hanya **Super Admin aktif** (`isSuperAdmin()`) yang diizinkan melakukan koreksi khusus (`update` / `delete`) terhadap attendance record di Firestore. Member tidak diizinkan mengubah atau menghapus attendance record setelah tercatat (`firestore.rules`: `allow update, delete: if isSuperAdmin();`, terverifikasi di S9 Emulator).

---

## 5. Learning Center & Leaderboard

### Aturan Quiz / Test (Pre-Test & Post-Test)
- **Satu user hanya memiliki satu attempt** untuk setiap test.
- **Tidak ada batas waktu** pengerjaan test.
- Skor langsung dihitung dan dicatat setelah test selesai.
- **Attempt kedua harus ditolak** oleh sistem.
- Pembatasan single-attempt wajib diterapkan secara aman di backend (Firestore Transaction + Security Rules atau server-side).
- **Implementasi Keamanan S7**: `quizzes/{quizId}/answer_keys` dikunci `Super Admin` / Admin SDK only; `quiz_attempts` dan `leaderboards/{year}/entries` tidak dapat ditulis langsung oleh member via client SDK — seluruh submit, validasi single-attempt, grading, dan update leaderboard tahunan dijalankan atomik via trusted backend (`netlify/functions/submit-quiz.js`).
- **Keputusan Final S7 — Leaderboard Scoring**: Skor **Pre-test** (`pre_test`) dan **Post-test** (`post_test`) yang berhasil diverifikasi melalui trusted backend (`netlify/functions/submit-quiz.js`) **sama-sama dihitung** ke dalam Leaderboard tahunan (`leaderboards/{year}/entries/{userId}`), dengan tetap mempertahankan aturan 1 attempt per test dan pemisahan histori tahun kalender.
- **Kebijakan Akun (S8)**: Super Admin menggunakan **Deactivate / Activate** (bukan permanent delete) untuk menonaktifkan akun secara aman tanpa merusak riwayat absensi/leaderboard dan tanpa mengubah Firebase Auth UID.

### Aturan Leaderboard
- **Reset setiap tahun kalender** (contoh: periode `2026`, `2027`, dan seterusnya).
- Ranking ditentukan berdasarkan **total skor** pada periode tahun berjalan.
- **Progress bar** pada leaderboard dibagi berdasarkan kontribusi skor dari masing-masing **divisi**.
- **Warna segmen progress bar** mengikuti **warna divisi** masing-masing.

---

## 6. Media & Konten Eksternal

- **Optimasi Gambar**:
  - Gambar harus dioptimalkan sebelum disimpan.
  - Rasio aspek gambar harus dipertahankan (tidak gepeng/terdistorsi).
  - Ukuran file hasil optimasi diusahakan lebih kecil dari ukuran original.
  - Kualitas visual harus tetap baik.
- **Video**:
  - Video eksternal menggunakan **direct link YouTube** jika memungkinkan (tidak mengunggah file video besar ke storage).
- **Contact Action (External Dashboard)**:
  - Aksi kontak untuk Request Penayangan, Request Pembuatan, dan Pendaftaran Pelayanan diarahkan ke **WhatsApp** pihak terkait.

---

## 7. Status Keputusan Bisnis

1. **Daftar Resmi Divisi & Kode Warna Divisi** *(Menunggu data final produksi S10)*: Nama-nama divisi resmi gereja beserta warna masing-masing untuk Leaderboard dan Division Overview.
2. **Toleransi Keterlambatan Absensi** *(Fleksibel per sesi)*: Batas On Time ditentukan per sesi oleh Admin melalui field `onTimeDeadline`.
3. **Skoring Learning Center** *(FINAL — S7)*: **Pre-test dan Post-test keduanya dihitung** ke Leaderboard tahunan melalui trusted backend.
4. **Hak Akses Antar Jenjang** *(FINAL — S5)*: Multi-level membership berfungsi sebagai **filter default**, bukan hard restriction.
5. **Pengelolaan Akun** *(FINAL — S8)*: Menggunakan **Deactivate / Activate** (tanpa permanent delete) agar histori absensi & leaderboard tetap utuh.
6. **Koreksi Attendance Record** *(FINAL — S6)*: Hanya **Super Admin aktif** yang boleh melakukan koreksi khusus (`update`/`delete`); member tidak boleh mengubah/menghapus record.
