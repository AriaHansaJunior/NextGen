# NextGen — Database Design (Cloud Firestore)

Dokumen ini berisi rancangan awal database NoSQL menggunakan **Firebase Cloud Firestore** (Collection, Document, Subcollection, Field). Rancangan ini **tidak** memaksakan pola relasional SQL ke Firestore, melainkan mengoptimalkan pola baca/tulis, keamanan Security Rules, dan transaksi atomik Firestore.

> **Status**: Rancangan Awal (Session 0). Belum diimplementasikan. Perubahan detail field dapat dilakukan pada session implementasi modul masing-masing dengan memperbarui dokumen ini.

---

## 1. Prinsip Desain Firestore untuk NextGen

1. **NoSQL Document-Oriented**: Gunakan array dan map untuk atribut terbatas (misal `levelIds` pada user, `divisionScores` pada leaderboard) agar pembacaan efisien tanpa banyak join.
2. **Many-to-Many Multi-Level Membership**: User dapat memiliki banyak jenjang (`kids`, `teens`, `youth`) melalui array `levelIds` (terindeks otomatis untuk `array-contains` / `array-contains-any`) dan referensi master collection `levels`.
3. **Deterministic Document IDs untuk Integritas Unik**:
   - Absensi per sesi per anggota: `attendance_records/{sessionId}_{userId}` (atau subcollection `attendance_sessions/{sessionId}/records/{userId}`). Ini menjamin **1 user = maksimal 1 record per sesi** secara native di Firestore Security Rules & Transactions.
   - Quiz Attempt: `quiz_attempts/{quizId}_{userId}`. Menjamin **1 user = maksimal 1 attempt per test** tanpa race condition.
4. **Denormalisasi Terkontrol**: Simpan snapshot ringan seperti `displayName` atau `divisionName` pada dokumen laporan bila perlu untuk mengurangi query berulang, sambil tetap menyimpan ID referensi (`userId`, `divisionId`).
5. **Pemisahan Data Publik vs Internal**: Pisahkan collection publik (`public_*` atau flag `visibility`) agar Security Rules jelas dan tidak membocorkan data internal.

---

## 2. Daftar Collection Awal

### A. User, Role, Level & Organisasi

#### 1. `users/{uid}`
Menyimpan profil dan otorisasi pengguna (Document ID = Firebase Auth `uid`).
- `uid`: `string`
- `email`: `string`
- `displayName`: `string`
- `photoUrl`: `string | null`
- `phone`: `string | null`
- `role`: `'unassigned' | 'member' | 'super_admin'` (default saat self sign-up: `'unassigned'`)
- `status`: `'active' | 'inactive'` (akun Auth aktif saat sign-up, akses internal dikontrol oleh `role` & `status`)
- `levelIds`: `string[]` (contoh: `['kids', 'teens']` — mendukung multi-level many-to-many)
- `divisionIds`: `string[]` (divisi tempat anggota bernaung)
- `orgTitle`: `string | null` (jabatan di struktur organisasi jika ada)
- `createdAt`: `timestamp`
- `updatedAt`: `timestamp`

#### 2. `levels/{levelId}`
Master data jenjang pelayanan (`kids`, `teens`, `youth`, dan opsional `production` jika dianggap kategori layanan).
- `id`: `string` (`'kids'`, `'teens'`, `'youth'`)
- `name`: `string`
- `order`: `number`
- `isActive`: `boolean`

#### 3. `divisions/{divisionId}`
Master data divisi departemen Multimedia (digunakan di External About Us, Internal, Learning Center, dan Leaderboard).
- `id`: `string`
- `name`: `string`
- `slug`: `string`
- `overview`: `string`
- `jobDescription`: `string[]`
- `picName`: `string`
- `picUserId`: `string | null`
- `colorHex`: `string` (warna divisi untuk progress bar Leaderboard)
- `order`: `number`
- `isActive`: `boolean`

#### 4. `org_structure/{nodeId}`
Struktur organisasi departemen (Internal — About Department).
- `title`: `string` (nama jabatan)
- `roleDescription`: `string`
- `memberName`: `string`
- `userId`: `string | null`
- `parentId`: `string | null`
- `order`: `number`
- `isActive`: `boolean`

---

### B. External Dashboard (Public Content)

#### 5. `sermons/{sermonId}`
Menyimpan data Upcoming Sermon (1 minggu ke depan) dan Last Sermon (1 minggu terakhir).
- `title`: `string`
- `speaker`: `string | null`
- `serviceDate`: `timestamp`
- `category`: `'upcoming' | 'last'` (atau dihitung dinamis berdasarkan `serviceDate` relatif terhadap hari ini)
- `thumbnailUrl`: `string | null`
- `youtubeUrl`: `string | null` (direct link YouTube)
- `summary`: `string`
- `isPublished`: `boolean`
- `createdAt`: `timestamp`
- `updatedAt`: `timestamp`

#### 6. `external_requests_info/{docId}`
Informasi & tautan kontak untuk Request Penayangan, Request Pembuatan, Pendaftaran Pelayanan, dan konten statis External Dashboard.
- `type`: `'broadcast_request' | 'creative_request' | 'recruitment' | 'about_overview'`
- `title`: `string`
- `description`: `string`
- `requirements`: `string[]`
- `whatsappNumber`: `string`
- `whatsappTemplateMessage`: `string`
- `updatedAt`: `timestamp`

#### 7. `sops/{sopId}`
Menyimpan SOP untuk External maupun Internal.
- `audience`: `'external' | 'internal'`
- `category`: `'external_guideline' | 'do_dont' | 'basic_rules' | 'technical_guide'`
- `title`: `string`
- `summary`: `string`
- `content`: `string` (HTML aman / Markdown terstruktur)
- `displayMode`: `'page' | 'modal'`
- `order`: `number`
- `isPublished`: `boolean`
- `updatedAt`: `timestamp`

---

### C. Internal Dashboard Content

#### 8. `internal_home_content/{docId}`
Konten halaman Home internal (Visi, Misi, Value, dan highlight dokumentasi kegiatan terbaru).
- `type`: `'vision_mission_values' | 'activity_documentation'`
- `title`: `string`
- `body`: `string`
- `items`: `array` (poin misi/value atau galeri foto teroptimasi)
- `eventDate`: `timestamp | null`
- `isPublished`: `boolean`
- `updatedAt`: `timestamp`

#### 9. `service_guides/{guideId}` *(Legacy — retained for compatibility)*
Panduan pelayanan berbasis jenjang (`kids`, `teens`, `youth`, `production`).

#### 9b. `position_guidelines/{guideId}` *(Active — Position-based Guidelines)*
Panduan pelayanan berbasis **Position** (`Position → Guidelines`). Satu sumber panduan dipakai bersama oleh seluruh anggota yang ditugaskan pada posisi yang sama melalui relasi `User → Schedule/Project → Position`.
- `positionId` / `Position`: `string` (referensi ke `positions/{positionId}`)
- `guidelines` / `Guidelines`: `string[]` atau daftar instruksi per baris (bukan checklist)
- `notes` / `Notes`: `string`
- `isPublished`: `boolean`
- `updatedAt`: `timestamp`

#### 9c. Master Data Operasional Tambahan
- `positions/{positionId}`: Daftar posisi pelayanan (`Name`, `Org Division`: `'Production' | 'Live Production' | 'Administration'`, `Division`, `Job Description`, `Status`). Public read untuk halaman detail posisi About Us, Super Admin write.
- `crew_members/{crewId}`: Daftar pelayan (`Name`, `userId` referensi stabil ke `users/{uid}`, `Default Position`, `Division`, `Status`). Active member read, Super Admin write.
- `services/{serviceId}`: Daftar lokasi/ibadah (`Name`, `Day`, `Song Category`, `Status`). Public read, Super Admin write.
- `song_library/{songId}`: Master katalog lagu (`Title`, `Category`, `Status`). Active member read, Super Admin write.

#### 10. `song_lists/{songListId}`
Daftar lagu ibadah per kategori (`cornerstone`, `teens`, `kids`).
- `category`: `'cornerstone' | 'teens' | 'kids'`
- `serviceDate`: `timestamp`
- `title`: `string`
- `songs`: `array<{ title: string, key?: string, youtubeUrl?: string, notes?: string }>`
- `updatedAt`: `timestamp`

#### 11. `schedules_events/{eventId}`
Jadwal pelayanan dan event departemen.
- `title`: `string`
- `description`: `string`
- `startDate`: `timestamp`
- `endDate`: `timestamp | null`
- `location`: `string | null`
- `levelIds`: `string[]`
- `assignedUserIds`: `string[]`
- `status`: `'upcoming' | 'ongoing' | 'completed' | 'cancelled'`
- `updatedAt`: `timestamp`

#### 12. `projects/{projectId}`
Daftar project departemen Multimedia.
- `title`: `string`
- `description`: `string`
- `divisionIds`: `string[]`
- `picUserId`: `string | null`
- `dueDate`: `timestamp | null`
- `status`: `'planned' | 'in_progress' | 'review' | 'completed'`
- `updatedAt`: `timestamp`

---

### D. Attendance (Absensi QR Code)

#### 13. `attendance_sessions/{sessionId}`
Sesi absensi yang dibuat oleh Admin.
- `title`: `string`
- `eventDate`: `timestamp`
- `levelIds`: `string[]`
- `onTimeDeadline`: `timestamp` (batas akhir status `on_time`; setelah ini dianggap `late`)
- `expiresAt`: `timestamp` (masa berlaku QR Code)
- `isActive`: `boolean`
- `createdBy`: `string` (`uid` Super Admin)
- `createdAt`: `timestamp`

#### 13b. `attendance_sessions/{sessionId}/secrets/qr` (Subcollection Terproteksi)
Menyimpan `qrToken` acak unik agar member biasa **tidak dapat membaca token langsung** via client SDK (ditegakkan di `firestore.rules`: hanya `isSuperAdmin()`). Validasi check-in di `records/{userId}` tetap dapat membandingkan token secara aman lewat `get(...)` di Security Rules.
- `qrToken`: `string` (48-char hex dari `crypto.getRandomValues`)
- `createdAt`: `timestamp`

#### 14. `attendance_sessions/{sessionId}/records/{userId}` (Subcollection)
Catatan kehadiran per anggota pada suatu sesi. Document ID = `{userId}` menjamin 1 anggota hanya bisa memiliki 1 catatan per sesi.
- `sessionId`: `string`
- `userId`: `string`
- `userDisplayName`: `string`
- `qrTokenSubmitted`: `string` (divalidasi cocok dengan `attendance_sessions/{sessionId}.qrToken`)
- `scannedAt`: `timestamp` (menggunakan `serverTimestamp()`)
- `status`: `'on_time' | 'late'`
- `year`: `number` (misal `2026` — memudahkan rekap tahunan)
- `month`: `number` (`1..12` — memudahkan rekap bulanan)

> **Catatan Query**: Dengan subcollection `records`, kita dapat menggunakan **Collection Group Query** (`collectionGroup('records')`) untuk mengambil riwayat kehadiran per anggota (`where('userId', '==', uid)`), rekap bulanan, dan rekap tahunan secara efisien.

---

### E. Learning Center & Leaderboard

#### 15. `learning_materials/{materialId}`
Materi pembelajaran teknis per divisi.
- `divisionId`: `string`
- `title`: `string`
- `difficulty`: `'beginner' | 'intermediate' | 'advanced'`
- `summary`: `string`
- `content`: `string`
- `youtubeUrl`: `string | null`
- `order`: `number`
- `isPublished`: `boolean`
- `updatedAt`: `timestamp`

#### 16. `quizzes/{quizId}`
Metadata quiz (Pre-test & Post-test) untuk suatu materi/divisi.
- `materialId`: `string`
- `divisionId`: `string`
- `type`: `'pre_test' | 'post_test'`
- `title`: `string`
- `difficulty`: `'beginner' | 'intermediate' | 'advanced'`
- `totalQuestions`: `number`
- `maxScore`: `number`
- `isPublished`: `boolean`
- `updatedAt`: `timestamp`

#### 17. `quizzes/{quizId}/questions/{questionId}` (Subcollection)
Soal quiz yang dapat dibaca anggota aktif (TANPA kunci jawaban).
- `order`: `number`
- `prompt`: `string`
- `options`: `string[]`
- `points`: `number`

#### 17b. `quizzes/{quizId}/answer_keys/{questionId}` (Subcollection Terproteksi)
Kunci jawaban quiz yang **tidak dapat dibaca oleh client/member** (ditegakkan di `firestore.rules`: hanya `isSuperAdmin()` atau Admin SDK).
- `correctOptionIndex`: `number`
- `points`: `number`

#### 18. `quiz_attempts/{quizId}_{userId}`
Catatan attempt pengerjaan quiz oleh user. Deterministic ID `{quizId}_{userId}` menegakkan aturan **maksimal 1 attempt per test per user**.
- `quizId`: `string`
- `materialId`: `string`
- `divisionId`: `string`
- `type`: `'pre_test' | 'post_test'`
- `userId`: `string`
- `answers`: `map<questionId, number>`
- `score`: `number`
- `maxScore`: `number`
- `year`: `number` (tahun kalender untuk leaderboard, misal `2026`)
- `submittedAt`: `timestamp` (`serverTimestamp()`)

#### 19. `leaderboards/{year}/entries/{userId}`
Agregasi skor tahunan per anggota untuk tampilan Leaderboard yang cepat.
- `year`: `number` (contoh: `2026`, `2027`)
- `userId`: `string`
- `displayName`: `string`
- `totalScore`: `number`
- `divisionScores`: `map<divisionId, number>` (kontribusi skor tiap divisi untuk segmented progress bar)
- `updatedAt`: `timestamp`

---

## 3. Relasi Antar Collection (Ringkasan)

```text
users.levelIds[]           ---> levels/{levelId}             (Many-to-Many)
users.divisionIds[]        ---> divisions/{divisionId}       (Many-to-Many)
attendance_sessions        ---> records/{userId}             (1-to-Many, unique per userId)
learning_materials         ---> divisions/{divisionId}       (Many-to-1)
quizzes                    ---> learning_materials           (Many-to-1)
quizzes                    ---> questions/{questionId}       (1-to-Many)
quiz_attempts              ---> quizzes + users              (Unique 1-to-1 per quizId + userId)
leaderboards/{year}/entries---> users + divisions            (Aggregated per calendar year)
```

---

## 4. Kebutuhan Firestore Security Rules (Rancangan Awal)

1. **Helper Functions di Rules**:
   - `isAuthenticated()`: `request.auth != null`
   - `isActiveMember()`: user ada di `users/{uid}`, `status == 'active'`, dan `role in ['member', 'super_admin']`
   - `isSuperAdmin()`: user ada di `users/{uid}`, `status == 'active'`, dan `role == 'super_admin'`
2. **Public Collections** (`sermons` published, `divisions`, `external_requests_info`, `sops` where `audience == 'external'`):
   - `allow read: if true` (untuk data published)
   - `allow write: if isSuperAdmin()`
3. **Internal Collections** (`internal_home_content`, `service_guides`, `song_lists`, `schedules_events`, `projects`, `org_structure`, `sops` internal, `learning_materials`, `quizzes`):
   - `allow read: if isActiveMember()`
   - `allow write: if isSuperAdmin()`
4. **Users Collection (`users/{uid}`)**:
   - User baru boleh `create` dokumen profilnya sendiri **hanya** dengan `role == 'unassigned'` dan tidak boleh mengubah `role` atau `levelIds` sendiri.
   - Member boleh `read` profil sendiri (dan data publik terbatas untuk struktur organisasi/leaderboard sesuai kebutuhan).
   - `isSuperAdmin()` boleh `read, write, delete`.
5. **Attendance Records (`attendance_sessions/{sessionId}/records/{userId}`)**:
   - `allow create`: hanya jika `isActiveMember()`, `request.auth.uid == userId`, dokumen belum ada (`!exists(...)`), sesi aktif (`isActive == true`), `request.time <= session.expiresAt`, `qrTokenSubmitted == session.qrToken`, dan `scannedAt == request.time`.
   - `allow update, delete`: `if isSuperAdmin()` (member tidak bisa mengubah atau menghapus absensinya).
6. **Quiz Attempts (`quiz_attempts/{attemptId}`)**:
   - `allow create`: hanya jika `isActiveMember()`, `attemptId == quizId + '_' + request.auth.uid`, dokumen belum ada (`!exists(...)`).
   - `allow update, delete`: `if false` (atau hanya `isSuperAdmin()` untuk reset resmi).

---

## 5. Kebutuhan Firestore Composite Indexes (Rancangan Awal)

Index komposit berikut akan didefinisikan di `firestore.indexes.json` pada session implementasi:

1. `sermons`: `(isPublished ASC, serviceDate ASC)` dan `(isPublished ASC, serviceDate DESC)` — untuk query Upcoming & Last Sermon 7 hari.
2. `sops`: `(audience ASC, isPublished ASC, order ASC)` — untuk memisahkan SOP External dan Internal.
3. `song_lists`: `(category ASC, serviceDate DESC)` — untuk Song List per kategori (`cornerstone`, `teens`, `kids`).
4. `schedules_events`: `(status ASC, startDate ASC)` — untuk jadwal aktif/mendatang.
5. `records` (Collection Group):
   - `(userId ASC, scannedAt DESC)` — untuk riwayat kehadiran per anggota.
   - `(year ASC, month ASC, status ASC)` — untuk rekap bulanan & persentase On Time / Late.
   - `(year ASC, status ASC)` — untuk rekap tahunan.
6. `learning_materials`: `(divisionId ASC, isPublished ASC, order ASC)`.
7. `quiz_attempts`: `(userId ASC, year ASC)` dan `(quizId ASC, userId ASC)`.
8. `leaderboards/{year}/entries`: `(totalScore DESC)` — single-field index otomatis, cukup untuk ranking.

---

## 6. Keputusan Database yang Masih Pending

1. **Keamanan Kunci Jawaban Quiz**: Jika kunci jawaban (`correctOptionIndex`) disimpan di subcollection `questions` yang bisa dibaca browser, user teknis bisa melihat kunci jawaban di network tab. Opsi aman: simpan kunci jawaban di subcollection terproteksi `quiz_answer_keys` dan hitung skor via **Netlify Function** (server-side grading + atomic write ke `quiz_attempts` & `leaderboards`). Perlu diputuskan pada session Learning Center.
2. **Penentuan Status `on_time` vs `late` pada Absensi**: Dapat diverifikasi ketat di Firestore Security Rules dengan membandingkan `request.time <= session.onTimeDeadline`, atau diproses lewat Netlify Function. Perlu diputuskan pada session Absensi.
3. **Skema Soft-Delete vs Hard-Delete**: Khususnya untuk `users` agar histori `attendance_records` dan `leaderboards` tidak kehilangan referensi nama anggota.
