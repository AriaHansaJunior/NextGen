# NextGen — Firestore Schema Reference (Quick View)

Referensi ringkas collection Firestore untuk developer. Untuk penjelasan lengkap mengenai relasi, Security Rules, Composite Indexes, dan keputusan pending, lihat [`docs/DATABASE_DESIGN.md`](../docs/DATABASE_DESIGN.md).

---

## Ringkasan Collections

| Collection / Path | Akses Baca | Akses Tulis | Keterangan |
| --- | --- | --- | --- |
| `users/{uid}` | Self / Super Admin | Self (create `unassigned` only) / Super Admin | Profil, `role`, `status`, `levelIds[]` (multi-level), `divisionIds[]` |
| `levels/{levelId}` | Public / Member | Super Admin | Master jenjang: `kids`, `teens`, `youth` |
| `divisions/{divisionId}` | Public | Super Admin | Master divisi, job desc, PIC, `colorHex` |
| `org_structure/{nodeId}` | Active Member | Super Admin | Struktur organisasi internal |
| `sermons/{sermonId}` | Public (published) | Super Admin | Upcoming & Last Sermon + YouTube direct link |
| `external_requests_info/{docId}` | Public | Super Admin | Info request penayangan, pembuatan, pendaftaran + WhatsApp |
| `sops/{sopId}` | Public (`external`) / Member (`internal`) | Super Admin | SOP eksternal & internal (`page` / `modal`) |
| `internal_home_content/{docId}` | Active Member | Super Admin | Visi, misi, value, dokumentasi kegiatan terbaru |
| `service_guides/{guideId}` | Active Member | Super Admin | Panduan pelayanan: `kids`, `teens`, `youth`, `production` |
| `song_lists/{songListId}` | Active Member | Super Admin | Kategori: `cornerstone`, `teens`, `kids` |
| `schedules_events/{eventId}` | Active Member | Super Admin | Jadwal pelayanan & event |
| `projects/{projectId}` | Active Member | Super Admin | Project departemen |
| `attendance_sessions/{sessionId}` | Active Member | Super Admin | Sesi absensi, `qrToken`, `onTimeDeadline`, `expiresAt` |
| `attendance_sessions/{sessionId}/records/{userId}` | Self / Super Admin | Member (create once, validated) / Super Admin | 1 record per user per sesi (`on_time` / `late`) |
| `learning_materials/{materialId}` | Active Member | Super Admin | Materi pembelajaran per divisi & tingkat kesulitan |
| `quizzes/{quizId}` | Active Member | Super Admin | Pre-test & Post-test |
| `quizzes/{quizId}/questions/{questionId}` | Active Member* | Super Admin | Soal quiz (*proteksi kunci jawaban diputuskan di session Learning Center) |
| `quiz_attempts/{quizId}_{userId}` | Self / Super Admin | Member (create once via Transaction/Server) | Strict single-attempt per test per user |
| `leaderboards/{year}/entries/{userId}` | Active Member | Server / Transaction / Super Admin | Ranking tahunan (`2026`, `2027`, ...) + `divisionScores` map |
