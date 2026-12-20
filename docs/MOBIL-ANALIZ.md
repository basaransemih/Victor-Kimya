# Victor Kimya • Mobil deneyim ve altyapı incelemesi

> Bu rapordaki ölçümler geliştirme öncesine aittir. Uygulanan değişiklikler ve son testler için [doğrulama raporuna](MOBIL-TEST.md) bakın.

Öğrenci bir denge tepkimesindeki katsayıyı okumak istediğinde görseli büyütebilmeli, sonraki nota geçebilmeli ve listeye aynı noktadan dönebilmeli. İlk sürümün başarı ölçütü bu akış olsun. Mevcut React, TypeScript, Tailwind ve Capacitor yapısı bu iş için yeterli.

## 1. Ölçümler

Edge'de gerçek Navbar ve LectureNotesPage bileşenlerini üretim CSS'iyle, örnek kullanıcılar ve 800 × 1200 piksellik sentetik bir görselle çalıştırdım. Firebase servislerini örnek verilerle değiştirdim. Aşağıdaki değerler 800 CSS pikseli yüksekliğindeki tarayıcı çerçevelerinde ölçüldü. Cihaz ve yazı tipine göre değişebilir.

| Ekran genişliği | Okuyucudaki görsel kutusu | Yatay taşma |
|---|---|---|
| 320 px | 220 × 330 px | Yok |
| 360 px | 260 × 390 px | Yok |
| 390 px | 290 × 435 px | Yok |
| 430 px | 330 × 480 px | Yok |
| 768 px | 668 × 480 px | Öğrenci 22, öğretmen 33, yönetici 112 px |
| 820 px | 700 × 480 px | Yönetici 60 px |
| 1024 ve 1280 px | 700 × 480 px | Yok |

360 px telefonda iç içe çerçeveler görselden 100 px götürüyor. Her iki yanda 12 px payla 336 px kullanılabilir. Aynı görsel yaklaşık %29 daha geniş görünür. Uzun sayfalarda yüksekliği 60vh ile sınırlamak yerine genişliğe sığdırma ve dikey okuma seçeneği sunulmalı. “Oku” 64 × 28 px, konu seçici 155 × 36 px ölçüldü. Dokunma hedefini en az 48 × 48 CSS px seçmeyi öneriyorum.

## 2. Ekranlara göre öncelikler

| Öncelik | Bulgular ve kaynak | Öneri |
|---|---|---|
| P0 | LectureNotesPage.tsx içinde kart görseli object-cover ile kırpılıyor. Yalnız “Oku” detayı açıyor. selectedNote tek bir nesne tutuyor. | Kartı geniş bir açma alanına dönüştür. Silme eylemini ayır. Önizlemede sayfayı tam göster. Okuyucuda aktif kimlik ve filtrelenmiş sıralama kullan. |
| P0 | SolutionViewer, StudentQuestionList, QuestionPoolPage ve ChemistryChannels farklı img öğeleri kullanıyor. | Aynı tam ekran görüntüleyiciyi kullan. Çözümde soru ve yanıt arasında tek dokunuşla karşılaştırma ekle. Çizim tuvalinin kalem hareketlerini koru. |
| P0 | Navbar, md eşiğinde tam menüye geçiyor. Bildirim paneli sabit w-80. | Kompakt menüyü alan yeterli olana kadar sürdür. Rol, tema ve çıkışı profil menüsüne taşı. Bildirimleri dar ekranda kenarlardan 12–16 px içeride aç. |
| P1 | StudentDashboard telefonda yükleme formunu geçmiş sorulardan önce gösteriyor. | Sorularım ekranında son çözüm, bekleyenler ve görünür “Soru sor” eylemi olsun. Form ayrı akışta açılsın. İlk kez gelen öğrenciye doğrudan fotoğraf seçimi sun. |
| P1 | ChemistryChannels yüksekliği sabit çıkarma ve 420 px minimuma bağlı. | Klavye ve yatay ekranla test et. Yazma kutusunu görünür tut, sadece mesajları kaydır. Eski mesajları okurken yeni mesaj geldiğinde konumu koru. |
| P1 | noteService hata durumunda sadece konsola yazıyor. İlk yükleme ve boş sonuç aynı görünebiliyor. | Yükleniyor, boş, bağlantı hatası ve tekrar dene durumlarını ayır. Filtre değişiminde önceki sonuçları yanlış başlıkta gösterme. |

## 3. Veri ve performans

**Görseller.** storageService.ts adının aksine dosyayı Storage'a göndermiyor. imageCompression.ts JPEG verisini Base64 olarak üretip Firestore belgesine yazıyor. Not, soru ve çözümde başlangıç genişlik sınırı 1280 px ve üst sınır görsel başına 460.000 karakter. Sohbette 1024 px ve 340.000 karakter. Soru ile öğretmen çözümü aynı belgeye yazıldığında görseller tek başına 920.000 karaktere yaklaşabiliyor. Küçük indisler ve el yazısı için kaybolmuş ayrıntı, sonradan yakınlaştırmayla geri gelmez.

**Liste maliyeti.** 30 notun tamamı sınırdaysa yalnızca görsel metni yaklaşık 13,8 MB eder. Bu, sıkıştırma ve önbellek öncesi teorik yük. Gerçek ağ ölçümü değil. img üzerindeki lazy yükleme Firestore sorgusuyla gelen metni ertelemez. Öncelikle listeye hafif önizleme, okuyucuya gerektiğinde büyük görsel getir. Liste yükünü ve ilk notun açılış süresini değişimden önce ve sonra aynı örnek setle karşılaştır.

**İki uygulama seçeneği**

1. Mevcut hizmetlerle kalınacaksa yeni notların büyük görselini ayrı bir Firestore belgesinde sakla. Üst belgede küçük önizleme ve referans tut. Bu yöntem liste yükünü azaltır, büyük görselde sıkıştırma ihtiyacı sürer. Silme ve erişim kurallarını birlikte tasarla.
2. Yüksek çözünürlük öncelikliyse Firebase Storage kullanımını, etkin planı ve maliyetini proje sahibiyle doğrula. Uygunsa küçük önizleme ve yüksek çözünürlüklü dosyayı ayrı tut. Firestore'da yollar, boyutlar ve içerik türü bulunsun. Öğretmenin kalemle çözüm dışa aktarmasını, dosya erişimini, iptal ve silme temizliğini dene. Önce çift format okuyucusunu yayınla, ardından yeni yazma biçimini aç. Eski Android sürümleri için uyumluluk süresi belirle. Orijinaller yoksa eski kayıtların kalitesinin artmasını bekleme.

**Sıra ve sayfalama.** noteService.ts sadece en yeni 30 notu dinliyor. Okuyucu açıldığında filtreli kimlik sırasını koru. createdAt ve belge kimliğiyle kararlı sıralama, son belge üzerinden startAfter ve kimliğe göre tekilleştirme kullan. 30. nota varmadan ikinci sayfayı iste. Yeni kayıtlar okuyucuyu kaydırmasın. Kaldırılan kaydı gösterme. Toplam bilinmiyorsa “Not 4” yaz. “4 / 30” ifadesini yalnız gerçekten 30 kayıt varsa kullan.

**Bakım.** docs/ARCHITECTURE.md Storage URL'si tarif ediyor, uygulama veri URL'si yazıyor. Belgeleri uygulamayla eşitle. firestore.rules içinde not güncellemede oluşturmadaki içerik kontrollerini ortak doğrulama fonksiyonuyla yeniden kullan. Öğrenci, öğretmen, yönetici ve engellenmiş kullanıcı senaryolarını emülatörde test et. src/config/firebase.ts Android'de App Check başlatmıyor. Canlı ayarlar incelenmedi. Native desteği ve giriş akışını doğrulamadan zorunlu kılma.

## 4. GitHub ve sürüm yönetimi

Yerel origin basaransemih/Victor-Kimya. Android klasöründeki 53 dosya aynı depoda takip ediliyor. İki bağımsız yayın için önerilen yapı aşağıda. İsimler öneridir.

| Depo | Sorumluluk |
|---|---|
| victor-kimya-web | Mevcut geçmiş, React arayüzü, Firebase Functions, kurallar, indeksler, Hosting ve sürümlenmiş web çıktısı |
| victor-kimya-android | Capacitor yapılandırması, android klasörü, Gradle, native bağımlılık ve kilit dosyaları, Android testleri ve imzalı sürüm süreci |

1. Mevcut depoyu web tarafı için koru. Yeni Android deposunu ayrı çalışma kopyasında geçmişi koruyarak hazırla. İki deponun görünürlüğünü ve yayın izinlerini doğrula. İlk bağımsız APK doğrulanana kadar mevcut Android klasörünü koru.
2. Web CI temiz kurulum ve testlerden sonra dist arşivini sürüm etiketi, commit kimliği, SHA-256 özeti ve gerekli Capacitor eklenti sürümleriyle üretir. Web'deki kamera ve Google giriş kodunun derlenmesi için gereken JavaScript paketlerini koru.
3. Android CI belirli bir sürümü indirir, özeti doğrular, dist klasörüne açar ve eşleşen native paketleri kurar. npx cap sync android ardından Gradle test ve derlemesi çalışır. Mevcut android:sync komutu web kaynaklarını da derlediği için yeni depoda değiştirilmelidir. android/capacitor.settings.gradle üst dizindeki node_modules dizinine bağlıdır.
4. Android uygulama kimliği com.victorkimya.app ve imzalama kimliği korunur. google-services.json, imzalama dosyaları ve hizmet hesabı anahtarları Git dışında tutulur. Aynı öğrenci hesapları için iki istemci aynı üretim Firebase projesini kullanır. Testler emülatöre bağlanır.
5. Sürüm kabulünde temiz klondan APK, oturum, kamera, notlar ve geri tuşu denenir. Geri dönüş için son çalışan web paketini sabitle ve Android sürüm kodunu artırarak yeniden derle. Eski birleşik akışı ancak bağımsız derleme doğrulanınca kaldır.

## 5. Doğrulama ve sonraki ürün adımları

Web üretim derlemesi, Functions tsc --noEmit ve mevcut senkronize dosyalarla çevrimdışı Gradle assembleDebug başarılı. Vite Firebase parçası 631,71 kB, gzip ile 147,68 kB uyarısı verdi. Önce görsel yükünü ölç. Ardından başlangıçta kullanılmayan Firebase modüllerini incele. Functions için lint komutu yalnız tip kontrolü yapıyor. Web için test komutu ve takip edilen GitHub Actions iş akışı bulunmadı.

Fiziksel cihaz bağlı değildi. Gerçek dokunma, klavye, ağ trafiği, canlı Firebase ayarları ve imzalı yayın doğrulanmadı. Android projesinde Capacitor 6, compileSdk ve targetSdk 34 var. Yayın öncesi SDK, eklenti ve mağaza gerekliliklerini ayrı bir uyumluluk çalışmasında kontrol et.

Okuyucudan sonra en faydalı eklemeler sırasıyla kaldığın yer, kaydedilen notlar, sınıf ve konu filtresi, nota bağlı soru sorma, çok sayfalı notlar ve konu sonu mini testler. Çok sayfalı içerikte yatay hareketi notlar arasında tutup aynı notun sayfalarını dikey sırala. Böylece tek hareket iki farklı anlama gelmez.
