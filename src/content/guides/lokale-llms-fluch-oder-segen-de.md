---
title: "Lokale LLMs – Fluch oder Segen?"
description: "Ein KI-Server für 660 € statt 2000 € – und was eine 5-GB-Quadro mit einem 26B-MoE-Modell schafft."
category: "Erfahrungsbericht"
date: 2026-11-28
readTime: "5 Min. Lesezeit"
featured: true
lang: "de"
---

Eine solche Klischee-Einleitung würde ich eigentlich nicht schreiben. Aber heutzutage gewinnen lokale LLMs immer mehr an Bedeutung. Deswegen bin ich seit Monaten am Recherchieren, wie man möglichst günstig einen Server für lokale LLMs einrichtet. Statt einen brandneuen PC zu kaufen, habe ich die Entscheidung getroffen, selbst einen Server zu bauen. Mein Budget liegt bei 2000 €. Am Anfang hätte ich nie gedacht, dass ich für ein Drittel meines Budgets so einen Rechner bekommen könnte. Du fragst dich bestimmt, wie das geklappt hat. Am Ende dieses Artikels erfährst du, wie man es schafft.

Vor ein paar Monaten dachte ich mir, dass ich noch einen stärkeren PC (Nvidia RTX 4090) brauche. Danach kam eine interessante Idee namens Unified Memory (genauer gesagt Apple Silicon etc.). Beide Ideen bieten viele Möglichkeiten, wenn du dein Geld verschwenden willst. Für einen IT-Bastler läuft das ein bisschen anders. Ich habe so lange auf Preissenkungen gewartet, bis mich meine Geduld verlassen hat. Eines Tages habe ich gesagt: Ich kann nicht mehr warten!

Dann habe ich meine Recherche beschleunigt. Gemini hat mir nahegelegt, dass es mit den ausgemusterten AMD-MI25/MI50-Beschleunigern möglich wäre, einen KI-Server zu bauen. Die Leute haben das aber schon entdeckt, und die Preise schießen in die Höhe. Was soll das denn! Ich bin hartnäckig und gebe nie auf! Das ist doch egal! Es gibt viele ausgemusterte Server-Beschleuniger auf dem Markt, die ich finden kann. Das Schlüsselwort ist HBM2. Endlich habe ich ein paar passende GPUs gefunden und bestellt.

Dank eBay ist es mir leichtgefallen, sogar zwei alte GPUs, einen alten Workstation-PC und ein paar DDR4-RAM-Module zu finden. Hier sind die Ergebnisse:

- 2× Nvidia Tesla P100 16 GB HBM2 – 150 €
- Lenovo ThinkStation P520, 32 GB, Xeon W-2125, Quadro P2200 – 285 €
- 2× 16 GB DDR4-RAM – 85 €

Gesamt: 660 €

Das sind die billigsten 32 GB VRAM, die man je bekommen kann. Die Nvidia Tesla P100 liefert bis zu 732 GB/s Bandbreite, zwei davon zusammen bis zu 1464 GB/s (Tensor Parallelism). Wenn alle Weights im VRAM liegen, steigt die Token-Prediction je nach Modell theoretisch auf bis zu 35 Tok/s.

Bisher ist nur die Lenovo ThinkStation P520 geliefert worden, und ich habe einige Tests gemacht. Ich hätte mir nicht vorgestellt, dass man mit 32 GB Dual-Channel-RAM und einer 5-GB-Quadro-P2200 aus prähistorischer Zeit solche Ergebnisse erreichen kann.

Beim Test handelt es sich um Inkling 2 Mini, ein MoE-Modell mit 26B Parametern insgesamt, von denen pro Token nur 3,4B aktiv sind. Im Modell gibt es viele verschiedene Experten, aber pro Token wählt ein Router nur 8 von 128 Experten aus. Interessant ist, dass ich mit so einem Setup bei alltäglichen Aufgaben bis zu 10 Tok/s und beim agentischen Coden rund 7,7 Tok/s erreichen konnte.

Es gibt Grenzen, aber es kommt darauf an, wo die Experten der am häufigsten durchlaufenen Layers liegen. Um das zu optimieren, müssen wir die Struktur des Modells kennen. Inkling 2 Mini hat 24 Layers, von denen 12 in einer Schleife stehen und dreimal durchlaufen werden. Wenn wir die Experten dieser 12 dreimal laufenden Layers im VRAM haben, inferiert das Modell noch schneller. Leider passen nicht alle Experten hinein, da wir nur 5 GB VRAM haben. Natürlich gilt: je mehr, desto besser – aber es muss nicht sein!

Daraus ergibt sich folgendes Testergebnis:

**Testumgebung:** Xeon W-2125 (4 Kerne / 8 Threads), 2× 16 GB DDR4-2666 Dual-Channel (gemessen: ~35,7 GB/s), Quadro P2200 (5 GB), llama.cpp, Inkling 2 Mini Q4_K_M (17,4 GB)

| Konfiguration | Experten-Durchläufe pro Token | Kontext | Token-Generierung |
|---|---|---|---|
| Alle Experten im RAM | – | kurz | 8,7 Tok/s |
| Alle Experten im RAM + GPU-Takt fixiert | – | kurz | 9,1 Tok/s |
| 4 normale Layers (20–23) im VRAM | 4 | kurz | 9,3 Tok/s |
| **4 Schleifen-Layers (14–17) im VRAM** | **12** | kurz | **10,0 Tok/s** |
| Agentisches Coden (3 Schleifen-Layers im VRAM, KV-Cache 8-bit) | 9 | 27–32K | 7,6–7,7 Tok/s |

| Agentischer Coding-Test (Claude Code) | Ergebnis |
|---|---|
| Aufgabe | `merge_intervals` + pytest-Tests (TDD) |
| Ergebnis | 9/9 Tests grün |
| System-Prompt einlesen | 26.810 Tokens in 18 min 42 s (23,9 Tok/s) |
| Eigentliche Arbeit (Dateien schreiben, Tests ausführen) | ca. 6 min |
| Gesamtdauer | 28 min |

Bei gleichem VRAM-Verbrauch bringen die Experten der Schleifen-Layers etwa dreimal so viel wie normale Layers, weil sie pro Token dreimal durchlaufen werden.

Am Ende ist das Ergebnis klar: Wenn man Zeit, Geduld und Lust hat, lohnt es sich, einen KI-Server zu betreiben. Ich rate dazu, den Hardware-Hype zu meiden und nachhaltig zu bleiben.
