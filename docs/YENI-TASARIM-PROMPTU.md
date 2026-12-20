# Victor Kimya • Arayüz ve güvenlik uygulama promptu

## Ürün hedefi ve öncelik

React, TypeScript, Tailwind, Firebase ve Capacitor tabanlı Victor Kimya’yı bir öğrencinin tek elle kullanabildiği çalışma alanı olarak tasarla. Önce mevcut mobil analizi, testleri, rol ve erişim kurallarını oku. Değişmiş yerel dosyaları koru. Bu brief, önceki renk ve yazı tipi kararlarının yerini alır. İlk öncelik öğrencinin aradığı notu veya çözümü bulmasıdır. İkinci öncelik öğretmenin sıradaki soruyu seçip çözmesidir. Yönetici için mevcut işlemlerin bulunabilirliğini koru.

Her ekranı gerçek içerikle değerlendir. Başlığın arkasına renkli şerit, tanıtım alanı, slogan, sahte metrik veya boş görsel koyma. Başlıkla birincil eylemi aynı satıra yerleştir. Alan yetmezse düğme alt satıra geçsin. 390 × 800 ekranda ilk not veya ilk sorunun başlığı, durumu ve eylemi kaydırma gerektirmeden bulunabilsin. İçeriğin üstünde en fazla bir arama alanı ve o sayfaya ait filtreler olsun. Boş durumlarda kullanıcının atabileceği adımı belirt.

## Görsel sistem

- Açık temada kâğıt grisi #F5F6FA, beyaz yüzey, mürekkep #18233B, ikincil metin #505D74, kobalt #304AC4, seçili zemin #E8EDFF kullan. Koyu temada #101522, #192235, #F3F6FF, #BDCAE1, #B5C5FF ve #28365A karşılıklarını kullan. Bu değerleri CSS değişkenlerinden yönet.
- Başarı için koyu yeşil ve onay simgesi, bekleme için kehribar ve saat, silme için kırmızı ve çöp kutusu kullan. Durum adını metinle göster. Grafikler ve kimya görselleri kendi renklerini korusun.
- Inter değişken yazı tipini yerelden yükle. Başlıklar 24–30 px, liste başlıkları 17–19 px, gövde 16–18 px, ikincil bilgi 14 px olsun. Kullanıcı yazı boyutunu artırdığında etiketlerin kesilmesini önle. CO₂, H₂SO₄, Fe³⁺, ⇌ ve uzun Türkçe sözcüklerle dene.
- Boşlukları 4 px katlarında belirle. Telefon kenarı 16 px, masaüstü içerik genişliği en çok 1200 px olsun. Kart köşelerini 14–18 px, düğmeleri 10–12 px yap. Bir işlevi olmayan gölgeleri ve iç içe çerçeveleri kaldır.
- Ortak Lucide ikonları 20–24 px, çizgi kalınlığı yaklaşık 2 px olsun. Sorularım için soru balonu, havuz için katmanlar, not için defter, sohbet için konuşma, yönetim için panel kullan. Aktif öğeyi simge biçimi, çizgi ve metin ağırlığıyla ayırt et. Dekoratif SVG’leri erişilebilirlik ağacından çıkar.

## Akışlar

1. Girişte logo, tema düğmesi, kısa açıklama, tek Google eylemi ve ilk hesap bilgisi göster. Öğrenci giriş yapmadan tek bir molekül modeliyle etkileşebilsin. Formül seçimi model, ad ve geometriyi değiştirsin. Bir kısa alıştırma sun. Cevap sonucu ekran okuyucuya iletilsin. Seçim değiştiğinde önceki cevap temizlensin. Kimlik doğrulama hata ve bekleme durumları aynı yerde kalsın.
2. Masaüstünde yatay menü, telefonda sabit alt menü ve güvenli alan payı kullan. Açılır menülerin odağını yönet. Escape ile kapat ve tetikleyiciye dön. Klavyede menüyü atla bağlantısı sun. Profilde temayı ve hesap işlemlerini açıkça etiketle. Bildirimlerde okunmamış adedini erişilebilir ada ekle.
3. Sorularım ekranında arama, durum filtresi, son 30 kayda ait sayaç ve Soru sor eylemi bulunsun. Telefonda form kapalı başlasın. Gizleyip açarken taslak korunsun. Bir soruda kırpılmamış önizleme, konu, sınıf, başlık, durum ve çözüm eylemi birlikte okunabilsin. Silmeyi ayrı tut ve onay iste.
4. Havuzda sekme ve konu birlikte çalışsın. Aktif sekmede son 30 soru kapsamını bildir. H2SO4 sorgusu H₂SO₄ sonucunu bulsun. Ağ hatasında tekrar deneme sun. Çözüm ayrıntısını modal pencerede aç. Görsel büyütme açıkken önce görseli kapat. Çözüm çizmeye geçişte geçmişi ve odağı kontrol et.
5. Notlarda konu, tür ve aramayı bir arada göster. Kaynakları listeyi aşağı itmeden erişilebilir tut. Görsel, PDF, tablo ve metin notlarını ayırt et. Not açılınca metin boyutunu değiştirmeye ve satır aralığını genişletmeye izin ver. Tercih cihazda saklansın. Okuma konumu, sayfa imleci, zoom ve not gezinme testleri korunmalı. İlk ve son kayıtta geçersiz eylemi devre dışı bırak.
6. Öğretmen ve yönetici ekranlarında bölüm seçimini aynı renk ve odak kurallarıyla göster. Sohbette yazma alanını ve son mesajı klavye altında bırakma. Profil düzenlemede her alanın görünür etiketi olsun. Fotoğraf hatasında adın baş harflerine dön.

## Erişilebilirlik, gizlilik ve doğrulama

Normal metin kontrast hedefi en az 4,5:1, etkileşimli sınırlar ve odak için 3:1. Tüm temel hedefler 48 × 48 CSS px olsun. Tab, Shift+Tab, Enter, Space ve Escape ile işlemleri tamamla. Görünür odak sabit çubukların altında kalmasın. Tarayıcı yakınlaştırmasını koru. Hareket azaltma ve zorunlu renk modlarını destekle. Kullanıcı metnini HTML olarak çalıştırma. Üçüncü taraf görsellere sayfa adresi gönderme. Hesap değişiminde önceki kullanıcıya ait yetki, profil ve bildirimleri temizle. Erişim kararlarını sunucu kurallarıyla sınırla. Üretimde App Check hata ayıklama değerini etkinleştirme.

Her iki npm kilit dosyasını denetle. Bağımlılıkları uyumluluk testleriyle güncelle. Google oturumu, Android köprüsü, PDF çalışanı ve tarayıcı geçmişini gözet. Hosting yanıtlarında çerçeveleme, içerik türü, yönlendiren adres ve gereksiz cihaz izinlerini sınırla. Canlı veri ve kurallara geçmeden önce emülatörde profil ve rol kontrollerini doğrula.

320, 360, 390, 430, 768, 820, 1024, 1280 genişliklerini, iki temayı, üç rolü ve 35 notu kapsayan testler çalıştır. Otomatik erişilebilirlik taramasının kapsamını yaz. Web derlemesi, Functions tip kontrolü, npm audit, Android debug derlemesi ve ekran görüntüleriyle teslim et. Gerçek cihaz, Google hesabı ve yardımcı teknolojiyle doğrulanmayan noktaları açıkça belirt.
