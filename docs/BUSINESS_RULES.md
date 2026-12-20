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

---

## 5. Learning Center & Leaderboard

### Aturan Quiz / Test (Pre-Test & Post-Test)
- **Satu user hanya memiliki satu attempt** untuk setiap test.
- **Tidak ada batas waktu** pengerjaan test.
- Skor langsung dihitung dan dicatat setelah test selesai.
- **Attempt kedua harus ditolak** oleh sistem.
- Pembatasan single-attempt wajib diterapkan secara aman di backend (Firestore Transaction + Security Rules atau server-side).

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

## 7. Aturan yang Masih Membutuhkan Konfirmasi (Pending Decisions)

1. **Daftar Resmi Divisi & Kode Warna Divisi**: Nama-nama divisi Multimedia (misal: Visual/ProPresenter, Camera/Broadcast, Lighting, Sound, Creative/Design, dll.) beserta warna masing-masing untuk Leaderboard dan Division Overview.
2. **Toleransi Keterlambatan Absensi**: Apakah batas On Time ditentukan fleksibel per sesi oleh Admin atau ada aturan default (misal: tepat pada jam mulai / +10 menit).
3. **Skoring Learning Center**: Apakah Pre-test dan Post-test keduanya dihitung ke Leaderboard, atau hanya Post-test, serta bobot skor berdasarkan tingkat kesulitan.
4. **Hak Akses Antar Jenjang**: Apakah anggota `Kids` hanya melihat Service Guide `Kids` atau tetap dapat melihat semua Service Guide (dengan filter default sesuai jenjangnya).
5. **Pengelolaan Penghapusan Akun**: Apakah hapus akun oleh Super Admin bersifat soft-delete (arsip agar riwayat absensi & leaderboard tetap utuh) atau hard-delete.
