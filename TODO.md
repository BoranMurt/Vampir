# KIZIL GECE — Yapılacaklar & Notlar (TODO)

> Bu dosya, oyun testleri sırasında gelen tüm geliştirme, tasarım, metin ve kural notlarını eksiksiz takip etmek için oluşturulmuştur.

## 📋 Yapılacaklar (Sıradaki Notlar)

- [x] **18. Ana Sayfa Versiyon Numarası & Okunmamış Sohbet Sayacı (`feat/home-version-and-chat-unread-badge`):**
  - [x] `package.json` sürümünü `1.1.0` olarak yükselt ve `/health` cevabına (`server.js`) `version` alanını ekle.
  - [x] Ana sayfa alt bilgi satırına (`.index` içine `#app-version`) ufak, temaya uygun gotik `v1.1.0` versiyon rozeti ekle (`public/ui.js`, `public/gothic.css`).
  - [x] `public/ui.js` içindeki belirsiz `Sohbet •` göstergesini kaldırıp kimlik tabanlı (`seenChatKeys` + `sessionStorage`) okunmamış mesaj sayısı sayacı (`.chat-badge`, `99+` sınırı) ve `.has-unread` vurgusu ekle; lobi, oyun ekranları, oyun sonu ve `Köy defteri` içindeki `Sohbet` sekmesinde göster.
  - [x] Kendi mesajını saymama, odaya yeni katılımda geçmiş mesajları okunmuş sayma, yeni oyun başında sıfırlama, ölüm/oyun sonu gizli mesaj açılışında sahte artış yapmama, `returnToLobby`'de sohbet geçmişini koruma ve `app.lastPaint = ''` ile yeniden çizim kenar durumlarını doğrula.
  - [x] `test/e2e.test.js`, `test/transitions-sync.test.js`, sözdizimi kontrolleri, 4 Node test paketi (`test:all`) ve Chrome CDP anasayfa/sohbet rozet testini çalıştırıp PR + yeşil CI ile kullanıcı onayına sun (`playwright-core` yerel ortamda kurulu olmadığından `board.cjs`/`roles.cjs` çalıştırılmadı; yerine gerçek headless Chrome CDP doğrulaması yapıldı).

- [x] **17. Çıkarım Yapılamayan Yumuşak Rastgele Rol ve Oyuncu Dağılımı (`fix/soft-random-no-deduction`):**
  - [x] `_buildRoleDeck()` içindeki sert tekrarsız katman (`minTier`) kuralının kaldırılıp çıkarım yapılamayan yumuşak azalan ağırlıklı (`soft-diminishing weight`) rastgele çekilişe geçilmesi (her açık rol her çekilişte `> 0` olasılıklı kalır; 2 Doktor / 2 Vampir / 2 İspiyoncu olasılığı korunur ama 3'lü aşırı yığılmalar kırılır).
  - [x] `_assignDeckToPlayers()` ardışık oyun ağırlıklarının tek el üzerinden meta-game/çıkarım yapılamayacak doğal seviyeye (`1 el Kötü -> 0.75x`, `2 el üst üste -> 0.40x`, `3+ -> 0.18x`; aynı rol tekrarı `0.45x`) çekilmesi.
  - [x] `test/edge-cases.test.js` içinde hem yığılma azalmasının hem de **çıkarım yapılamamasının** (12 kişide farklı İyi kombinasyonları, 2 aynı İyi/Kötü/Tarafsız rolün çıkabildiği, geçen el Kötü olanın tekrar Kötü olabildiği) testlerle doğrulanması, PR + yeşil CI + `master` ve canlı sunucu yayını.

- [x] **16. Polis Sıralama/Tutma, Gözcü Engelli Ziyaret, İspiyoncu→Deli Görme ve Adil Rol Dağılımı (`fix/police-watcher-spy-and-role-fairness`):**
  - [x] Polis sıralama ve Polis-Polisi tutma düzeltmesi (`lib/gameEngine.js`): karşılıklı tutmada sıra bağımsız ikisinden birinin tutması, tutana `EVDEN ÇIKMAYA ÇALIŞTI!` (`police_arrest`), tutulana `ENGELLENDİN!` (`blocked_police`) gitmesi; zincirleme tutmada tutulan polisin hedefini tutamaması ve `lastBlockedTargetId` kilidinin tutulana uygulanmaması.
  - [x] Polis tarafından tutulan/engellenen hiçbir oyuncunun (Polis, Kötü Polis, Deli-Polis dahil tüm hareketli roller) evden çıkamadığı için Gözcü / Kötü Gözcü tarafından hedef evde görülmemesi (`recordVisit` invariant + Phase 1/3 korumaları).
  - [x] İspiyoncu ve Kötü İspiyoncu'nun (`ability`) sorguladığı oyuncu Deli ise bilgisinde sahte rolü yerine gerçek rolü olan **Deli** (`GİZLİ BİLGİ: DELİ`) olarak görmesi (Türkçe `toLocaleUpperCase('tr-TR')` dahil; Hırsız kuralı korunur).
  - [x] Rastgele rol havuzu çekilişi (aynı rolden aşırı tekrarları önleyen katmanlı çekiliş + oyunlar arası havuz rotasyonu) ve oyunculara adil rol dağılımı (aynı kişilere sürekli Kötü veya aynı rol gelmesini azaltan, meta-game'e kapalı yumuşak seri-kırıcı ağırlık sistemi).
  - [x] Tüm birim, uç senaryo, senkronizasyon ve 16 oyunculu yük testlerinin güncellenip yeni regresyon testleriyle doğrulanması, PR + yeşil CI kontrolü ve `master` / canlı sunucuya yayınlanması.

- [x] **15. Railway Railpack Node.js Sağlayıcı Düzeltmesi (`fix/railway-node-provider`):**
  - [x] Kök dizindeki eski `pom.xml` dosyası yüzünden Railway Railpack'in Java imajı üretip `node: command not found` hatası vermesini önlemek için kök dizine `railpack.json` (`"provider": "node"`, Node 22) eklenmesi, test ve PR CI doğrulaması.

- [x] **14. 15-16 Kişilik Canlı Oyun Performans, Mobil Bağlantı Toparlama & Sunucu Yapılandırması (`feat/perf-16p-hosting-and-reconnect`):**
  - [x] Görsel optimizasyonu: `roles/*.png` (17 adet), `scenes/*.png` (7 adet) ve `bg-day`/`bg-night` görsellerinin kaliteli WebP formatına dönüştürülmesi; `arma`/`muhur`/`safak`/`salon`/`kale`/`dikey` WebP dosyalarının sıkıştırılması (`~16.4 MB → ~2.7 MB`; PWA/iOS uyumu için `logo.png` korunur).
  - [x] Sunucu statik dosya hızlandırması (`server.js`): Bellek içi (RAM) statik dosya önbelleği, metin dosyaları (HTML/CSS/JS/SVG/JSON) için Gzip sıkıştırma, `ETag` / `304 Not Modified` desteği ve bulut üretim ortamında gereksiz `fs.watch` izleyicilerinin devre dışı bırakılması.
  - [x] Mobil bağlantı kopması ve ekran kilidi koruması (`public/app.js`, `server.js`): `send()` yeniden bağlanma sırasında otomatik `join_room` hatasının giderilmesi, 15sn uygulama içi `ping`/`pong`, ekran açıldığında (`visibilitychange`/`pageshow`/`online`/`focus`) 1.5sn zombi soket testi ve anında yeniden bağlanma, sunucuda aynı oyuncunun eski zombi soketini anında temizleme, Screen Wake Lock API desteği ve geç uyanan telefonlarda geçmiş ara sahneleri bekletmeme.
  - [x] Kademeli görsel ön-yükleme (`public/app.js`): Sayfa açılışında 24 görseli aynı anda indirmek yerine odaya giriş sonrası 2'şerli kuyrukla WebSocket trafiğini boğmadan arka planda yükleme.
  - [x] Bulut sunucu yapılandırması (`render.yaml` & `railway.json`): Render Frankfurt (Avrupa) + Starter plan tanımı ve Railway tek tık deploy yapılandırması; tüm birim/senkron/16-oyuncu yük testleri ve PR CI doğrulaması.

- [x] **13. Büyücü Polis Engellememe Kontrolü & Açıklama Güncellemesi (`fix/buyucu-police-immunity-desc`):**
  - [x] Oyun motorunda (`lib/gameEngine.js`) Polis / Kötü Polis kapıya gittiğinde Büyücü'nün (ve koruma yapan Kötü Büyücü'nün) engellenmediğinin doğrulanması ve `test/edge-cases.test.js` içine kalıcı regresyon testlerinin eklenmesi.
  - [x] Büyücü açıklamalarına (Rol Rehberi, `role_reveal` açılış kartı, gece görev başlığı ve `Rolüm` özel bilgi kartı) Polis'in rol kullanımını engelleyemeyeceği detayının eklenmesi (`lib/gameEngine.js`, `public/ui.js`, `public/app.js`, `public/index.html`).
  - [x] Tüm testlerin (`npm run test:all`) doğrulanması ve PR + CI kontrolü.

- [x] **12. Gündüz Kendine Oy Verebilme & Avcı'nın Soytarı'yı Pozitif Görmesi (`fix/self-vote-and-jester-hunter`):**
  - [x] Gündüz oylamasında tüm roller için kendine oy verebilme (`lib/gameEngine.js` `submitVote`, `public/ui.js` `intent()` `allowSelf: true`).
  - [x] Avcı'nın gece Soytarı'yı sorguladığında Vampir/Kötü ile birebir aynı Pozitif (`intel_positive`, `roleId: 'vampir'`, `VAMPİR / KÖTÜ!`) sonucu alması ve rol rehberi açıklamalarının güncellenmesi (`lib/gameEngine.js`, `public/ui.js`, `public/app.js`, `public/index.html`).
  - [x] Birim, uç senaryo, senkronizasyon, yük ve Chrome arayüz testlerinin (`npm run test:all`, `node test/roles.cjs`) güncellenip doğrulanması ve PR + CI kontrolü.

- [x] **11. Yeni Tarafsız Rol: Soytarı (`soytari`) Eklemesi (`feat/soytari-role`):**
  - [x] ComfyUI ile oyun temasına uygun `public/assets/roles/soytari.png` (`512×512`) gotik portre üretimi (`scripts/generate_assets.js`).
  - [x] Oyun motoruna (`lib/gameEngine.js`) `soytari` (Tarafsız) rol tanımı, gece pasif bekleme aksiyonu, gündüz oylamasında asılınca anında tek başına kazanıp oyunu bitirme kuralı, gece ölünce normal ölü sayılma ve Hırsız/Polis/Avcı/İspiyoncu etkileşimleri.
  - [x] İstemci arayüzü (`public/ui.js`, `public/app.js`, `public/gothic.css`, `public/index.html`, `public/demo.html`) rol rehberi (`17 rol`), gece bekleme ekranı, asılma → Soytarı zafer ara sahnesi ve Oyun Sonu ekranı güncellemeleri.
  - [x] Birim, uç senaryo, senkronizasyon, 16 oyuncu yük ve Chrome rol/arayüz testlerinin (`npm run test:all`, `test/roles.cjs`) doğrulanması ve PR + CI kontrolü.

- [x] **10. Deli İspiyoncu Sabah "İspiyonculuk Yaptı" Kartı Gizlilik Düzeltmesi (`lib/gameEngine.js`, `test/` — `fix/deli-spy-private-announcement`):**
  - [x] Deli rolündeki oyuncu kendini İspiyoncu sanıp gece yeteneğini kullandığında (ve hayatta kaldığında) sabah çıkan `"<İsim> İSPİYONCULUK YAPTI!"` kartı (`spyAnnouncements`) ve Köy Defteri (`publicLog`) kaydı yalnızca oyuncunun kendisine gönderilsin; diğer oyunculara (ölü izleyiciler ve son gece geçişi dahil) gönderilmesin.
  - [x] Gerçek İspiyoncu ve Kötü İspiyoncu (`ability`) duyuruları tüm oyunculara görünmeye devam etsin; diğer oyuncuların sabah ara sahne senkronu (`revealDurationMs` / `0ms drift`) korunsun.
  - [x] Uç senaryo ve senkronizasyon regresyon testleri (`test/edge-cases.test.js`, `test/transitions-sync.test.js`) yazılıp tüm test paketleri (`test:all`) doğrulansın.

- [x] **9. Web / Masaüstü Ara Sahne (`.event-stage`) Tam Ekran Arka Plan Düzeltmesi (`public/gothic.css`, `public/index.html`):**
  - [x] Mobil (`< 680px`) kurallara hiç dokunmadan, masaüstünde `.event-stage:before` arka planını `auto max(500px, 70vh) no-repeat` yerine `background-size: cover; background-position: center;` yaparak tüm ara sahneleri tam ekran kaplat.
  - [x] Gece/infaz/son/istihbarat ara sahnelerinde (`.mode-night, .mode-lynch, .mode-ended, .mode-intel_positive`) dikey `dikey.webp` yerine geniş ekran `kale.webp` görselini kullan.
  - [x] `event`, `sealed`, `reveal` sayfalarını da masaüstü geniş konteyner kurallarına ekle.
  - [x] `public/index.html` içinde `gothic.css?v=5` sürümünü güncelle ve testleri doğrula.

- [x] **8. Web / Masaüstü Ekran Ölçüleri & Ölçeklendirme (`public/gothic.css`, `public/index.html` — `feat/desktop-web-layout`):**
  - [x] Mobil (`< 680px`) ve dar tablet görünümleri hiç bozmadan, tüm oyun/kurulum/lobi/rehber sayfalarını masaüstünde (`>= 680px` / `>= 901px` / `>= 1024px`) genişlet.
  - [x] `create`, `join`, `how`, `config`, `rules` sayfalarını `520px` mobil sütun kısıtından çıkarıp geniş web düzenine geçir.
  - [x] `host`, `guest`, `mayor`, `night`, `day`, `ghost`, `end`, `guide` sayfalarını, alt buton çubuklarını (`footer`), modalları (`.sheet`, `.photo-modal-card`) ve ara sahne kartlarını (`.event-stage-card`) masaüstünde doğal ~%135–%150 konforunda ölçeklendir (yazı tipi, butonlar, ikonlar, kartlar, inputlar, avatarlar).
  - [x] Arka plan sahnelerinde (`#scene:not(.home)`) ortadaki dar karanlık şeridi yumuşatıp tam ekran derinliği koru.
  - [x] `public/index.html` içinde `gothic.css?v=4` sürümünü güncelle.
  - [x] `node test/e2e.test.js` (`ALL TESTS PASSED`) ve CSS parantez dengesi (`671/671`) doğrulandı. (Görsel tarayıcı kontrolü kullanıcı tarafından yerel/canlı ortamda yapılabilir.)

- [x] **7. `roleDefs` & `nightPhases` Payload Küçültmesi (`lib/gameEngine.js`, `server.js`, `public/app.js`, `public/ui.js`):**
  - [x] `getStateFor()` içinden her yayında tekrar gönderilen statik `roleDefs` ve `nightPhases` alanları kaldırıldı.
  - [x] `roleDefs` ve `nightPhases` bilgisi yalnızca `joined` mesajında bir kez gönderiliyor; `public/app.js` ve `public/ui.js` önbellekten kullanıyor.
  - [x] `test/load-16-players.test.js` ile doğrulandı: tekil `state` **`13.67 KB → 8.38 KB` (-%38.7)**, toplam trafik **`54.08 MB → 33.64 MB` (-%37.8)**, zirve heap **`30.73 MB → 20.41 MB`**.

- [x] **6. Onaylı Düzeltmeler — Bot-Only Çökme/Flaş Koruması, Hırsız 2-Pass & `CARD_SWAP_MS` Senkron (`lib/gameEngine.js`, `public/app.js`, `test/`):**
  - [x] **ÖNCELİK 1 (Çökme/Kart Flaş Koruması):** Hayatta sadece botlar kaldığında `_checkAllNightActionsSubmitted()` / `_checkAllVotesSubmitted()` fazı senkron özyineleme yerine `setTimeout` (`revealDurationMs` kadar) ile ilerletsin; 4 ms'de 26 faz geçişi ve olası `Maximum call stack size exceeded` riski tamamen kapatılsın.
  - [x] **ÖNCELİK 2 (Hırsız Sıra Bağımsızlığı):** Phase 3'te önce tüm normal saldırılar (`Vampir`, `Seri Katil`, `Kötü_*`, `Bombacı`, `singleBadKill`), ardından `thiefIntents` çözülerek Büyü kalkanı + Hırsız + Vampir katılım sırası bağımsızlığı giderilsin.
  - [x] **ÖNCELİK 3 (`CARD_SWAP_MS` Senkron Kayması):** `revealDurationMs` hesabına kartlar arası `320 ms` crossfade ve kapanış `400 ms` fade-out payı eklensin; tüm oyuncuların ara sahne bitişi sunucu sayacıyla (`phaseActiveAt`) tam hizalansın (`0 ms drift`).
  - [x] Tüm testleri (`edge-cases`, `transitions-sync`, `load-16-players`, `e2e`) ve bot-only cascade regresyon testini çalıştırıp doğrula.

- [x] **5. Ekstra E2E Test Paketi, 16 Kişilik Performans Testi & Uç Senaryo Denetimi (`feat/e2e-load-and-edge-tests`):**
  - [x] Uç senaryo testleri (`test/edge-cases.test.js`): Büyü kalkanı + 2 saldırgan (katılım sırası bağımsızlığı dahil), Hırsız + Büyü kalkanı + Vampir, 2 Büyücü, Doktor + Büyü kalkanı + 2 saldırgan, Bombacı patlaması vs kalkan/Doktor, Polis zincirleri ve İspiyoncu hak/duyuru kenar durumları, Deli kılık değiştirme, `singleBadKill`, kazanma koşulları (draw/neutral/seri katil/bombacı) ve 16 oyunculu gizlilik/veri sızıntısı denetimi.
  - [x] 16 kişilik canlı/yerel WebSocket yük ve performans testi (`test/load-16-players.test.js`): 16 gerçek eşzamanlı WS istemcisi ile lobi, `mayor`, çoklu gece/gündüz turları, `night_preview`, sohbet, reconnect, `return_lobby` + 2. oyun; gecikme (min/avg/p95/max), payload boyutu, bellek (`heapUsed`/`rss`) ve broadcast tutarlılığı ölçümü.
  - [x] Ekran geçişleri, ara sahne kuyruğu ve senkronizasyon testleri (`test/transitions-sync.test.js`): tüm faz geçişlerinde (`lobby → mayor → night → day → night → ended`) istemci animasyon sürelerinin sunucu `revealDurationMs` ile tam eşleşmesi, `saved_doctor` iki aşamalı kartı (`CARD_SWAP_MS`), pas geçen oyuncunun sessiz eşzamanlı kartı, `cardBonusSec` (`0/3/8`), `lastDaySummary` tur sızıntı koruması, `reconnect` sırasında `phaseChanged` / `app.inert` kilidi ve statik varlık kontrolü.
  - [x] Kod/güvenlik/altyapı ek denetimi (`lib/ws.js`, `server.js`, `lib/gameEngine.js`, `public/app.js`, `public/ui.js`): tespit edilen gerçek hataları (sıraya bağlı yarış durumu, crossfade drift, `roleDefs` kaynaklı payload şişmesi) raporlama ve testleri `package.json` + `.github/workflows/ci.yml` içine bağlama.
  - [x] Tüm testleri çalıştırıp doğrulama ve ayrıntılı Türkçe test & bulgu raporu sunma.

- [x] **4. Düzenli Git Branch & CI/CD Süreci Kurulumu (Vampir + Global Kural):**
  - `C:\Users\boran\.gemini\config\GEMINI.md` içine tüm projeler için geçerli Git branching + Pull Request + CI/CD kuralı eklendi.
  - Vampir reposuna `.github/workflows/ci.yml` eklendi (sözdizimi kontrolü + `npm test`).
  - Vampir için kısa ve net `CONTRIBUTING.md` rehberi oluşturuldu (doğrudan `master`'a push yok, `fix/*` / `feat/*` dalları, PR + yeşil CI + `/health` kontrolü sonrası merge).
- [x] **1. Hırsızın korunma türünü öğrenmesi (Gizlilik Düzeltmesi — `lib/gameEngine.js`):**
  - Büyücü/Survivor koruması ve Doktor kurtarması durumlarının ikisinde de aynı `thief_fail` mesajı, animasyonu ve özel notu kullanılıyor (`"Bu gece <isim>'nin rolünü çalamadın. Başka bir gece tekrar deneyebilirsin."`). Regresyon testi eklendi (`test/e2e.test.js`).
- [x] **2. Büyücü ve Kötü Büyücü'nün Gözcü'ye görünmesi (`lib/gameEngine.js`):**
  - Büyücü ve Kötü Büyücü (`ability`) koruma yaparken ziyaret kaydı (`recordVisit`) kaldırıldı. Kötü Büyücü (`kill`) ziyaret kaydı oluşturmaya devam ediyor. Regresyon testi eklendi (`test/e2e.test.js`).
- [x] **3. Doktor kurtarma geçiş senkronizasyonu (`public/app.js`, `public/index.html`):**
  - `CARD_SWAP_MS = 320` sabiti eklendi ve `closeCurrentEventStage()` ile paylaşıldı. `saved_doctor` iki aşamalı animasyonunun toplam süresinden aradaki `320 ms` geçiş düşülerek (`availableMs = Math.max(200, T.PERSONAL_FEEDBACK_MS - CARD_SWAP_MS)`) kurtarılan oyuncunun tüm diğer oyuncularla aynı anda ortak sabah sahnesine geçmesi sağlandı (`cardBonusSec` ile dinamik uyumlu; `/app.js?v=28`).
- [ ] **Opsiyonel — Özel `survivor_shield_block.png` ve `spy_announce.png` İllüstrasyonları:**
  - Görsel üretim sunucusu geçici kapasite hatası (`HTTP 503 / UNAVAILABLE: gemini-nano-banana-3`) veriyor; mevcut eşleşen `survivor_shield.png` ve `ispiyoncu.png` görselleriyle sorunsuz çalışıyor.

---

## ✅ Son Tamamlananlar (Referans)

### 🛡️ Evden Çıkmayan Roller, Kaydırmalı Sohbet, Asılma Sesi Koruması & Ayarlanabilir Kart Süresi (Tamamlandı & Doğrulandı)
- [x] **1. Evden Çıkmayan Roller Polis Tarafından Engellenmesin (`lib/gameEngine.js`, `test/e2e.test.js`):**
  - Survivor (kalkan), Büyücü ve Kötü Büyücü (`ability`) evden çıkmadığı için Polis kapılarına gittiğinde **`EVDEN ÇIKMADI`** alıyor ve **engellenmiyor** (`blocked` listesine eklenmiyor; yetenekleri normal çalışıyor). Kötü Büyücü öldürmeye (`kill`) çıktığında ise normal engelleniyor.
- [x] **2. Lobi & Oyun İçi Kaydırmalı Sohbet (`public/styles.css`):**
  - `.lobby-chat-box .chat-messages` **`height: 190px; max-height: 190px`** (mobilde `160px`) ve `overflow-y: auto; overscroll-behavior: contain` olarak sabitlendi; `#game-chat-messages` çekmece içinde taşmadan kayıyor.
- [x] **3. Asılma (`lynch`) Kartı & Sesi Sızıntı Koruması (`public/app.js`, `public/sfx.js`):**
  - `lastDaySummary` üzerine **katı tur (round) kontrolü** eklendi; eski konsey özeti başka bir tur veya karta sızamaz.
  - `sfx.stopSamples()` eklendi; başka bir karta geçildiğinde veya sahne temizlendiğinde aktif `lynch-crowd.mp3` anında durduruluyor (`/sfx.js?v=17`).
- [x] **4. Ayarlanabilir Kart Süresi (`cardBonusSec`) (`lib/gameEngine.js`, `public/index.html`, `public/app.js`):**
  - **Süre ve Kurallar** bölümüne **`Kart Süresi (+sn)`** (`0–8`, varsayılan **`+3`** sn) ayarı eklendi. `_getTiming()` ile sunucu `revealMs` ve istemci `durationMs` birlikte güncelleniyor (`SUSPENSE_MS` davul senkronu için sabit tutuldu; `/styles.css?v=21`, `/app.js?v=24`).
  - Doğrulama: `STAY-HOME NOT BLOCKED + CARD BONUS TIMING TEST PASSED` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🏠 Survivor & Büyücü Evden Çıkmama Kuralı (Tamamlandı & Doğrulandı)
- [x] **1. Polis Bilgisi Güncellemesi (`lib/gameEngine.js`):**
  - `triedToLeave` kontrolü güncellendi: **Survivor** (kalkan), **Büyücü** (kimi korursa korusun) ve **Kötü Büyücü** (`ability` kullandığında) evden çıkmadığı için Polis **`EVDEN ÇIKMADI` (`police_quiet`)** bilgisi alıyor. Kötü Büyücü öldürmeye (`kill`) çıktığında ise **`EVDEN ÇIKMAYA ÇALIŞTI!` (`police_arrest`)** dönüyor.
  - Doğrulama: `ALL 4 POLICE STAY-HOME CASES PASSED` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).
- [x] **2. Gece Müziği Zamanlaması Doğrulandı (`public/app.js`, `public/sfx.js`):**
  - `34eae0a` ile `showEventStageItem()` her kartta `sfx.setMusicMode('none')` çağırıyor ve `syncGameMusic()` gece müziğini yalnızca `#event-stage` tamamen kapalıyken başlatıyor.

### 🎧 Müzik Çakışması, Kart Sırası & Anında Görsel Yükleme (Tamamlandı & Doğrulandı)
- [x] **1. Arka Plan Müziği & Kart Sesleri Çakışması (`public/app.js`):**
  - `syncGameMusic()` ve `isEventStageActive()` eklendi: `#event-stage` açıkken veya `cinematicQueue` doluyken arka plan müziği (`night`) **tamamen susturuluyor**. Gece müziği yalnızca tüm ara sahne kartları kapandıktan sonra gerçek gece aksiyon ekranında başlıyor.
- [x] **2. Kart Gösterim Sıralaması & Oyun Sonu Kontrolü (`public/app.js`, `lib/gameEngine.js`):**
  - `lib/gameEngine.js` içinde kişisel gece kartı `if (!p.alive) ... else if (intelHighlights)` yapısıyla tekil/çakışmasız doğrulandı (Bombacı hem bomba atıp hem öldüğünde yalnızca `ÖLDÜN!` alıyor).
  - `public/app.js` içinde `night → ended` geçişindeki eksik senkron lead-in (`state.phase === 'day' || state.phase === 'ended'`) düzeltildi ve kapanış zamanlayıcısı temizlendi.
- [x] **3. Karakter / Sahne Görsellerinin Anında Yüklenmesi (`server.js`, `public/app.js`):**
  - **Kök neden bulundu:** [server.js](file:///c:/Users/boran/Desktop/Antigravity/Vampir/server.js) tüm `.png`/`.mp3` dosyalarına `Cache-Control: no-cache` gönderiyordu! Medya varlıkları için `Cache-Control: public, max-age=604800, immutable` eklendi.
  - `preloadGameAssets()` ile 16 rol portresi ve 7 sahne görseli açılışta arka planda önbelleğe alınıyor (`/app.js?v=23`).
  - Doğrulama: `node --check server.js`, `node --check public/app.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🤫 İspiyoncu Fısıltı Sesi & Tüm Rollere Gece "Pas" Hakkı (Tamamlandı & Doğrulandı)
- [x] **1. İspiyoncu Kartı: Kan Efekti Kaldırıldı & Fısıltı Sesi Eklendi (`public/app.js`, `public/demo.html`, `public/sfx.js`):**
  - `spy_announce` kartındaki `died_murder` (kan/ölüm) VFX'i ve sert sarsıntı kaldırıldı; yerine tarafsız **`protected_shield`** parıltı animasyonu ve hafif titreşim konuldu.
  - `public/sfx.js` içine kulaktan kulağa **fısıltı ses efekti** (`_playSpyWhisper()`) eklendi ve `playMode` üzerinden bağlandı (`/sfx.js?v=16`, `/app.js?v=22`).
- [x] **2. Gece Her Role "Pas Geç" Hakkı (`public/app.js`, `lib/gameEngine.js`):**
  - `bad_dual` (Kötü Büyücü, Kötü Polis, Kötü Gözcü, Kötü İspiyoncu) ve tüm diğer roller (Vampir, Seri Katil, Doktor, Avcı, Gözcü, Hırsız vb.) dahil **her role** gece aksiyon çubuğunda **`Pas`** butonu açıldı; sunucu tarafı zaten tüm roller için `skip` kabul ediyor (`node test/e2e.test.js` `ALL TESTS PASSED`).

### 👑 Rol Tanıtım Kartı, Muhtar Seçimi Fazı & İspiyoncu Sabah Duyurusu (Tamamlandı & Doğrulandı)
- [x] **1. İspiyoncu & Kötü İspiyoncu Ortak Sabah Ara Sahne Kartı (`lib/gameEngine.js`, `public/app.js`, `public/styles.css`, `public/demo.html`):**
  - İspiyoncu veya Kötü İspiyoncu gece yeteneğini kullandıysa **ve sabah ölmediyse**, ölenler açıklandıktan sonra herkese titreşimli **`spy_announce`** kartı (`${name} İSPİYONCULUK YAPTI!`) gösteriliyor (`SPY_ANNOUNCE_MS: 4400`, titreşim + `shake-impact`).
  - Kartta yalnızca `{ id, name }` yer alıyor; sorulan kişi, cevap ve kötü takım bilgisi **kesinlikle gizli**.
  - Doğrulama: `ALL 3 SPY ANNOUNCEMENT CASES PASSED`.
- [x] **2. Oyun Başlangıcında Kişisel "Rolün" Tanıtım Kartı (`public/app.js`, `lib/gameEngine.js`, `public/demo.html`):**
  - Lobiden oyun başladığında her oyuncuya önce kendi rol görseli, takım rengi ve rehber açıklamasıyla **`role_reveal`** kartı (`ROLE_REVEAL_MS: 4200`) açılıyor (Deli'ye sahte rolüyle).
- [x] **3. Muhtar Seçimi Fazı & `👑 Muhtar` Rozeti (`lib/gameEngine.js`, `public/app.js`, `public/styles.css`, `public/demo.html`, `test/e2e.test.js`):**
  - Yeni akış: `lobby` → **`role_reveal`** → **`Muhtar Seçimine Geçiliyor`** → **`mayor` oylama fazı** (45sn, kendine oy verilebilir, eşitlikte/pasta rastgele canlı oyuncu) → **`Muhtar Seçildi`** kartı → **`1. Gece`**.
  - Seçilen oyuncunun kartında tüm oyun boyunca altın **`👑 Muhtar`** rozeti (`.tag-mayor`) görünüyor; başka özel gücü yok.
  - Tüm yeni kartlar `/demo.html` içine eklendi; `node test/e2e.test.js` (`ALL TESTS PASSED`) geçti (`/styles.css?v=20`, `/app.js?v=21`).

### 🔍 Avcı Sorgu Sonucu Metin Sadeleştirmesi (Tamamlandı)
- [x] **Avcı Negatif Sonuç Metni (`lib/gameEngine.js`, `public/app.js`, `public/demo.html`):**
  - *"Kötü takımdan değil / temiz"* ibaresi kaldırıldı; özel notlarda `NEGATİF (Vampir değil)`, kartta **`VAMPİR DEĞİL`** (`İsim — Vampir değil.`) olarak sadeleştirildi (`/app.js?v=20`).

### 🛡️ İnfaz Sesi Yumuşatma & Survivor Kalkan Kurtarma Ekranı (Tamamlandı & Doğrulandı)
- [x] **1. İnfaz Kalabalık Sesi Seviyesi (`public/sfx.js`, `public/index.html`, `public/demo.html`):**
  - `lynch-crowd.mp3` daha da yumuşatıldı: **`gain: 0.34 → 0.16 → 0.075`**, **`fadeIn: 0.55s`**, **`fadeOut: 1.1s`**, `lpfFreq: 4000 Hz`, alt infaz darbesi `gain: 0.09` (`/sfx.js?v=15`).
- [x] **2. Gizli Survivor Kalkan Savunma Ekranı (`lib/gameEngine.js`, `public/demo.html`):**
  - `selfShielded` takibi eklendi: Survivor kendi kalkanını açtığı gece saldırıya uğradığında **yalnızca kendisine özel** (`lastPersonalEvent`, diğer oyunculara tamamen gizli) `roleId: 'survivor'`, `scene: 'survivor_shield'` ve **`KALKANIN SENİ KURTARDI!`** ekranı gösteriliyor (kalan kalkan bilgisiyle birlikte).
  - Demo sayfasına **`Survivor: Kalkan Kurtardı!`** kartı eklendi.
  - Doğrulama: `node --check`, `node test/e2e.test.js` (`ALL TESTS PASSED`) ve `SURVIVOR SHIELD PRIVATE FEEDBACK TEST PASSED`.

### 🔇 Android Chrome & Tüm Seslerdeki Cızırtı Kök Neden Düzeltmesi (Tamamlandı)
- [x] **Android Web Audio Buffer & Çıkış Zinciri Düzeltmesi (`public/sfx.js`, `public/index.html`, `public/demo.html`):**
  - `new AudioContext({ latencyHint: 'playback' })` eklendi (Android Chrome'un küçük `interactive` tamponu kaynaklı sürekli buffer underrun cızırtısını giderir).
  - İki katlı `DynamicsCompressorNode` (master + `_playSample`) kaldırıldı; Android'de düşük seste bile görülen pompalama/bozulma temizlendi.
  - Küçük telefon hoparlörlerini titreten alt-basları kesmek için **`highpass 75 Hz`** filtresi (`masterSubCut`) eklendi (`masterWarmth` `lowpass 4200 Hz` korundu).
  - `master` çıkış kazancı `0.85 → 0.62`, `reverbSend` `1.0 → 0.85`, `wetGain` `0.24 → 0.20` düşürülerek temiz dijital headroom sağlandı (`/sfx.js?v=13`).
  - Doğrulama: `node --check public/sfx.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🗣️ Gerçek Kızgın Köy Kalabalığı MP3 Entegrasyonu (Tamamlandı)
- [x] **İnfaz Kartı Gerçek Kalabalık Sesi (`public/assets/sfx/lynch-crowd.mp3`, `public/sfx.js`, `public/index.html`, `public/demo.html`):**
  - `Angry Crowd Sound Effect.mp3` (**1.34 MB / 55.75 sn**) tam MP3 frame sınırlarından kesilerek **117.6 KB / 5.02 sn** boyutuna optimize edilip `public/assets/sfx/lynch-crowd.mp3` olarak projeye eklendi.
  - Sesin patlamaması ve diğer oyun sesleriyle aynı dengede olması için `_playSample()` içine **`gain: 0.28`**, **`lowpass 5200 Hz`** yumuşatma filtresi, **`DynamicsCompressorNode` limiter** (`threshold: -14, ratio: 4`) ve yumuşak **`fadeIn: 0.18s / fadeOut: 0.9s`** eklendi.
  - İlk kullanıcı dokunuşunda (`unlock()`) otomatik ön yükleme (preload) eklendi (`/sfx.js?v=12`, `/assets/sfx/lynch-crowd.mp3?v=1`).
  - Doğrulama: `read_file` ile kesilen MP3 dinlenip onaylandı, `node --check public/sfx.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🔊 İnfaz / Asılan Kişi "Kızgın Köy Kalabalığı" Sesi (Tamamlandı)
- [x] **Asılan Kişi Kartı Sesi (`public/sfx.js`, `public/index.html`, `public/demo.html`):**
  - `"Kimse asılmadı"` kartının sesi (`_playNoLynch`) **dokunulmadan korundu**.
  - Yalnızca biri asıldığında çalan `_playLynchToll()` sıcak formant filtreli **kızgın köy kalabalığı uğultusu + ritmik tezahürat/ayak vurma + ağır infaz düşüş darbesi + kalabalık uğultusu ve derin çan kuyruğu** olarak yenilendi (`/sfx.js?v=10`).
  - Demo sayfasındaki **Konsey İnfaz (Asıldı)** kartının açıklaması ve sürümü güncellendi (`node --check public/sfx.js` + `node test/e2e.test.js` `ALL TESTS PASSED`).

### ⚙️ Lobi Header Sadeleştirme & Ayarlar Menüsü (Tamamlandı)
- [x] **Lobi `⚙️` Ayarlar Popover Menüsü (`public/index.html`, `public/app.js`, `public/styles.css`):**
  - Oyun ekranındaki aynı `⚙️` çark menüsü lobi header'ına da (`#lobby-settings-menu`) eklendi.
  - **Tam Ekran (`⛶`)**, **Ses Aç/Kapat (`🔊/🔇`)** ve **Ayrıl (`🚪`)** butonları menü içine taşındı; lobi header'ının sağ tarafında yalnızca **`📖 Roller`** ve **`⚙️ Ayarlar`** kaldı.
  - Menü yönetimi `bindSettingsMenu()` ile ortaklaştırıldı (`/styles.css?v=19`, `/app.js?v=19`).
  - Doğrulama: `node --check public/app.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🗳️ Oylama / Aksiyon Sayacı & Sade `Pas` Sayı Rozeti (Tamamlandı)
- [x] **Sayaç Taşıma & `Pas` Tek Sayı Rozeti (`public/app.js`, `public/styles.css`, `public/index.html`):**
  - Canlı oyuncular için üst bardaki küçük `#progress-pill` gizlenip toplam oy / aksiyon sayısı (`3 / 6 oy` veya gece `2 / 6`) doğrudan alttaki sabit aksiyon çubuğunda (`#mobile-action-dock` ve masaüstü çubuğunda) butonların yanına okunaklı rozet (`.action-progress-pill`) olarak eklendi.
  - `Pas (X/Y)` bölülü formatı kaldırıldı; açık oylamada pas sayısı butonun içinde **tek sayı rozeti** (`Pas [2]`, `.btn-count-badge`) olarak gösteriliyor (gizli oylamada yalnızca `Pas`).
  - Mobil alt çubuk tek satıra (`flex-wrap: nowrap`) sabitlenip butonlar hafif kompaktlaştırıldı (`/styles.css?v=18`, `/app.js?v=18`).
  - Doğrulama: `node --check public/app.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### 🚪 Oyuncular İçin Bireysel "Oyundan Ayrıl" Özelliği (Tamamlandı & Doğrulandı)
- [x] **Bireysel `Oyundan Ayrıl` & Ayrılanın Ölü Sayılması (`lib/gameEngine.js`, `public/index.html`, `public/app.js`):**
  - Oyun içi `⚙️` Ayarlar menüsüne misafir oyuncular için **`🚪 Oyundan Ayrıl`** (`#btn-game-leave`) eklendi; diğer oyuncuları lobiye döndürmeden yalnızca kendisini çıkarır (`leaveCurrentRoom`).
  - Aktif oyunda (`night` / `day`) ayrılan canlı oyuncu **`alive = false`, `leftGame = true`** işaretlenip bekleyen aksiyon/önizleme/oyları temizleniyor; **`revealRoleOnDeath`** kuralına göre günlüğe (`🚪 İsim (Rol) oyundan ayrıldı ve ölü sayıldı.`) ve köy kartına yansıyor.
  - Kurucu ayrılırsa otomatik yeni kurucu atanıyor; ayrılma sonrası `_checkWinCondition()`, `_checkAllNightActionsSubmitted()` ve `_checkAllVotesSubmitted()` çalışıyor (`/app.js?v=17`).
  - Doğrulama: `node --check`, `node test/e2e.test.js` (`ALL TESTS PASSED`) ve `INDIVIDUAL LEAVE TEST PASSED`.

### ⚙️ Oyun Header Sadeleştirme & Ayarlar Menüsü (Tamamlandı)
- [x] **Header İkonlarını Birleştirme & Ayarlar Popover Menüsü (`public/index.html`, `public/styles.css`, `public/app.js`):**
  - Günlük (`📜`) ve Sohbet (`💬`) ikonları birleştirildi; oyun header'ında yalnızca **Sohbet (`💬`)** ikonu kaldı (çekmece içindeki Sohbet / Notlarım / Günlük sekmelerinden tümüne ulaşılıyor).
  - En sağa çark simgeli (**`⚙️` Ayarlar**) buton ve küçük açılır menü (`#game-settings-menu`) eklendi; **Tam Ekran (`⛶`)**, **Ses Aç/Kapat (`🔊/🔇`)** ve kurucu için **Lobiye Dön (`↺`)** bu menüye taşındı.
  - Dışarı tıklama, menü öğesi seçimi ve `Escape` ile otomatik kapanma eklendi; `syncSfxButtons` ve `syncFullscreenUi` menü etiket/ikon yapısına uyarlandı (`/styles.css?v=17`, `/app.js?v=16`).
  - Doğrulama: `node --check public/app.js` ve `node test/e2e.test.js` (`ALL TESTS PASSED`).

### ↺ Oyun Sonu `Lobiye Dön` Sabit Alt Dock (Tamamlandı)
- [x] **Sabit Alt `Lobiye Dön` Çubuğu (`public/styles.css`, `public/index.html`):** Oyun sonu ekranındaki `#winner-bottom-actions` (`↺ Lobiye Dön (Yeni Oyun)`) tıpkı gece/gündüz aksiyon butonları (`#mobile-action-dock`) gibi ekranın en altına sabit (`position: fixed; bottom: 0;`) hale getirildi; çentikli telefonlara uygun `safe-area-inset-bottom` ve alttaki kartların kapanmaması için `body[data-phase="ended"] .game-layout` alt boşluğu eklendi (`/styles.css?v=16`).

### 📱 iOS & Android Tam Ekran / PWA Desteği (Tamamlandı & Doğrulandı)
- [x] **iOS & Android Tam Ekran / PWA Desteği (`public/manifest.json`, `public/sw.js`, `public/index.html`, `public/demo.html`, `public/app.js`, `public/styles.css`):**
  - `manifest.json`, pass-through `sw.js`, iOS/Android tam ekran meta etiketleri, Ana Sayfa/Lobi/Oyun üst barlarında **`⛶` Tam Ekran** butonu ve iOS *"Ana Ekrana Ekle"* rehber modalı eklendi (`f394d2a`).

### 🌙 Gece / Gündüz Yönlendirme Başlığı Sadeleştirmesi (Tamamlandı & Doğrulandı)
- [x] **Yönlendirme Sorularını İsimlerin Üstüne Taşıma (`public/app.js`, `public/index.html`):**
  - Gece `🌙 Kimi sorgulayacaksın?`, `🌙 Kimi koruyacaksın?`, `🌙 Kimi öldüreceksin?`, `🌙 Kimi kurtaracaksın?`, `🌙 Kimi engelleyeceksin?` vb. ve gündüz `⚖️ Kimi Asalım?` başlıkları doğrudan `#village-heading` alanına taşındı.
  - Alt buton çubuğunun (`#mobile-action-dock`) üzerindeki soru satırı kaldırıldı; `#mobile-dock-hint` artık yalnızca kilitlenme/oy/tekli saldırı gibi durum bilgisi olduğunda görünüyor, aksi halde gizlenerek alt çubuğu tertemiz bırakıyor (`/app.js?v=14`).

### 🩸 Kötü Takım Tekli / Çoklu Öldürme Opsiyonu (Tamamlandı & Doğrulandı)
- [x] **Kötü Takım Tekli / Çoklu Öldürme (`singleBadKill`) (`lib/gameEngine.js`, `public/index.html`, `public/app.js`):**
  - Lobi **Süre ve Kurallar** menüsüne **`Kötüler gece toplam 1 kişi öldürebilsin (ortak çoğunluk oyu)`** seçeneği eklendi (kapalıyken bağımsız çoklu öldürme; açıkken özet rozetinde **`Tekli Kötü`** görünür).
  - Açıkken tüm Kötü `kill` seçimleri çoğunluk oyuyla 1 hedefe iner (eşitlikte rastgele 1 kişi; özel yetenekler yine bağımsız çalışır).
  - Gece kartlarında mevcut canlı **`👀 İsim`** ve **`🔒 İsim: Öldür`** rozetlerine ek olarak **`🤝 Ortak Oy: X`** sayacı görünüyor (`/app.js?v=13`).
  - Doğrulama: **çoğunluk (2 vs 1 → 1 ölüm)**, **eşitlik (1 vs 1 → 1 ölüm)** ve **çoklu mod (2 ölüm)** testlerinin 3'ü de geçti (`SINGLE BAD KILL ALL 3 CASES PASSED`).

### 👀 Vampir / Kötü Takım Canlı Hedef Önizleme (Tamamlandı & Doğrulandı)
- [x] **Vampir / Kötü Takım Canlı Hedef Önizleme (`lib/gameEngine.js`, `server.js`, `public/app.js`, `public/styles.css`, `public/index.html`):**
  - Gece fazında Kötü takım üyeleri kilitlemeden önce bir oyuncunun kartına dokunduğunda `night_preview` mesajı diğer Kötü takım arkadaşlarına anlık yansıyor.
  - Hedef kart üzerinde diğer Kötülerin **baktığı (`👀 İsim`, sarı kesik çerçeve)** ve **kilitlediği (`🔒 İsim: Öldür / Yetenek`, kırmızı çerçeve)** seçimler netçe görünüyor.
  - **İyi ve Tarafsız oyunculara** sunucudan hiçbir önizleme verisi gönderilmiyor (`NIGHT PREVIEW TEST PASSED`). Vampir sohbeti aktif kalmaya devam ediyor (`/styles.css?v=12`, `/app.js?v=12`).

### 💬 Oyuncu Lobisi Sohbet Sırası & Canlı `Pas (X/Y)` Sayacı (Tamamlandı)
- [x] **Oyuncu Lobisi Modül Sırası (`public/index.html`, `public/app.js`):** Misafir oyuncu lobisinde **Lobi Sohbeti** (`.lobby-chat-box`) üst sıraya, **"Oyun Nasıl İşler?"** (`#guest-how-to-play`) bilgi kartı ise sohbetin altına taşındı (`/app.js?v=11`). Kurucu lobisinde bilgi kartı gizli kalıyor.
- [x] **Gündüz Oylaması `Pas (X/Y)` Canlı Sayacı (`public/app.js`):** Açık oylama açıkken `Pas` butonunun üzerinde anlık **`Pas (pas sayısı / yaşayan oyuncu)`** (örn. `Pas (2/6)`) gösteriliyor; gizli oylamada (`showVotesPublicly === false`) gizlilik korunarak yalnızca `Pas` yazıyor.

### 🙈 Rol Gizleme Nötr Renk + Lobi Varsayılan Rol Ayarları (Tamamlandı & Doğrulandı)
- [x] **Rol Gizleme Modunda Takım Rengi Sızıntısı Kapatıldı (`public/app.js`, `public/styles.css`, `public/index.html`):** Göz butonuna basıldığında (`roleHidden === true`) `#my-role-card` üzerindeki `team-good`, `team-bad` ve `team-neutral` sınıfları kaldırılıp nötr koyu/gri `.is-role-hidden` görünümüne geçiliyor; portre çerçevesi, sol kenarlık, parlama ve rozetten hiçbir renk sızmıyor (`/styles.css?v=10`, `/app.js?v=10`).
- [x] **Varsayılan Lobi & Otomatik Dengele Rol Ayarları (`lib/gameEngine.js`):** Yeni oda açıldığında ve **`Otomatik Dengele`** butonuna basıldığında sabit rollerin tamamı (`Doktor` ve `Deli` dahil) **`0`** olarak geliyor; **`İspiyoncu` dahil 16 rolün tamamı** rastgele havuzlarda seçili başlıyor.

### 💥 Bombacı Ortak Patlama Ekranı, Patlama Sesi & Sarsıntı (Tamamlandı & Doğrulandı)
- [x] **Bombacı Patlama Ortak Ekranı (`lib/gameEngine.js`, `public/app.js`, `public/styles.css`, `public/sfx.js`, `public/demo.html`):**
  - Bombacı gece bombalarını patlattığında (`explosionOccurred === true`), sabah ölüm açıklamasından **önce** herkeste eşzamanlı **`BOMBA PATLADI!`** (`BOOM!`) ekranı açılıyor; `TIMING.EXPLOSION_MS` (`4200ms`) faz sayacından düşmeyecek şekilde sunucuda rezerve ediliyor.
  - **Derin patlama sesi (`_playBombExplosion`):** Alt bas darbe, şok dalgası blast ve sıcak yankılı enkaz düşüşü (cızırtısız, telefon hoparlörüne uygun).
  - **Görsel şok & titreşim:** 60FPS `died_bomb` ateş/patlama canvas efekti + parlayan şok dalgası flash'ı + güçlü **`shake-explosion` (`1.15sn`)** ekran sarsıntısı + mobil **`navigator.vibrate`** titreşim desteği.
  - `/demo.html` galerisindeki **Sesli Ortak Ekranlar (`12 Kart`)** bölümüne **`💥 Bomba Patladı! (Ortak BOOM!)`** kartı eklendi (`/styles.css?v=9`, `/sfx.js?v=9`, `/app.js?v=9`).

### 🏆 Yeni Oyun Sonu Ekranı Tasarımı (Tamamlandı & Doğrulandı)
- [x] **Net Kazanan Başlığı (`lib/gameEngine.js`, `public/app.js`, `public/demo.html`):** Takım zafer başlıkları **`İyiler Kazandı!`** ve **`Kötüler Kazandı!`** olarak sadeleştirildi.
- [x] **Kazananların Fotoğrafları (`public/index.html`, `public/app.js`, `public/styles.css`):** `#winner-banner` içinde sadece düz metin yerine her kazananın profil fotoğrafı (yoksa renkli baş harfleri), ismi ve rol etiketiyle takım renkli parlayan kart/avatar galerisi (`#winner-avatars`) oluşturuldu.
- [x] **Üstteki Gereksiz Kartları Gizle:** Oyun sonu (`phase === 'ended'`) ekranında kişisel rol şeridi (`#my-role-card`) ve **`Dün Gece Özeti`** (`#compact-status-strip`) gizlendi; yalnızca aşağıdaki **Gerçek Roller** köy kartları görünüyor.
- [x] **`Lobiye Dön` Butonunu En Alta Taşı:** `#btn-return-lobby` üstteki zafer kartından alınıp **Gerçek Roller** listesinin en altındaki `#winner-bottom-actions` alanına taşındı (`/styles.css?v=8`, `/app.js?v=8`).

### 📸 Büyük Oyun Kartı Fotoğrafları & Ana Sayfa Fotoğraf Seçimi (Tamamlandı & Doğrulandı)
- [x] **Oylama & Gece Kartlarında Fotoğrafları Büyütme (`public/styles.css`):** `.house-avatar` mobilde `38px → 74px` (fotoğraflı `80px`), masaüstünde `48px → 84px` (fotoğraflı `90px`) ve `.house-role-frame` `90px` (mobilde `80px`) yapıldı; kart boşluğu ve isim (`0.8rem`) kompaktlaştırılarak fotoğraflar çok daha belirgin ve işlevsel hale getirildi.
- [x] **Fotoğraf Ekleme Alanını Ana Sayfaya Taşıma (`public/index.html`, `public/app.js`, `server.js`):** Ana sayfadaki giriş formuna `Profil Fotoğrafı` seçme/çekme satırı eklendi (kırpılan fotoğraf `localStorage`'da hatırlanıyor ve `create_room` / `join_room` anında sunucuya gönderilip lobiye anında fotoğrafıyla giriliyor). Lobi oyuncu satırındaki yer kaplayan `📷 Foto` butonu kaldırıldı.

### 👻 Ölen Oyuncu İzleyici Modu — Tüm Rolleri Görme (Tamamlandı & Doğrulandı)
- [x] **Ölen Oyuncuların Herkesin Rolünü Görebilmesi (`lib/gameEngine.js`, `public/app.js`, `test/e2e.test.js`):**
  - Ölen oyuncular (`!viewer.alive`) oyun devam ederken artık yaşayan ve ölen **herkesin gerçek rolünü** (Deli'nin kendini ne sandığı dahil ve `Bilinmiyor` kurbanların gerçek rolleriyle birlikte) görebiliyor; kendi kartında da gerçek rolü ve *"İzleyici modundasın: tüm roller açık"* notu görünüyor.
  - Yaşayan oyuncular için hiçbir gizli rol sızdırılmıyor; `e2e.test.js` testleriyle doğrulandı (`/app.js?v=6`).

### 🔒 Doktor Kurtarma Bilgisi Gizliliği (Tamamlandı & Doğrulandı)
- [x] **Doktor Kurtarma Bilgisini Herkesten Gizleme (`lib/gameEngine.js`, `public/app.js`, `test/e2e.test.js`):**
  - `lastMorningSummary` içinden `savedIds` ve `savedCount` tamamen kaldırıldı (WebSocket JSON'dan bile sızmıyor).
  - Sabah raporu (`morning_safe` / `morning_bam`) alt yazılarındaki `+X kişi Doktor tarafından kurtarıldı`, gündüz `Dün Gece Özeti`'ndeki `💚 +X kurtarıldı` rozeti ve köy kartı üzerindeki yeşil `+ Kurtarıldı` (`fx-saved`) parlaması kaldırıldı.
  - Kurtarılan oyuncu (`saved_doctor`) ve Doktor (`doctor_heal`) kendi gizli ekranlarından/notlarından bilgiyi almaya devam ediyor; isterlerse sözlü paylaşabilirler.

### 🛠️ Bağlantı Koptu, iOS Ses, Cızırtısız Ses Motoru & Takım Renkli Ölüm/İnfaz (Tamamlandı & Doğrulandı)
- [x] **Lobide Takılı Kalan "Bağlantı Koptu" Uyarısı (`server.js`):** Eski soket (`ws1`) yeniden bağlanmadan sonra kapanınca `detachSocket` oyuncunun yeni aktif soketini (`ws2`) kontrol etmeden `connected: false` yapıyordu. Artık oyuncunun aktif soketi varken asla `"Bağlantı Koptu"` olmuyor; `HOST CONNECTED AFTER OLD SOCKET DROP: true` testiyle doğrulandı.
- [x] **iOS Safari Ses Çalmama Hatası (`public/sfx.js?v=4`):** iOS 17+ `navigator.audioSession.type = 'playback'` (yan sessiz tuşu bypass), dokunuşta 1-sample sessiz buffer kilidi açma, `touchend`/`click` dinleyicileri ve `'interrupted'` durumundan otomatik toparlama eklendi.
- [x] **Ana Sayfa, Lobi, Gece Geçiş Kartı & Gece Arka Plan Cızırtı Temizliği (`public/sfx.js?v=4`):** Gürültü tabanlı `ConvolverNode` reverb tamamen kaldırılıp **100% gürültüsüz stereo delay yankıya** geçildi; sert compressor (`6:1 → 2.2:1`) yumuşatıldı; Ana Sayfa rüzgar gürültüsü, Gece geçişindeki `_noiseBurst` / cırcır böceği ve ham `sawtooth` bileşenleri tamamen temizlendi (`?v=4` önbellek yenilemesi hem `index.html` hem `demo.html`'de).
- [x] **Ölen & Asılan Kişi Ekranlarında Takıma Göre Rol Renklendirmesi (`lib/gameEngine.js`, `public/app.js`, `public/styles.css`, `public/demo.html`):** Tekli/çoklu ölüm (`morning_bam`), konsey asılma/infaz (`lynch`) ve gündüz `Dün Gece Özeti` (`ns-role`) rozetleri artık **İyi = yeşil**, **Kötü = kırmızı**, **Tarafsız = sarı/amber**, **`Bilinmiyor` = kesik gri** olarak net takım etiketiyle (`· İyi`, `· Kötü`, `· Tarafsız`) gösteriliyor.

### 📱 Android & iOS Kamera Bellek Yetersizliği (OOM) & Lobiye Dönüş Düzeltmesi (Tamamlandı & Doğrulandı)
- [x] **Android & iOS Kamera Bellek Yetersizliği (OOM) & Lobiye Dönüş Hatası Düzeltmesi:**
  - `sessionStorage` yanına **`localStorage` (`vampir_room_<ODA>`)** yedeği eklendi; Android OS harici kameradayken sekmeyi arka planda yeniden yüklese bile `?room=<ODA>` açıldığında oyuncu ana ekrana düşmeden aynı lobiye otomatik bağlanıyor (boş `sessionStorage`'lı yeni sekme testiyle doğrulandı).
  - HTTPS (**Render.com**) ve `localhost` üzerinde harici kamera uygulamasını açmayan **uygulama içi canlı kamera modalı (`getUserMedia`, ön/arka geçişi, dairesel rehber, anlık `512px` çekim)** eklendi; HTTP yerel ağda bilgilendirici not + native fallback devrede.
  - Galeriden veya HTTP kameradan gelen yüksek çözünürlüklü fotoğraflarda **`createImageBitmap(file, { resizeWidth: 512, resizeQuality: 'medium', imageOrientation: 'from-image' })`** ile düşük bellekli decode kullanılıyor ve iş bitince canvas/ObjectURL bellekleri anında temizleniyor (`900px → 512px`).

### 📷 Lobi & Oyun Oyuncu Avatarlarına Fotoğraf Ekleme (Tamamlandı & Doğrulandı)
- [x] **Lobi & Oyun Oyuncu Avatarlarına Fotoğraf Ekleme (Galeri / Kamera + Hizalama/Kırpma):**
  - Yılbaşı tahmin oyunundaki çalışan fotoğraf yükleme akışı (`ObjectURL` + EXIF yön koruma, `900px` ölçekleme, parmakla sürükleyip yakınlaştırmalı `280×280` dairesel kırpma ve `240×240` JPEG `0.82` sıkıştırma) **KIZIL GECE** gotik temasına uyarlandı.
  - Lobide her oyuncu kendi avatarına (`📷` rozetli) veya sağdaki `📷 Foto` butonuna dokunarak **📸 Kamera ile Çek**, **🖼️ Galeriden Seç** veya **🗑️ Fotoğrafı Kaldır** seçeneklerini kullanabiliyor; WebSocket `update_avatar` + `/api/avatar/<ODA>/<ID>` üzerinden tüm oyunculara anında yansıyor.
  - Oyun köy meydanı kartlarında da fotoğraflar görünüyor; ölü oyuncularda fotoğraf soluk/siyah-beyaz ve küçük `💀` rozetli kalıyor.
  - Bonus düzeltme: `.screen` giriş animasyonundaki `transform` doldurma hatası (`both → backwards` + `transform: none`) giderildi; mobil alt `Onayla` çubuğu (`#mobile-action-dock`) artık `844px` alt kenarına tam oturuyor (`0` çakışma, `0` konsol/ağ hatası).

### 👥 Lobi Oyuncu Listesi 3 Kişi Kaydırma Sınırı (Tamamlandı)
- [x] **Lobi Oyuncu Listesi Maksimum 3 Kişi Sınırı (`.player-list`):** `max-height: 360px` yerine **`184px`** + ince kaydırma çubuğu (`scrollbar-width: thin`) ayarlandı; artık 3 oyuncudan sonra lobi kartı aşağı uzamadan kendi içinde kaydırılabilir oluyor.

### 📂 Açılır-Kapanır Modüler Menüler — Kurucu Lobi Ayarları & Rol Rehberi Oynanış Sırası (Tamamlandı & Doğrulandı)
- [x] **Kurucu Lobi Ayarları — 5 Parçalı Açılır-Kapanır (Accordion) Menü Tasarımı:** `🎯 Rastgele Slotlar` (varsayılan açık), `🛡️ İyi Roller`, `🩸 Kötü Roller`, `⚖️ Tarafsız Roller` ve `⏱️ Süre ve Kurallar` (varsayılan kapalı, her başlıkta canlı özet rozetli) olarak düzenlendi; ayar değiştirirken açık menüler kapanmıyor, `Oyunu Başlat` tek ekranda el altında kalıyor ve `390×844` mobilde taşmasız doğrulandı.
- [x] **Rol Rehberi — "🌙 Oynanış Sırası" Varsayılan Kapalı Açılır-Kapanır Menü:** *"Gece herkes aynı anda seçer — sunucu 4 eşzamanlı fazda çözer"* açıklaması kaldırılıp yerine her açılışta kapalı gelen **`🌙 Oynanış Sırası`** açılır-kapanır menüsü eklendi; isteyen açıp 4 gece fazını görebiliyor, ilk açılışta rol kartları doğrudan ön planda duruyor.

### 🦇 Ana Sayfa Uçan Yarasa/Kuş Düzenlemesi (Tamamlandı & Doğrulandı)
- [x] **Ana Sayfa Yarasa/Kuş Sayısını Azaltma & Logo Arkasına Alma:** `.landing-fx-canvas` `z-index: 1`, `.landing-card` `z-index: 3` yapılarak efektler kesin olarak kart ve logonun arkasına alındı; uçan yarasa sayısı `4`'ten `2`'ye düşürülüp uzun aralıklı ve sadece en üst gökyüzü bandında (`18px–62px`) daha küçük/sakin uçacak şekilde düzenlendi; baykuş/kuş sesi aralığı da seyreltildi (`15–25sn`).

### 🎧 Sentetik Cızırtı Temizliği & Gece Aksiyon Müziği Revizyonu (Tamamlandı & Doğrulandı)
- [x] **Cızırtı ve Çıtırtı Temizliği (`public/sfx.js`):** Beyaz gürültü (statik) ve 3sn döngü ek yeri tıklamaları tamamen kaldırıldı; Ana Sayfa rüzgarı kesintisiz 6sn yumuşak Brownian gürültüye, yankı (reverb) 2 katmanlı sıcak kadife salon filtresine çevrildi, ana çıkışa sıcaklık filtresi (`5400Hz`) ve her notaya sıfır tıklamalı kapanış eklendi.
- [x] **Gece Aksiyon Müziği Yenilemesi:** Cırcır/gürültü katmanları çıkarılarak nefes alan derin D-minör gotik çello pad + gizemli yumuşak gece arpı/çelesta melodisiyle tertemiz yeni gece aksiyon müziği oluşturuldu.

### 🥁 Ölen Kişi Açıklaması — Akustik Davul Rulosu (`trrrrrr`) Revizyonu (Tamamlandı & Doğrulandı)
- [x] **Akustik Orkestra Timpani & Sıcak Trampet Davul Rulosu:** Önceki cızırtılı/mekanik ton tamamen kaldırılıp fiziksel davul derisi esneme modeli (`_createAcousticDrumrollBuffer`), insani sağ-sol baget mikro-zamanlaması, derin orkestra timpani + sıcak trampet tınısı, son `60ms` nefes boşluğu ve derin bas/bronz gong `BAM!` darbesiyle sıfırdan yeniden üretildi.

### 🥁 Ölen Kişi Açıklaması — Yükselen Davul Rulosu (`trrrrrr` Drumroll) (Tamamlandı & Doğrulandı)
- [x] **Yükselen Davul Rulosu (`trrrrrr`) & Güçlü `BAM!` Patlaması:** `ÖLEN KİŞİ...` titreme ekranı (`2.2sn`) boyunca giderek hızlanan ve şiddeti yükselen trampet + timpani davul rulosu (`_playSuspense`) eklendi ve `BAM!` anında güçlü zil + bas darbesiyle (`_playMorningBam`) bağlandı; `/demo` kart açıklamaları güncellendi.

### 🎬 Özel Ses & Sahne Demo Sayfası, Müzik Atmosferi & Tek Satır Lobi Header (Tamamlandı & Doğrulandı)
- [x] **Özel Ses & Sahne Demo Sayfası (`/demo` → `/demo.html`):** Üstte Ana Sayfa rüzgar/baykuş, Lobi Müziği, Gece Aksiyon Müziği canlı kontrolleri + tek tıkla Baykuş, Kuzgun, Sabah Kuşları & Uzak Horoz önizlemeleri; altta **11 Sesli Ortak Kart** (her kartta hangi sesin çaldığı açıkça yazılı) ve **13 Sessiz Kişisel Rol Kartı** ile 0 hata, 0 taşma doğrulandı.
- [x] **Gelişmiş Gece, Sabah, Lobi & Gece Aksiyonu Müzik/Atmosfer Sesleri:** Daha geceyi andıran gece yarısı çanı + cırcır böceği + rüzgar + baykuş geçişi; kulağı tırmalamayan sabah kuş cıvıltıları + yumuşak uzak horoz + şafak akoru; yüz yüze sohbeti bastırmayan hafif gotik Lobi bekleme müziği ve Gece rol seçimi arka plan müziği eklendi (gündüz tartışmasında otomatik durur).
- [x] **Lobi Ekranı Üst Header Tek Satır & Mini Logo Tasarımı:** `KIZIL GECE` yazısı kaldırılıp mini yuvarlak `logo.png` eklendi; logo, oda kodu, `🔗 Davet`, `🔊`, `📖` ve `Ayrıl` butonları `390×844` mobilde `50.8px` yüksekliğinde, alt satıra düşmeden tek şık satırda hizalandı ve ekran görüntüsüyle doğrulandı.

### 📖 Roller ve Gece Sırası Rehberi Kart Tasarımı (Tamamlandı & Doğrulandı)
- [x] **Roller ve Gece Sırası Rehberi Kart Tasarımı Yenilemesi:**
  - Parantezli uzun etiketler kaldırılıp sade tek kelime takım etiketlerine geçildi (**`İyi`**, **`Kötü`**, **`Tarafsız`**).
  - Kötü kartlardaki kırmızı tonlu arka plan/çerçeve ve portre parlaması **İyi kartlarda yeşil**, **Tarafsız kartlarda sarı/amber** olarak tüm 16 karta uygulandı.
  - 2 sütunlu mobil (`390×844`) görünümde başlık ve takım etiketi alt satıra düşmeden, sıkışmadan tek satırda (`0` hata, `0` taşma) görünecek şekilde doğrulandı ve en uzun isim (`Kötü İspiyoncu`) dahil kesilmeden sığacak ince ayar yapıldı.

### ⏱️ Son 10 Saniye Tik-Tak & Süre Bitti Sesi (Tamamlandı & Doğrulandı)
- [x] **Son 10 Saniye Tik-Tak & Süre Doldu Ses Efekti (Gece + Gündüz Oylama):** Hem gündüz oylama hem de gece rol kullanma ekranlarında süre `00:10 → 00:01` aralığına girince her saniye tempolu **tik-tak** geri sayım sesi (son 3 saniyede ekstra bas vurgusu + sayaçta kırmızı nabız parlaması) ve `00:00` olduğunda belirgin **süre bitti** çan/gong sesi eklendi; `/demo` galerisine `⏱️ Son 5sn Tik-Tak` önizleme butonu eklendi.

### ☀️ Gündüz "Dün Gece Özeti" Paneli Yenilemesi (Tamamlandı & Doğrulandı)
- [x] **Gündüz Oylama Ekranındaki "Dün Gece Özeti" Kartı (`#compact-status-strip`):** Eski tek satır noktalı görünüm yerine üstte `☀️ Dün Gece Özeti` başlığı + sağda tek dokunuşla Günlüğü açan `Günlük ›` butonu, ortada renkli ölen/kurtarılan/sakin gece rozetleri ve altta `👁️/🙈` gizleme tuşuna duyarlı kişisel gece sonucu kutusuyla gotik karta dönüştürüldü; canlı 4 oyunculu mobil (`390×844`) gündüz ekranında 0 hata, 0 taşmayla doğrulandı.

### 🔊 Ses Efektleri & Atmosferik İşitsel Tasarım (Tamamlandı & Doğrulandı)
- [x] **Yüz Yüze Oyun Ses Gizliliği (Rol Ele Vermeyen Ses Düzenlemesi):** Yan yana oynarken kimsenin gizli rolünün belli olmaması için tüm kişisel/role özel ses efektleri (Doktor, Polis, Büyücü, Avcı, Hırsız, Bombacı, Saldırı, Kalkan, Kişisel Ölüm/Kurtarılma, kişisel slottaki Şafak bekleme sesi ve köy kartı tıklama sesi) tamamen kaldırıldı. Ses yalnızca **herkeste ortak ve eşzamanlı** alanlarda çalar:
  - **Ana Sayfa Ambiyansı:** Soğuk rüzgar uğultusu + aralıklı gotik baykuş / kuzgun sesi (`public/sfx.js` — ekrandan çıkınca durur).
  - **Ortak Faz & Sonuç Ekranları:** `Gece Çöküyor`, `Ölen Kişi...` kalp atışı gerilimi → **`BAM!`** darbesi, `Bu Gece Kimse Ölmedi` şafak tınısı, `Konsey İnfaz` çanı, `Kimse Asılmadı` tınısı.
  - **Takıma Özel Zafer Ekranları:** İyiler (coşkulu/pozitif), Kötüler (karanlık gotik org + bas), Tarafsızlar (dramatik/gizemli).
- [x] **Küresel `🔊/🔇` Ses Kontrolü & `/demo` + Mobil Doğrulama:** Ana sayfa, lobi ve oyun üst barında kalıcı (`localStorage`) ses aç/kapa düğmesi, `/demo` ve gerçek oyun doğrulaması (0 hata).

### 🎨 Tasarım, Dramatik Ara Ekranlar & Senkronize Zamanlama (Tamamlandı & Doğrulandı)
- [x] **Heyecanlı / Gecikmeli Sabah Ölüm Açıklaması ("Ölen Kişi... BAM!"):** Herkesin ekranına eşzamanlı önce `2.2sn` titremeli gerilim (`ÖLEN KİŞİ...`), ardından `5.4sn` büyük okunaklı fontla **BAM!** darbe açılışı (isim + rol veya `Bilinmiyor` kartları; ölen yoksa `BU GECE KİMSE ÖLMEDİ!`).
- [x] **Ara Ekran Sürelerini Uzatma + Faz Süresinden Yememesi:** Sunucu tüm ara ekran süresini (`revealDurationMs` / `phaseActiveAt`) faz başlangıcına ekler; gerçek Gece/Gündüz sayacı ara ekranlar tamamen kapandıktan sonra tam süresinden (`00:35` / `01:30`) geri saymaya başlar.
- [x] **"Devam Et" Butonunu Kaldırma (Sabit Süreli & Senkronize Geçiş):** Gerçek oyunlarda `Devam Et` kaldırıldı (sadece `/demo` test modunda aktif); tüm oyuncuların ekranı aynı saniyede otomatik geçer.
- [x] **Polis "Evden Çıkma" Bilgisi & Tüm Rol Geri Bildirim Ekranları (Başarılı + Başarısız/Sakin):**
  - Polis ve Kötü Polis, engelledikleri oyuncu için `EVDEN ÇIKMAYA ÇALIŞTI!` (`police_arrest.png`) raporunu görür. Seri Katil engellenmez ve saldırsa bile evde kalan oyuncularla aynı `EVDEN ÇIKMADI` (`police_quiet.png`) raporunu verir.
  - Doktor: `HAYATA DÖNDÜRDÜN!` (`doctor_heal.png`) ve sakin gecede `ÇAY İÇİP DÖNDÜN` (`doctor_tea.png`).
  - Büyücü: sade `BÜYÜ YAPILDI` bildirimi.
  - Avcı: büyük net `VAMPİR / KÖTÜ!` ve `VAMPİR DEĞİL` ekranları.
  - Hırsız: başarılıda yeni rol portresiyle `YENİ ROLÜN`, başarısızda `ROL ÇALINAMADI` (`thief_fail.png`).
  - Saldıran roller (`Vampir`, `Seri Katil` ve öldürme seçen Kötü roller): ortak `SALDIRI DÜZENLENDİ` sahnesi (`attack_strike.png`); yetenek seçen Kötü roller ilgili rolün ekranını görür.
  - Survivor: kalkan kullandığında `KALKAN KULLANILDI` (`survivor_shield.png`), pas geçerse ek ekran yok.
  - Öncelik kuralı: ölen oyuncu sadece ölüm ekranını görür; kurtarılan `Darbe → Kurtarıldın!` akışını görür; engellenen `ENGELLENDİN!` görür.
- [x] **7 Yeni ComfyUI Sahne Görseli:** `police_arrest.png`, `police_quiet.png`, `doctor_heal.png`, `doctor_tea.png`, `thief_fail.png`, `attack_strike.png`, `survivor_shield.png` sıfır maliyetle üretilip kenarları temizlendi, ComfyUI kapatıldı.
- [x] **Ara Ekran Zamanlama & Akış Doğrulama Testleri:** Birim/WebSocket testleri, 10×16 simülasyon ve gerçek zamanlı mobil (`390×844`) tarayıcı testinde 0 hata, 0 taşma ve çakışmasız zamanlama doğrulandı.
- [x] **Ölüm Ekranı Tekrar Temizliği + Son Tur Sabah Raporu + Yumuşak Geçişler + Tam `/demo` Galerisi:** Tek ölümlerde büyük isim altında tek şık rol rozeti (tekrar yok), son turda bile zaferden önce sabah ölüm açıklaması, ara kartlar ve ekranlar arası yumuşak fade/crossfade geçiş animasyonları ve 20 kartlık mobil `/demo` galerisi eklendi.

### ⚖️ Yeni Kurallar (Tamamlandı & Test Edildi)
- [x] **Doktor kendini koruyamaz / kurtaramaz:** Doktor artık yalnızca başka bir oyuncuyu hedefleyebilir (`target_other`); kendini seçme sunucu, bot ve arayüzde engellendi.
- [x] **Büyücü üst üste aynı kişiyi koruyamaz (kendisi dahil):** Büyücü ve Kötü Büyücü koruma yeteneği için ardışık gece hedef kilidi eklendi (`⏳ Dün korundu` etiketi + sunucu doğrulaması).
- [x] **Polis üst üste aynı kişiyi engelleyemez:** Polis ve Kötü Polis engelleme yeteneği için ardışık gece hedef kilidi eklendi (`⏳ Dün engellendi` etiketi + sunucu doğrulaması).
- [x] **İspiyoncu tüm oyun boyunca rolünü sadece 1 kez kullanabilir:** İspiyoncu ve Kötü İspiyoncu rol öğrenme yeteneğine oyun başına 1 hak sınırı, pas geçme desteği ve kalan hak göstergesi eklendi (Kötü İspiyoncu hak bitince öldürmeye devam eder).
- [x] **Hırsız ve Seri Katil kurbanlarının rolü gizli kalır (`Bilinmiyor`):** "Ölenin rolü açıklansın" açık olsa bile Seri Katil ve Hırsız kurbanları oyun boyunca kartta ve sabah raporunda **`Bilinmiyor`** olarak görünür, gerçek roller oyun sonunda açığa çıkar.

### 🎨 Önceki Tamamlananlar

- [x] Oyun adı tüm başlıklarda **KIZIL GECE** olarak güncellendi.
- [x] Ana sayfa: ComfyUI gotik logo + dönen parıltılı çerçeve, 60FPS ateş kıvılcımları, soğuk rüzgar/sis şeritleri, uçan yarasalar ve tek satır gotik slogan (`✦ Gece karanlığında kimseye güvenme ✦`).
- [x] 16 rol portresinin tamamı (Polis ve Doktor dahil) kenar boşluksuz tam kareye oturtuldu; 4 Kötü rol varyasyonu için özel kırmızı ComfyUI portreleri eklendi.
- [x] Roller ve Gece Sırası Rehberi: 4 gece fazı kartları ve takım filtre sekmeleri (`Tümü / İyi / Kötü / Tarafsız`).
- [x] Lobi: Maksimum rol sayısı oyuncu sayısıyla kilitlendi, takım toplam özeti ve denge uyarısı eklendi, düz Vampir zorunluluğu kaldırıldı, misafir hazır butonu `Hazır` / `✓ Hazır` yapıldı.
- [x] Lobi kurallarına **"Oylamada kimin kime oy verdiği görünsün"** (açık/gizli oylama) seçeneği eklendi.
- [x] Oyun ekranı: Üst bardan tur sayısı kaldırıldı, kurucu için `↺` lobiye dönüş butonu eklendi, gizleme (`👁️`) portre kaybolma hatası giderildi, `Kimse Asılmadı` ara ekranı ve takıma özel zafer simgeleri eklendi.
