# Spårbarhetsmatris – Hushållsbudgeten (G11)

Version 1.0, 2026-12-05. Gäller koden i main efter ÄB1 (Lab 3 sprint 2).

Matrisen kopplar varje krav och acceptanskriterium i K1–K6 och K10 till designelement, filer och testfall, enligt K7 c och AK7.3. Testfallen finns i `docs/testprotokoll.docx` och de automatiska testerna i `tests/` (körs med `node --test`). Där ett krav inte prövas av ett testfall anges ett belägg i git i stället.

| Krav/AK | Designelement | Fil | Testfall |
|---|---|---|---|
| K1 AK1.1 skapa, visa, ändra | Hushall, Konto, Transaktion, Budgetpost; Webbvy och Server (via gränssnittet) | src/model/hushall.js, konto.js, transaktion.js, budgetpost.js; src/ui/server.js; public/app.js | T1, T2, T3; T42 (via gränssnittet) |
| AK1.2 statusövergångar | Budgetpost, Status | src/model/budgetpost.js, status.js | T4, T5 |
| AK1.3 belopp 0 / negativ budget | Transaktion, Budgetpost, kategori.js (tolkaHeltal) | src/model/transaktion.js, budgetpost.js, kategori.js | T6, T7, T37 |
| Beslut 6 (kontonamn) | Hushall (#sokKonto), kontrolleraKontonamn | src/model/hushall.js, konto.js | T29, T31, T35 |
| K2 AK2.1 konto måste finnas | Hushall.hittaKonto, registreraTransaktion | src/model/hushall.js | T8, T30 |
| AK2.2 ta bort konto | Hushall.taBortKonto | src/model/hushall.js | T9, T10 |
| AK2.3 dubblett budgetpost | Hushall.skapaBudgetpost | src/model/hushall.js | T11 |
| K3 AK3.1 regler och ränta | Konto (abstrakt), Lönekonto, Sparkonto, Kreditkort, Kontotyper | src/model/konto.js, lonekonto.js, sparkonto.js, kreditkort.js, kontotyper.js | T12–T18, T36, T49 |
| AK3.2 kontolistan visar kontotyp | Webbvy (3.0 Konton), Server GET /konton | public/app.js, src/ui/server.js | T42 (bilden T42-3.0-konton.png) |
| AK3.3 ny kontotyp utan ändring av de tre | Kontotyper (registret), utökningspunkten i design.md avsnitt 3 | src/model/kontotyper.js, buffertkonto.js | Belägg: commit 8310ff5 lade till Buffertkonto (buffertkonto.js, en rad i kontotyper.js och anropet av tillaten i basklassen konto.js) utan ändring i lonekonto.js, sparkonto.js eller kreditkort.js. Kontotypen prövas i T47–T49. |
| Beslut 3 (ändring på plats) | Hushall.andraTransaktion, Konto.ersattTransaktion | src/model/hushall.js, konto.js | T2, T16, T23 |
| K4 AK4.1 räkneexemplet | logic.manadssammanstallning | src/logic/manadssammanstallning.js | T19 |
| AK4.2 tom månad | manadssammanstallning | samma | T20 |
| AK4.3 sortering vid lika värden | manadssammanstallning (steg 4) | samma | T21 |
| AK4.4 Överföring och Planerad | manadssammanstallning (steg 1–2) | samma | T22 |
| Beslut 4 (kategorier, skiftläge) | kategori.js (normaliseraKategori), manadssammanstallning | src/model/kategori.js, src/logic/manadssammanstallning.js | T11, T32 |
| K5 AK5.1 rundresa | filformat (lasHushall, skrivHushall), fil (lasFil, sparaFil) | src/storage/filformat.js, fil.js | T24 |
| AK5.2–5.4 trasig fil | filformat.lasHushall (FilformatFel med rad) | src/storage/filformat.js, src/model/fel.js | T25, T26, T27, T34 |
| AK5.5 exempelfilen | fil.lasFil, data/hushallExempel.txt | src/storage/fil.js, data/hushallExempel.txt | T28, T43 |
| Beslut 6 i filen | filformat.lasHushall | src/storage/filformat.js | T33, T34 |
| K6 AK6.1 alla operationer nås | Webbvy, Server | public/index.html, app.js; src/ui/server.js | T42, T61 |
| AK6.2 felinmatningar | Server (felsvar 400), Webbvy (visaFel) | src/ui/server.js, public/app.js | T38, T39, T40, T41, T44 |
| AK6.3 ingen affärslogik i gränssnittet | MVC-uppdelningen (design.md avsnitt 2) | src/ui/server.js, public/app.js | T46. Dessutom körs alla tester för K3–K5 utan gränssnitt. |
| AK6.4 vyer enligt design-extern | Webbvy, docs/design-extern.md | public/ | T42, T45, T61 |
| K10 AK10.1 konsekvensanalysen först | Backlog-post #11 | docs/ab1_konsekvensanalys.docx | Belägg: commit e602c86, första commit i grenen för #11, innehåller konsekvensanalysen och kommer före all kod. |
| AK10.2 / AK10.a Buffertkonto | Buffertkonto, Konto.tillaten(…, t, ersattNr), Kontotyper | src/model/buffertkonto.js, konto.js, kontotyper.js | T47–T52, T61 |
| AK10.2 / AK10.b sortering på andel | manadssammanstallning (steg 4) | src/logic/manadssammanstallning.js | T19, T21, T53 |
| AK10.2 / AK10.c kostnadstyp och summarader | Transaktion.kostnadstyp, Hushall, manadssammanstallning (steg 5), Server, Webbvy | src/model/transaktion.js, hushall.js; src/logic/manadssammanstallning.js; src/ui/server.js; public/app.js | T54–T60, T61 |
| AK10.3 version 1 kan öppnas, standardvärde | filformat (version 1 och 2), Transaktion (standardvärdet rörlig) | src/storage/filformat.js, src/model/transaktion.js | T54, T43 |
