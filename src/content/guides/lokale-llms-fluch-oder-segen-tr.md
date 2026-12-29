---
title: "Lokal LLM sevdası"
description: "2000 € yerine 660 €'ya bir yapay zeka sunucusu – ve 5 GB'lık bir Quadro'nun 26B'lik bir MoE modeliyle neler yapabildiği."
category: "Deneyim"
date: 2026-11-28
readTime: "5 dk okuma"
featured: true
lang: "tr"
---

Normalde böyle klişe bir girişle yazıya başlamazdım. Ama lokal LLM'ler her geçen gün daha önemli hale geliyor. Veri gizliliği sebebiyle Avrupa'da özellikle Almanya'da daha önemli hale geleceğini düşünüyorum. Bu yüzden aylardır lokal LLM'ler için mümkün olan en ucuz sunucuyu nasıl kurarım diye araştırıyorum. Sıfır bir bilgisayar almak yerine sunucuyu kendim kurmaya karar verdim. Bütçem 2000 €. Başta bütçemin üçte birine böyle bir makine alabileceğimi hiç düşünmezdim. Bunu nasıl başardığımı merak ediyorsundur. Yazının sonunda nasıl yapılacağını öğreneceksin.

Birkaç ay önce daha güçlü bir bilgisayara (Nvidia RTX 4090) ihtiyacım olduğunu düşünüyordum. Sonra Unified Memory (daha doğrusu Apple Silicon vb.) diye ilginç bir fikir çıktı karşıma. İkisi de paranı çarçur etmek istiyorsan bolca seçenek sunuyor. Bir otistik için işler biraz farklı yürür. Fiyatlar düşsün diye sabrım tükenene kadar bekledim. Bir gün "Artık bekleyemem!" dedim.

Sonra araştırmamı hızlandırdım. Gemini, emekliye ayrılmış AMD MI25/MI50 hızlandırıcılarıyla bir yapay zeka sunucusu kurmanın mümkün olduğunu söyledi. Ama millet bunu çoktan keşfetmiş, fiyatlar fırlamış. Sağlık olsun, her zaman fırsatlar vardır deyip kolları sıvadım. Piyasada bulabileceğim bir sürü emekli sunucu hızlandırıcısı var. Anahtar kelime: HBM2. Bolca tokeni Gemini Argon ile beyin fırtınalarına harcadık ve eBay'in altını üstüne getirdikten sonra. Sonunda uygun birkaç GPU bulup sipariş ettim.

eBay sayesinde iki eski GPU, eski bir workstation ve birkaç DDR4 RAM modülü buldum. Sonuç:

- 2× Nvidia Tesla P100 16 GB HBM2 – 150 €
- Lenovo ThinkStation P520, 32 GB, Xeon W-2125, Quadro P2200 – 285 €
- 2× 16 GB DDR4 RAM – 85 €

Toplam: 660 €

Bu, alabileceğin en ucuz 32 GB VRAM. Nvidia Tesla P100 tek başına 732 GB/s'ye kadar bant genişliği sunuyor, ikisi birlikte 1464 GB/s'ye kadar (Tensor Parallelism). Bütün ağırlıklar VRAM'deyken token üretimi, modele bağlı olarak, teorik olarak 35 tok/s'ye kadar çıkabiliyor.

Şimdiye kadar sadece Lenovo ThinkStation P520 geldi ve onunla bazı testler yaptım. 32 GB dual-channel RAM ve tarih öncesinden kalma 5 GB'lık bir Quadro P2200 ile böyle sonuçlar alınabileceğini hayal etmezdim.

Testte kullandığım model Inkling 2 Mini: toplam 26B parametreli, her tokende yalnızca 3,4B'si aktif olan bir MoE modeli. Modelin içinde birçok farklı uzman (expert) var, ama her token için bir router 128 uzmandan yalnızca 8'ini seçiyor. İlginç olan şu: bu düzenekle günlük işlerde 10 tok/s'ye kadar, ajanlı kodlamada ise yaklaşık 7,7 tok/s hıza ulaşabildim.

Sınırlar var, ama asıl mesele en sık çalışan katmanların uzmanlarının nerede durduğu. Bunu optimize etmek için modelin yapısını bilmemiz gerekiyor. Inkling 2 Mini'nin 24 katmanı var ve bunların 12'si bir döngü içinde üç kez çalışıyor. Bu üç kez çalışan 12 katmanın uzmanları VRAM'deyse model daha da hızlı çalışıyor. Ne yazık ki elimizde sadece 5 GB VRAM olduğu için uzmanların hepsi sığmıyor. Tabii ki ne kadar çok o kadar iyi, ama şart da değil!

Ortaya çıkan test sonuçları şöyle:

**Test ortamı:** Xeon W-2125 (4 çekirdek / 8 thread), 2× 16 GB DDR4-2666 dual-channel (ölçülen: ~35,7 GB/s), Quadro P2200 (5 GB), llama.cpp, Inkling 2 Mini Q4_K_M (17,4 GB)

| Yapılandırma | VRAM'deki uzmanlar | Context | Token üretimi |
|---|---|---|---|
| Bütün uzmanlar RAM'de | – | kısa | 8,7 tok/s |
| Bütün uzmanlar RAM'de + GPU saati sabitlenmiş | – | kısa | 9,1 tok/s |
| 4 normal katman (20–23) VRAM'de | token başına 4 uygulama | kısa | 9,3 tok/s |
| **4 döngü katmanı (14–17) VRAM'de** | **token başına 12 uygulama** | kısa | **10,0 tok/s** |
| Ajanlı kodlama (3 döngü katmanı, 8-bit KV cache) | token başına 9 uygulama | 27–32K | 7,6–7,7 tok/s |

| Ajanlı kodlama testi (Claude Code) | Sonuç |
|---|---|
| Görev | `merge_intervals` + pytest testleri (TDD) |
| Sonuç | 9/9 test geçti |
| Sistem prompt'unu okuma | 26.810 token, 18 dk 42 sn (23,9 tok/s) |
| Asıl iş (dosya yazma, testleri çalıştırma) | yaklaşık 6 dk |
| Toplam süre | 28 dk |

Aynı VRAM'i harcayarak, döngü katmanlarının uzmanları normal katmanlara göre yaklaşık üç kat daha fazla kazandırıyor, çünkü her tokende üç kez çalışıyorlar.

Sonuçta tablo net: Zamanın, sabrın ve hevesin varsa kendi yapay zeka sunucunu çalıştırmaya değer. Donanım hype'ından uzak durmanı ve sürdürülebilir kalmanı tavsiye ederim.

---

*Not: Bu yazıyı aslında [Almanca](/de/guides/lokale-llms-fluch-oder-segen/) yazdım. Türkçe versiyonu yapay zeka ile çevrildi, ben de üzerinden geçip ufak düzeltmeler yaptım. Bu yüzden yer yer küçük hatalar ya da doğal durmayan ifadeler olabilir, şimdiden kusura bakmayın.*
