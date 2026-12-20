# NextGen — Deployment & Operations Guide

Panduan resmi persiapan, konfigurasi, dan deployment **NextGen** ke **Firebase (Spark Plan)** dan **Netlify (Free Plan)**.

> **Status**: Seluruh persiapan produksi sudah selesai di S10. **Deployment aktual belum dijalankan** dan hanya dilakukan setelah persetujuan eksplisit.

---

## 1. Persiapan Firebase Project (Production)

1. Buat project Firebase baru (Spark Plan / gratis) melalui Firebase Console.
2. **Authentication**:
   - Aktifkan provider **Email/Password**.
   - Aktifkan provider **Google** (tentukan support email).
   - Pada tab **Settings → Authorized domains**, tambahkan domain production Netlify Anda (misal `nextgen-church.netlify.app` dan custom domain jika ada).
3. **Cloud Firestore**:
   - Buat database Firestore dalam **Production mode** (pilih region terdekat, misal `asia-southeast2` Jakarta / `asia-southeast1` Singapore).
4. **Deploy Security Rules & Composite Indexes** *(hanya setelah disetujui)*:
   ```bash
   npx firebase deploy --only firestore:rules,firestore:indexes --project <PROJECT_ID>
   ```
5. **Bootstrap Super Admin Pertama**:
   - Daftar akun pertama melalui halaman Sign Up (akan otomatis masuk `role: 'unassigned'`).
   - Melalui Firebase Console → Firestore → `users/{uid}`, ubah manual field `role` menjadi `'super_admin'` dan `status` menjadi `'active'`.
   - Selanjutnya seluruh penetapan role, level (`levelIds[]`), dan divisi (`divisionIds[]`) dilakukan melalui **Super Admin Dashboard**.
6. **Service Account (untuk Netlify Function `submit-quiz.js`)**:
   - Buat Service Account key di **Project Settings → Service accounts → Generate new private key**.
   - **JANGAN** simpan file JSON ini ke repository Git. Salin nilai `project_id`, `client_email`, dan `private_key` hanya ke Environment Variables Netlify.

---

## 2. Environment Variables

### A. Frontend Variables (Prefix `VITE_*` — terekspos ke browser)
Diisi di `.env` (lokal) dan **Netlify → Site configuration → Environment variables**:

| Variable | Keterangan |
| --- | --- |
| `VITE_APP_NAME` | `NextGen` |
| `VITE_APP_ENV` | `production` (di Netlify) / `development` (di lokal) |
| `VITE_FIREBASE_API_KEY` | Web API Key dari Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<project-id>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | ID project Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | `<project-id>.firebasestorage.app` / `.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender ID dari Firebase Console |
| `VITE_FIREBASE_APP_ID` | Web App ID dari Firebase Console |
| `VITE_USE_FIREBASE_EMULATOR` | **`false`** (atau kosongkan di production!) |
| `VITE_WHATSAPP_BROADCAST_REQUEST` | Nomor WA Penayangan (format `628xxxxxxxxxx`) |
| `VITE_WHATSAPP_CREATIVE_REQUEST` | Nomor WA Pembuatan (format `628xxxxxxxxxx`) |
| `VITE_WHATSAPP_RECRUITMENT` | Nomor WA Pendaftaran Pelayanan (format `628xxxxxxxxxx`) |

### B. Server-Only Variables (TANPA prefix `VITE_` — HANYA Netlify Functions)
| Variable | Keterangan |
| --- | --- |
| `FIREBASE_PROJECT_ID` | Sama dengan `project_id` pada Service Account JSON |
| `FIREBASE_CLIENT_EMAIL` | `client_email` dari Service Account JSON |
| `FIREBASE_PRIVATE_KEY` | `private_key` dari Service Account JSON (pertahankan `\n` newline) |

---

## 3. Konfigurasi Netlify

File [netlify.toml](../netlify.toml) sudah dikonfigurasi dengan:
- **Build command**: `npm run build`
- **Publish directory**: `dist`
- **Functions directory**: `netlify/functions` (`node_bundler = "esbuild"`)
- **SPA Redirect**: `/* → /index.html` (`200`)
- **Security Headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, dan `Permissions-Policy: camera=(self)` (mendukung QR Scanner di HTTPS).

---

## 4. Menjalankan Secara Lokal & Emulator Suite

### Frontend Lokal
```bash
npm install
npm run dev
```

### Unit Tests (20 tests)
```bash
node --test tests/attendance.test.js tests/learning.test.js tests/admin.test.js tests/auth-routing.test.js
```

### Firebase Local Emulator Integration & Security Rules Tests
*(Pada mesin ini gunakan OpenJDK 21 dari Android Studio JBR bila `java` di PATH tidak aktif)*
```powershell
$env:PATH = "C:\Program Files\Android\Android Studio\jbr\bin;" + $env:PATH
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
npx firebase emulators:exec --project demo-nextgen --only auth,firestore "node --test tests/firebase.integration.test.js"
```

---

## 5. Checklist Deployment (Hanya Setelah Disetujui)

- [ ] Firebase project production dibuat (Spark Plan).
- [ ] Provider Email/Password & Google Sign-In aktif.
- [ ] Domain Netlify ditambahkan ke Firebase Authorized Domains.
- [ ] `firestore.rules` dan `firestore.indexes.json` di-deploy.
- [ ] Seluruh env variables frontend (`VITE_*`) & server (`FIREBASE_*`) terisi di Netlify.
- [ ] `VITE_USE_FIREBASE_EMULATOR=false` di Netlify.
- [ ] Hubungkan repo GitHub ke Netlify dan jalankan build pertama.
- [ ] Uji pasca-deployment:
  - Public Home & About Us terbuka, link YouTube & WhatsApp benar.
  - Sign Up akun baru → masuk `#/pending` (tidak dapat akses internal).
  - Login Super Admin pertama → tetapkan role/level/divisi anggota uji.
  - Uji isolasi URL: Member → `#/admin/overview` tertolak; Super Admin → `#/member/home` tertolak.
  - Uji Google Sign-In pada domain HTTPS production.
  - Uji QR Attendance dengan kamera smartphone pada HTTPS production (valid, duplikat, late).
  - Uji submit Quiz via `/.netlify/functions/submit-quiz` (skor benar, attempt ke-2 ditolak `409`, Pre-test & Post-test masuk Leaderboard).
