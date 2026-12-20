# Victor Kimya için uygulama promptu

Kıdemli ürün tasarımcısı ve React geliştiricisi olarak Victor Kimya'nın mevcut kodunu incele. Önce docs/MOBIL-ANALIZ.md dosyasını, ardından ilgili bileşenleri oku. Öğrencinin telefonda el yazısı bir kimya notunu rahatça okuyabildiği, bir ayrıntıyı büyüttüğü ve listeye dönmeden sonraki nota geçtiği çalışan bir deneyim geliştir. İlk teslimi okuyucu, ortak görsel görüntüleyici, sayfalama ve gezinme düzeltmeleriyle sınırla. Kod, testler ve önce/sonra ekran görüntüleri teslim et.

## Tasarım yönü

Kimya ders kitabının okunaklılığını modern bir mobil kütüphaneyle birleştir. Marka logosunu, Plus Jakarta Sans yazı tipini ve açık/koyu temaları koru. Lacivert #0F2942 başlıklar ve birincil eylemler, koyu petrol yeşili #0F766E seçili durumlar, #F6F7F9 zemin ve beyaz okuma yüzeyi kullan. Koyu temada #0B1120 zemin ve #111927 yüzey kullan. Beyaz kağıt fotoğraflarının renklerini ters çevirme. Renkleri ve ölçüleri ortak değişkenlere taşı.

8 px aralık sistemi, telefonda 16 px sayfa kenarı, 24 px sayfa başlığı, 18–20 px not başlığı, 16–18 px okuma metni, 1,6 satır yüksekliği ve 13–14 px ikincil bilgi kullan. Uzun Türkçe başlıklara, H₂SO₄, Fe³⁺ ve ⇌ işaretlerine yer bırak. Metin kontrastını en az 4,5:1 hedefle. Bilgiyi yalnız renkle verme. Tek bir yüzeyde birincil eylemi öne çıkar. İç içe kartları, yoğun gölgeleri ve okuma alanı üzerindeki dekoru kaldır.

## Ekran akışı

1. Üstte sade logo, bildirim ve profil bulunur. Telefonda alt menüde Sorularım, Havuz, Notlar ve Sohbet görünür. Yönetici paneline profil menüsünden erişilir. Masaüstü menüsünü yeterli alan varsa aç. Bildirim paneli ve profil menüsü ekranı aşmasın. İçerik alt menünün veya sistem çubuklarının altında kalmasın.
2. Notlar ekranında başlık, seçili konu ve filtreyi temizleme eylemi olsun. Örnek satırda “Kimyasal Denge”, “AYT Kimya · 12. Sınıf”, öğretmen adı ve kırpılmamış küçük sayfa önizlemesi göster. Görselsiz notlarda ilk iki satırı göster. Mobilde tek sütun, tablette iki, geniş ekranda üç sütun kullan. Kartın tamamı klavye ve dokunmayla açılsın. Silme ayrı, rol kontrollü ve onaylı bir düğme olsun. Etkileşimli öğeleri birbirinin içine yerleştirme.
3. LectureNotesPage içindeki mevcut pencereyi mobilde 100dvh tam ekran NoteReader ile değiştir. Üstte geri, kısa konu ve sıra bilgisi, altta Önceki ve Sonraki bulunur. Ortada başlık, görsel ve seçilebilir metin tek dikey akışta yer alır. Görselin iki yanında en fazla 12 px boşluk bırak. 360 px ekranda 336 px kullanılabilsin. Uzun görseli genişliğe sığdır. Masaüstünde metni yaklaşık 70 karakterlik satırlara sınırla. Görsel gerektiğinde daha geniş açılabilsin.
4. Görsele dokununca tam ekran ImageViewer aç. Tek dokunuş araçları gizleyip göstersin. Çift dokunuş dokunulan noktayı merkez alarak 1× ve 2,5× arasında geçsin. İki parmakla 1×–5× yakınlaştırma, büyütülmüş görseli sınırlar içinde sürükleme, artı, eksi, sığdır ve kapat sun. Yön değişiminde görseli yeniden sınırla. Görsel hatasında metin ve gezinme çalışmaya devam etsin.

## Hareketlerin çakışmasını önle

- Okuyucuda ve tam ekran görsel 1× iken sola kaydırma sonraki, sağa kaydırma önceki notu açar. Başlangıç eşiği olarak 56 px ve yatay mesafenin dikey mesafeden en az 1,5 kat fazla olmasını kullan. Tek hareket bir not ilerletsin. Dikey kaydırmada, metin seçiminde, düğme üzerinde ve sistem geri hareketinin başladığı kenarlarda not değiştirme.
- Yakınlaştırma 1× üzerindeyken tek parmak yalnız görseli taşır. Görselin kenarında da not değişmez. İkinci parmak değdiğinde o hareketin not geçişini iptal et. Tüm parmaklar kalkmadan tekrar etkinleştirme. pointercancel durumunu temizle. Dokunma kısıtlarını görüntüleyiciyle sınırla. Sitenin genel tarayıcı yakınlaştırmasını veya SolutionCanvas kalem davranışını bozma.
- Not değişince yakınlaştırmayı, konumu ve dikey kaydırmayı sıfırla. Yeni not görselsizse doğrudan metnini aç. İlk ve son notta ilgili düğmeyi devre dışı bırak. Sonraki sayfa yükleniyorsa bekleme ve tekrar dene sun. Başa sarma.
- Android geri tuşu, tarayıcı geri ve Escape önce tam ekran görseli, sonra okuyucuyu kapatır. Her kaydırmada geçmişe yeni kayıt ekleme. Listeye dönünce filtreyi, konumu ve odağı koru. Masaüstünde ok tuşlarıyla gezinme, görünür odak, ekran okuyucu etiketleri ve azaltılmış hareket tercihini destekle. Açık pencerenin arkasındaki içerik kaymasın.

## Kod ve veri

React 18, TypeScript, Tailwind, React Router, Firebase ve Capacitor ile devam et. Ortak ImageViewer bileşenini not, soru, öğretmen çözümü, topluluk çözümü ve sohbet fotoğraflarında kullan. Not geçişi yalnız okuyucuda etkin olsun. Dokunma davranışı için ek bağımlılık gerekiyorsa seçimi gerekçelendir.

noteService içinde mevcut konu filtresini koru. İlk 30 kayıttan sonra imleçle devam et. Filtre değişiminde eski istekleri geçersiz kıl. Aktif notu kimlikle izle, yinelenen kayıtları ayıkla. Açık okuyucuda yeni kayıtların sıralamayı kaydırmasını engelle. Silinen not için komşuya geç veya listeye dön. Gereksiz görsel çözümlemeyi sınırlamak için aynı anda yalnız aktif ve komşu notları hazırla. Mevcut Base64, HTTPS ve salt metin kayıtlarını destekle. Hata, boş liste, yükleme ve çevrimdışı durumlarını ayır.

Bu aşamada üretim verisi taşıma, ücretli hizmet etkinleştirme, GitHub deposu değiştirme veya yayın yapma. Yüksek çözünürlüklü dosya geçişini ve iki depoya ayrılmayı ayrı iş paketleri olarak raporla.

## Kabul testleri

- 320, 360, 390, 430, 768, 820, 1024 ve 1280 px genişliklerde üç rolde sayfa yatay taşmasın. Tüm dokunma hedefleri en az 48 × 48 CSS px olsun.
- 35 örnek notla 29 → 30 → 31 → 30 geçişini dene. Filtre, yeni kayıt, silme, bağlantı kesintisi, tek not, görselsiz not ve uzun başlık senaryolarını kapsa.
- 3× büyüt, sağa sürükle ve aynı notta kaldığını doğrula. 1× ölçeğe dön, parmakları kaldır, sola kaydır ve tam bir not ilerlediğini doğrula. Dikey okumada ve çapraz hareketlerde yanlış geçiş olmasın.
- Açık ve koyu tema, klavye, ekran yönü, Android geri tuşu ve çizim ekranını kontrol et. Fiziksel cihazda doğrulanamayan davranışları açıkça yaz.
- Web üretim derlemesini, Functions tip kontrolünü, ilgili otomatik testleri ve güncel web paketiyle Android debug derlemesini çalıştır. Hataları ve kalan riskleri raporla.
