[![Build and Release Android APK](https://github.com/basaransemih/Victor-Kimya/actions/workflows/release-apk.yml/badge.svg)](https://github.com/basaransemih/Victor-Kimya/actions/workflows/release-apk.yml)

# Victor Kimya — Web & Android Kimya Soru Çözüm Platformu

Yalnızca kimya dersine odaklanan, **doğrudan Google ile giriş** destekli, yüksek veri güvenliğine sahip Web + Android (Capacitor APK) platformu.

---

## Temel Özellikler & Sekmeler

- **Sorularım:** Öğrencilerin kamera/galeriden soru yüklediği ve kendi sorularını takip ettiği alan.
- **Soru Havuzu:** Öğretmenlerin resmi çözüm için soruları kilitleyip kalemle çözdüğü; ayrıca isteyen öğrencilerin de kalemle **Topluluk Çözümü** paylaşabildiği ortak havuz (öğretmenler öğrenci çözümlerine *Öğretmen Onaylı* rozeti verebilir).
- **Ders Notları:** Öğretmenlerin kimya konu özetlerini ve not görsellerini öğrencilerle paylaştığı sekme.
- **Kimya Sohbet:** Moderasyonlu `#tyt-kimya`, `#organik-kimya`, `#ayt-kimya`, `#soru-tartisma` kanalları.
- **Admin Paneli:** Rol atama/kaldırma, ban yönetimi, şikayet moderasyonu ve öğretmen istatistikleri.

---

## 1. Hızlı Kurulum (Web Geliştirme)

1. `.env.example` dosyasını `.env` olarak kopyalayıp Firebase ve reCAPTCHA v3 (App Check) bilgilerinizi girin:
   ```bash
   cp .env.example .env
   ```
2. Bağımlılıkları yükleyin ve geliştirme sunucusunu başlatın:
   ```bash
   npm install
   npm run dev
   ```

---

## 2. Firebase Güvenlik Kuralları, Cloud Functions ve Storage CORS

1. Firestore kurallarını, indeksleri ve Storage kurallarını yayınlayın:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
2. Kalemle çözüm tuvalinde (HTML5 Canvas) soru görselinin CORS hatası vermeden dışa aktarılabilmesi için Storage bucket CORS ayarını uygulayın:
   ```bash
   gsutil cors set storage-cors.json gs://<SIZIN_STORAGE_BUCKET_ADINIZ>
   ```
3. Cloud Functions'ı derleyip yayınlayın (harici bir AI API anahtarı gerekmez):
   ```bash
   cd functions && npm install && npm run build && cd ..
   firebase deploy --only functions
   ```
4. İlk **Admin** kullanıcısını yetkilendirmek için Google ile giriş yaptıktan sonra UID'nizi alıp sunucu betiğini çalıştırın:
   ```bash
   cd functions
   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json node scripts/grantFirstAdmin.mjs <KULLANICI_UID>
   ```

---

## 3. Android Mobil Uygulama (APK Çıktısı)

1. Web derlemesini alıp Android projesini senkronize edin:
   ```bash
   npm run android:sync
   ```
2. Native Google Girişi ve Kamera izinleri için Firebase Console'dan indirdiğiniz `google-services.json` dosyasını `android/app/google-services.json` konumuna ekleyin (SHA-1 parmak izinizi Firebase Console'a eklemeyi unutmayın).
3. Android Studio ile açıp **Build > Build Bundle(s) / APK(s) > Build APK(s)** adımıyla veya Gradle üzerinden APK üretin:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   Üretilen APK dosyası `android/app/build/outputs/apk/debug/app-debug.apk` yolunda oluşacaktır.
