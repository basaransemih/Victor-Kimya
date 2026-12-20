# Victor Kimya — Mimari Tasarım, Klasör Yapısı ve Veri Şeması

## 1.2 içerik modeli

- PDF varsa `lectureNotes/{id}.pdf` dosya adını, bayt sayısını, sayfa ve parça sayısını tutar. İkili veri `pdfParts/0` ile başlayarak parça başına en fazla 768 KiB olacak şekilde ayrı belgelerde saklanır. Gönderim ve silme toplu yazma işlemleridir. Bir PDF açıldığında en çok yedi parça okunur. PDF.js ve worker yalnızca PDF kullanıldığında yüklenir.
- Yönetici tabloları notun `table` alanında sekmeyle ayrılmış düz metindir. İlk satır başlıktır. Arayüz en fazla 12 sütun ve 150 veri satırı destekler. Öğrenci aramasında formüller çalıştırılmaz.
- Kanalın `isLocked` değeri yazmayı durdurur. `archived` kanalı öğrenci menüsünden gizler. Arşiv bir gizlilik sınırı değildir. Mesajın `replyTo` alanı aynı kanaldaki mesaja işaret eder.
- Sunucu kuralları öğretmen veya yönetici hesaplarından PDF, yalnız yöneticiden tablo ve kanal değişiklikleri kabul eder. PDF içeriğinin açılabilirliği istemcide test edilir.

## Mobil okuyucu ve görsel akışı

- `LectureNotesPage` konu değiştiğinde önceki sorgu dinleyicilerini kapatır. `useNotes` her sayfada 30 not gösterir. Sonraki kaydın varlığını belirlemek için 31 kayıt ister ve bir sonraki sayfayı gösterilen son belgenin ardından başlatır.
- `NoteReader` açıkken seçili kimliği ve okuma sırasını korur. `ImageViewer` yakınlaştırmayı ve sürüklemeyi yönetir. `Overlay` tarayıcı ve Android geri olaylarını dinler.
- `storageService.ts` yeni görselleri Firestore belgesinde veri adresi olarak saklar. `firestore://` yolları uygulama içi tanımlayıcılardır. Storage kuralları ve CORS dosyası ayrı dosya depolamasına geçilirse kullanılabilir.

## 1. Web ve Cloud Functions

Android projesi ve Capacitor yapılandırması [Android deposunda](https://github.com/basaransemih/Victor-Kimya-Android) bulunur.

```text
VictorKimya/
├── docs/
│   └── ARCHITECTURE.md               # Sistem mimarisi, veri şeması ve güvenlik dokümantasyonu
├── functions/                        # Firebase Cloud Functions (Node.js / TypeScript)
│   ├── src/
│   │   ├── index.ts                  # Fonksiyon dışa aktarımları
│   │   ├── auth/
│   │   │   ├── onUserCreate.ts       # Yeni kullanıcıya varsayılan 'student' Custom Claim atama
│   │   │   ├── assignUserRole.ts     # Admin tarafından rol değiştirme + Custom Claims senkronizasyonu
│   │   │   └── toggleUserBan.ts      # Admin tarafından banlama / ban kaldırma + token iptali
│   │   ├── questions/
│   │   │   ├── onQuestionSolved.ts   # Çözüm tamamlandığında istatistik ve bildirim tetikleyicisi
│   │   │   └── releaseExpiredLocks.ts# Süresi dolan soru kilitlerini otomatik serbest bırakma
│   │   └── ai/
│   │       └── askChemistryAI.ts     # Yalnızca kimya sorularını yanıtlayan kısıtlı AI proxy
│   ├── package.json
│   └── tsconfig.json
├── public/
│   ├── icons/                        # PWA ve uygulama ikonları
│   └── manifest.json
├── src/
│   ├── main.tsx                      # React giriş noktası
│   ├── App.tsx                       # Router ve rol tabanlı koruma sarmalayıcısı
│   ├── index.css                     # Tailwind CSS + tema değişkenleri
│   ├── config/
│   │   ├── firebase.ts               # Firebase Auth, Firestore, Storage, Functions & App Check init
│   │   └── constants.ts              # Kimya alt dalları, sohbet kanalları, rol sabitleri
│   ├── types/
│   │   ├── user.ts                   # User, UserRole, UserStats tipleri
│   │   ├── question.ts               # Question, QuestionStatus, ChemistryTopic tipleri
│   │   └── chat.ts                   # ChatChannel, ChatMessage, AIMessage tipleri
│   ├── contexts/
│   │   └── AuthContext.tsx           # Auth state, Custom Claims okuma, profil dinleme, rol yardımcıları
│   ├── services/
│   │   ├── authService.ts            # Giriş, kayıt, çıkış, token yenileme
│   │   ├── questionService.ts        # Soru yükleme, transaction ile kilitleme, çözüm gönderme
│   │   ├── storageService.ts         # İstemci tarafı sıkıştırma + güvenli görsel yükleme
│   │   ├── chatService.ts            # Sohbet kanalları ve mesaj akışı
│   │   ├── aiService.ts              # Cloud Function üzerinden Kimya AI asistanı çağrıları
│   │   └── adminService.ts           # Rol atama, banlama, istatistik ve moderasyon servisleri
│   ├── hooks/
│   │   ├── useQuestions.ts
│   │   ├── useCanvasDrawing.ts       # perfect-freehand tabanlı stylus/mouse çizim motoru hook'u
│   │   └── useNotifications.ts
│   ├── components/
│   │   ├── common/
│   │   │   ├── Navbar.tsx
│   │   │   ├── ProtectedRoute.tsx    # Rol & ban kontrolü yapan rota koruyucu
│   │   │   ├── ImageLightbox.tsx
│   │   │   └── LoadingSpinner.tsx
│   │   ├── student/
│   │   │   ├── QuestionUploadForm.tsx# Kamera / galeri seçimi + konu etiketi + sıkıştırma
│   │   │   ├── StudentQuestionList.tsx
│   │   │   └── SolutionViewer.tsx    # Öğretmen çizim çözümü + puanlama
│   │   ├── teacher/
│   │   │   ├── QuestionPool.tsx      # Bekleyen ve kilitli sorular havuzu
│   │   │   └── SolutionCanvas.tsx    # Çift katmanlı interaktif kalemle çözüm ekranı
│   │   ├── chat/
│   │   │   ├── ChemistryChannels.tsx # #organik-kimya, #tyt-kimya vb. kanallar
│   │   │   └── ChemistryAIChat.tsx   # Sadece kimya odaklı AI sohbet arayüzü
│   │   └── admin/
│   │       ├── UserManagement.tsx    # Rol atama / kaldırma ve banlama paneli
│   │       ├── ModerationPanel.tsx   # Şikayetler ve uygunsuz içerik silme
│   │       └── AnalyticsPanel.tsx    # Sistem ve öğretmen performans istatistikleri
│   ├── pages/
│   │   ├── LoginPage.tsx             # Doğrudan Google ile Giriş / Kayıt (Web + Native Android)
│   │   ├── StudentDashboard.tsx
│   │   ├── TeacherDashboard.tsx
│   │   ├── SolveQuestionPage.tsx
│   │   ├── ChatHubPage.tsx
│   │   ├── AdminDashboard.tsx
│   │   └── ProfilePage.tsx
│   └── utils/
│       ├── imageCompression.ts       # 5MB sınırına uygun istemci tarafı ön sıkıştırma & MIME doğrulama
│       └── canvasExport.ts           # Soru görseli + çizim katmanını tek PNG/JPEG olarak birleştirme
├── firebase.json                     # Firebase Rules, Indexes, Functions, Hosting, Emulator ayarları
├── firestore.rules                   # Cloud Firestore güvenlik kuralları
├── firestore.indexes.json            # Bileşik sorgu indeksleri
├── storage.rules                     # Firebase Storage güvenlik kuralları
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 2. Cloud Firestore Veri Şeması

### 2.1 `users/{userId}`
Herkese açık olmayan ancak giriş yapmış aktif kullanıcıların temel arayüz bilgileri (sohbet adı, öğretmen rozeti) için ayrılmış belge. E-posta ve bildirim tokenları gizlilik için alt koleksiyonda tutulur.

| Alan | Tip | Açıklama |
| :--- | :--- | :--- |
| `uid` | `string` | Firebase Auth UID (`userId` ile aynı) |
| `displayName` | `string` | Kullanıcının görünen adı (2-60 karakter) |
| `photoURL` | `string \| null` | Profil fotoğrafı URL'si |
| `role` | `'student' \| 'teacher' \| 'admin'` | Varsayılan `'student'`. Yalnızca Admin SDK / Cloud Functions değiştirir |
| `isBanned` | `boolean` | Varsayılan `false`. Yalnızca Cloud Functions değiştirir |
| `banReason` | `string \| null` | Opsiyonel ban gerekçesi |
| `gradeLevel` | `string \| null` | Öğrenci sınıfı (`'9'`, `'10'`, `'11'`, `'12'`, `'Mezun'`) |
| `specialties` | `string[]` | Öğretmen uzmanlık alanları (`['Organik Kimya', 'AYT Kimya']`) |
| `stats` | `map` | `{ askedCount: number, solvedCount: number, ratingAvg: number, ratingCount: number }` |
| `createdAt` | `timestamp` | Oluşturulma zamanı |
| `updatedAt` | `timestamp` | Son güncelleme zamanı |

#### `users/{userId}/private/{docId}` (`meta` belgesi)
Yalnızca kullanıcının kendisi ve Admin tarafından okunabilir.
| Alan | Tip | Açıklama |
| :--- | :--- | :--- |
| `email` | `string` | Kullanıcının e-posta adresi |
| `fcmTokens` | `string[]` | Push bildirim cihaz tokenları |

---

### 2.2 `questions/{questionId}`
| Alan | Tip | Açıklama |
| :--- | :--- | :--- |
| `studentId` | `string` | Soruyu soran öğrencinin UID'si |
| `studentName` | `string` | Öğrencinin görünen adı |
| `topic` | `string` | `'TYT Kimya' \| 'AYT Kimya' \| 'Organik Kimya' \| 'Anorganik Kimya' \| 'Fizikokimya' \| 'Analitik Kimya' \| 'Biyokimya' \| 'Genel Kimya'` |
| `gradeLevel` | `string` | Sınıf / sınav seviyesi |
| `title` | `string` | Kısa soru başlığı (3-150 karakter) |
| `description` | `string` | Öğrencinin ek açıklaması (maks. 2000 karakter) |
| `imageUrl` | `string` | Sıkıştırılmış JPEG veri adresi veya HTTPS URL'si |
| `imagePath` | `string` | Mantıksal yol (`firestore://questions/{studentId}/{questionId}`) |
| `status` | `'bekliyor' \| 'cozuluyor' \| 'cozuldu'` | Soru yaşam döngüsü durumu |
| `lockedBy` | `string \| null` | Soruyu kilitleyen öğretmenin UID'si |
| `lockedByName` | `string \| null` | Öğretmen adı |
| `lockedAt` | `timestamp \| null` | Kilitleme zamanı |
| `lockExpiresAt` | `timestamp \| null` | Kilit zaman aşımı (ör. +25 dakika) |
| `solutionImageUrl` | `string \| null` | Birleştirilmiş çözüm görseli URL'si |
| `solutionImagePath` | `string \| null` | Mantıksal yol (`firestore://solutions/{teacherId}/{questionId}`) |
| `solutionNote` | `string \| null` | Öğretmenin yazılı çözüm notu |
| `solvedBy` | `string \| null` | Çözen öğretmenin UID'si |
| `solvedByName` | `string \| null` | Çözen öğretmen adı |
| `solvedAt` | `timestamp \| null` | Çözüm zamanı |
| `studentRating` | `number \| null` | Öğrencinin çözüme verdiği puan (1-5) |
| `createdAt` | `timestamp` | Oluşturulma zamanı |
| `updatedAt` | `timestamp` | Son güncelleme zamanı |

---

### 2.3 `chatChannels/{channelId}` ve `messages/{messageId}`
`chatChannels/{channelId}`:
- `name`: `string` (ör. `#organik-kimya`)
- `slug`: `string`
- `description`: `string`
- `topic`: `string`
- `isLocked`: `boolean`
- `createdAt`: `timestamp`

`chatChannels/{channelId}/messages/{messageId}`:
- `senderId`: `string`
- `senderName`: `string`
- `senderRole`: `'student' \| 'teacher' \| 'admin'`
- `text`: `string` (1-1500 karakter)
- `imageUrl`: `string \| null`
- `isDeleted`: `boolean`
- `createdAt`: `timestamp`

---

### 2.4 `aiChats/{userId}/sessions/{sessionId}/messages/{messageId}`
- `role`: `'user' \| 'assistant'` (İstemci yalnızca `'user'` yazabilir; `'assistant'` Cloud Function üzerinden yazılır)
- `content`: `string`
- `createdAt`: `timestamp`

---

### 2.5 `notifications/{notificationId}`
- `userId`: `string` (Alıcı UID)
- `title`: `string`
- `body`: `string`
- `type`: `'question_locked' \| 'question_solved' \| 'role_changed' \| 'system'`
- `questionId`: `string \| null`
- `isRead`: `boolean`
- `createdAt`: `timestamp`

---

### 2.6 `reports/{reportId}` ve `systemStats/global`
- `reports`: `reporterId`, `targetType` (`'question' \| 'message'`), `targetId`, `channelId`, `reason`, `status` (`'open' \| 'resolved' \| 'dismissed'`), `createdAt`.
- `systemStats/global`: `totalUsers`, `totalTeachers`, `totalStudents`, `totalQuestions`, `pendingQuestions`, `solvingQuestions`, `solvedQuestions`, `updatedAt`.

---

## 3. Güvenlik ve App Check Mimarisi

1. **Çift Katmanlı RBAC (Custom Claims + Firestore Doğrulaması):**
   - `firestore.rules` ve `storage.rules` içinde `request.auth.token.role` (JWT Custom Claim) ile `users/{uid}.role` birlikte kontrol edilir.
   - İstemci tarafından `role`, `isBanned` veya `stats` alanlarının değiştirilmesi kural seviyesinde tamamen engellenmiştir.
   - Rol değişiklikleri yalnızca Admin yetkisine sahip kullanıcının tetiklediği Cloud Function (`assignUserRole`) tarafından Admin SDK ile hem Auth Custom Claims hem Firestore üzerinde atomik olarak yapılır.
2. **Soru Kilitleme Çakışma Önleme (Race Condition Guard):**
   - Öğretmen bir soruyu aldığında Firestore Transaction ile `bekliyor -> cozuluyor` geçişi yapılır.
   - Güvenlik kuralları yalnızca `lockedBy == request.auth.uid` olan öğretmenin çözüm yüklemesine izin verir (hem Firestore'da hem Storage `solutions/` yolunda).
3. **Storage Zararlı Dosya Koruması:**
   - Yalnızca `image/jpeg`, `image/png`, `image/webp` MIME tipleri ve uzantıları kabul edilir (`image/svg+xml` XSS riski nedeniyle engellidir).
   - Maksimum dosya boyutu **5 MB** (`5 * 1024 * 1024` byte) ile sınırlandırılmıştır.
4. **Firebase App Check:**
   - Web tarafında **reCAPTCHA Enterprise / v3**, Android APK tarafında **Google Play Integrity API** ile App Check etkinleştirilerek yalnızca yetkili Victor Kimya istemcilerinin Firestore, Storage ve Cloud Functions'a erişmesi sağlanacaktır.

---

## 4. Geliştirme Adımları (Roadmap)

1. **Adım 1 (Tamamlandı):** Klasör mimarisi, Firestore veri şeması, `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `firebase.json`.
2. **Adım 2:** Vite + React + TypeScript + Tailwind CSS + Capacitor Android kurulumu ve Firebase + App Check konfigürasyonu.
3. **Adım 3:** Cloud Functions (Auth Custom Claims, Rol Yönetimi, Banlama, Soru İstatistikleri, Kısıtlı Kimya AI Asistanı).
4. **Adım 4:** Kimlik Doğrulama (AuthContext) ve Öğrenci Soru Yükleme / Takip Modülü (Kamera/Galeri + Sıkıştırma).
5. **Adım 5:** Öğretmen Soru Havuzu ve İnteraktif Kalemle Çözüm Ekranı (`perfect-freehand` + Çift Katmanlı Canvas + Görsel Birleştirme).
6. **Adım 6:** Kimya Sohbet Kanalları, Kimya AI Asistanı ve Admin Yönetim/Analitik Paneli.
7. **Adım 7:** Android APK Build (Capacitor Sync & Gradle Release/Debug Hazırlığı) ve Güvenlik Kuralları Testleri.
