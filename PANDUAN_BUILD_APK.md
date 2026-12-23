# Panduan Build APK Android — AureusIDX (Capacitor 6)

- **Package ID:** `com.aureusidx.app`
- **Nama Aplikasi:** `AureusIDX`
- **Web Dir:** `www/` (HTML, CSS, dan JavaScript murni — tanpa konversi ke Kotlin/Compose)

## Berkas yang Sudah Disiapkan
1. `www/index.html` — Aplikasi AureusIDX asli yang sudah diperbaiki kompatibilitas Android WebView & Capacitor 6 (tanpa mengubah desain, layout, warna, fitur, atau menghapus fungsi JavaScript asli).
2. `www/vendor/` — Asset offline lokal (`tailwind-3.4.17.js`, `chart.umd.min.js` v4.4.1, `lucide.min.js` v0.460.0) agar tampilan, grafik, dan ikon tetap berjalan penuh tanpa koneksi CDN.
3. `www/capacitor-bridge.js` — Bridge Capacitor 6 aman (tidak mengganggu mode browser):
   - Biometrik native Android (`@capgo/capacitor-native-biometric` v6) dengan fallback otomatis ke WebAuthn + PIN asli.
   - Sinkronisasi warna/ikon Status Bar Android mengikuti tema Dark/Light/System (`@capacitor/status-bar` v6).
   - Penanganan tombol *Back* hardware Android (`@capacitor/app` v6): tutup modal → tutup drawer → tutup dropdown tema → kembali ke biometrik → kembali ke Ringkasan → minimize.
   - Jeda otomatis simulasi `setInterval` saat aplikasi berada di background (`visibilitychange` & `appStateChange`).
4. `capacitor.config.json` — Konfigurasi `com.aureusidx.app`, `AureusIDX`, `androidScheme: "https"`, `backgroundColor: "#070b14"`.
5. `package.capacitor.json` — `package.json` Capacitor 6 lengkap (salin menjadi `package.json` saat build APK di komputer lokal agar tidak bentrok dengan lingkungan pratinjau Vite).

## Opsi 1 (Tercepat — Tanpa Install Android Studio): Build APK via GitHub Actions
Workflow otomatis sudah disiapkan di `.github/workflows/build-android-apk.yml`:
1. Hubungkan & push proyek ini ke repository GitHub Anda (gunakan tombol GitHub di chat).
2. Buka tab **Actions** di repository GitHub Anda → pilih **Build AureusIDX Android APK** (berjalan otomatis saat push ke `main`/`master`, atau klik **Run workflow**).
3. Setelah selesai (tanda centang hijau), buka run tersebut lalu unduh artifact **`AureusIDX-debug-apk`** yang berisi file **`AureusIDX-debug.apk`** siap dipasang di HP Android.

## Opsi 2: Langkah Build APK di Komputer Lokal (Android Studio)
1. Salin `www/`, `capacitor.config.json`, dan `package.capacitor.json` ke folder proyek lokal Anda, lalu ubah nama `package.capacitor.json` menjadi `package.json`.
2. Instal dependensi dan inisialisasi Android:
   ```bash
   npm install
   npx cap add android
   npx cap sync android
   ```
3. Tambahkan izin biometrik pada `android/app/src/main/AndroidManifest.xml` (di dalam tag `<manifest>`):
   ```xml
   <uses-permission android:name="android.permission.USE_BIOMETRIC" />
   ```
   *(Sebagian versi plugin sudah menggabungkannya otomatis, namun memastikannya di manifest mencegah error di perangkat Android lama/baru.)*
4. Buka di Android Studio dan build APK:
   ```bash
   npx cap open android
   ```
   Lalu pilih **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
