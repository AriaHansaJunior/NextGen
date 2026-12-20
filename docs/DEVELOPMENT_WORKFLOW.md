# NextGen — Development Workflow & Deployment Policy

Dokumen ini mengatur cara kerja pengembangan berbasis session serta kebijakan deployment untuk proyek NextGen.

---

## 1. Sistem Pengembangan Berbasis Session

Development dilakukan secara bertahap per **Session**. Setiap session memiliki:
- **Tujuan** yang jelas.
- **Scope** terbatas (tidak mencampur fitur session lain).
- **Daftar file** yang relevan untuk dibuat/diubah.
- **Acceptance Criteria** yang dapat diverifikasi.
- **Pengujian (Testing)** wajib sebelum session dinyatakan selesai.

### Aturan Kerja Wajib
1. **Jangan melompat ke session berikutnya** sebelum seluruh Acceptance Criteria pada session aktif terpenuhi dan diverifikasi.
2. **Ikuti urutan fase awal yang telah disepakati**:
   - **S1**: Figma AI Design System & UI/UX Planning (penyusunan design specification dan prompt Figma AI, tanpa implementasi routing/base layout).
   - **S2**: Implementasi hasil desain Figma ke proyek lokal (Design System, Routing & Base Layouts).
   - **S3**: Firebase Foundation dan integrasi database (Local Emulator Suite, Auth, Firestore, Security Rules).
3. **Jangan mengubah technology stack** yang sudah dikunci di `docs/TECH_STACK.md`.
4. **Jangan membuat fitur di luar scope** atau mengarang kebutuhan yang belum disepakati.
5. **Dokumentasikan ketidakjelasan** sebagai *Pending Decisions* — jangan mengambil asumsi sepihak.
6. **Jaga kompatibilitas**: pekerjaan session baru tidak boleh merusak fitur dari session sebelumnya.
7. **Transparansi**: jangan pernah mengklaim suatu fitur selesai apabila belum diuji secara nyata.
8. **Perbarui `docs/SESSION_TRACKER.md`** setiap kali suatu session selesai.

---

## 2. Format Laporan Akhir Setiap Session

Setiap session ditutup dengan laporan terstruktur:
1. Completed Tasks
2. Project Structure (jika ada perubahan)
3. Files Created / Modified
4. Technical Decisions
5. Testing Results
6. Pending Items
7. Acceptance Criteria (`PASS` / `NOT PASS`)
8. Next Session

---

## 3. Kebijakan Deployment — SANGAT PENTING

**SELURUH DEVELOPMENT DILAKUKAN SECARA LOKAL TERLEBIH DAHULU.**

### Larangan Selama Development
- **JANGAN** menjalankan `netlify deploy` atau `netlify deploy --prod`.
- **JANGAN** menjalankan `firebase deploy`.
- **JANGAN** membuat Firebase production project atau mengaktifkan layanan berbayar tanpa persetujuan.
- **JANGAN** melakukan upload berkala ke hosting selama tahap development.

### Lingkungan Pengujian Lokal
- Frontend dijalankan melalui `npm run dev` (Vite Dev Server di `localhost`).
- Layanan Firebase (Auth, Firestore, Security Rules) diuji menggunakan **Firebase Local Emulator Suite** pada session integrasi Firebase dan seterusnya.
- Operasi Netlify Functions (jika digunakan) diuji secara lokal.

### Syarat Sebelum Deployment Production (Tahap Paling Akhir)
Deployment ke Netlify Free Plan & Firebase Spark Plan hanya dilakukan setelah mendapat persetujuan dan seluruh poin berikut terpenuhi:
1. Seluruh fitur selesai dikembangkan.
2. Aplikasi berjalan baik di `localhost`.
3. Seluruh modul telah terintegrasi.
4. CRUD telah diuji.
5. Authentication & role-based access control telah diuji.
6. Firebase Security Rules telah diperiksa dan diuji.
7. Sistem Absensi QR Code telah diuji.
8. Learning Center (single-attempt) dan Leaderboard tahunan telah diuji.
9. Tidak ada error kritis.
10. Aplikasi dinyatakan stabil.

---

## 4. Konvensi Git & Keamanan Repository

- Jangan pernah commit file `.env`, API key asli, service account JSON, atau kredensial apa pun.
- Gunakan `.env.example` sebagai dokumentasi variabel environment tanpa nilai rahasia.
- Buat commit yang rapi dan deskriptif per session atau per milestone.
