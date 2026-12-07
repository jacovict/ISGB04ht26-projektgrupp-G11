# Hushållsbudgeten (G11)

Hushållsbudgeten är ett program för en förenings kassör. Kassören håller ordning på konton, budgetposter och transaktioner, beräknar ränta och visar en månadssammanställning med budget, utfall och avvikelse per kategori. Programmet körs lokalt i webbläsaren. Det startas med ett kommando och testas med ett (K7 b).

## Köra programmet

Kräver Node.js 22 LTS. Inga npm-paket behöver installeras.

```
node src/ui/server.js
```

Öppna sedan http://localhost:3000 i webbläsaren.

## Köra testerna

```
node --test
```

Testerna ligger i `tests/` och använder `node:test` och `node:assert`. Testfallen beskrivs i `docs/testprotokoll.docx`.

## Filformat

### Filer

Kassörens fil är `data/hushall.txt`. Den skapas första gången man väljer [Spara] och committas inte.

Räkneexemplet ligger i `data/hushallExempel.txt` och skrivs aldrig av programmet. Det öppnas med [Öppna räkneexemplet] (AK5.5).

### Struktur

Filen är en textfil i UTF-8 med en post per rad, och fälten skiljs åt med semikolon. Första raden är versionsraden (`HUSHALL;2`). Efter den följer tre sektioner i den här ordningen, var och en med sina rader:

| Sektion | Fält per rad | Exempel |
|---|---|---|
| `[KONTON]` | namn;kontotyp;ingående saldo | `Lön;Lönekonto;12000` |
| `[BUDGETPOSTER]` | kategori;månad (ÅÅÅÅ-MM);belopp;status (Planerad/Aktiv/Avslutad) | `Mat;2026-11;3000;Aktiv` |
| `[TRANSAKTIONER]` | konto;datum (ÅÅÅÅ-MM-DD);belopp;kategori;beskrivning;kostnadstyp (fast/rörlig) | `Lön;2026-11-03;-6500;Boende;Hyra;fast` |

### Regler

- Belopp är heltal i kronor, och negativa belopp är utgifter.
- Ett `;` i ett textfält skrivs `\;`, och `\` skrivs `\\`.
- Tomma rader hoppas över men räknas i radnumret.
- Både `\n` och `\r\n` godtas, liksom en BOM i början av filen. Programmet skriver `\n`.
- Kontonamn jämförs utan hänsyn till skiftläge.

### Fel i filen

Hittar programmet ett fel visas `Rad {n}: {orsak}`, och det som redan finns i minnet lämnas orört (K5). Några exempel:

- `Rad 1: första raden ska vara HUSHALL;1 eller HUSHALL;2.`
- `Rad 14: kontot "Lönn" finns inte i filen.`
- `Rad {n}: fel antal fält (5, ska vara 6).`

Fel som modellen hittar, till exempel ett ogiltigt datum eller en otillåten kostnadstyp, ges som `Rad {n}: ` följt av modellens felmeddelande. Då görs samma kontroll bara på ett ställe.

### Motivering

Formatet går att läsa direkt i en textredigerare och tolkas med egen kod, utan JSON- eller XML-bibliotek (K5).

### Exempel

Räkneexemplet i `data/hushallExempel.txt` (version 1, därför fem fält per transaktion):

```
HUSHALL;1
[KONTON]
Lön;Lönekonto;12000
Spar;Sparkonto;20000
Kort;Kreditkort;0
[BUDGETPOSTER]
Boende;2026-11;6500;Aktiv
Mat;2026-11;3000;Aktiv
Nöje;2026-11;500;Aktiv
Hälsa;2026-11;600;Planerad
Mat;2026-10;3000;Avslutad
[TRANSAKTIONER]
Lön;2026-11-01;25000;Inkomst;Månadsavgifter
Lön;2026-11-03;-6500;Boende;Hyra
Lön;2026-11-05;-3000;Överföring;Till sparkontot
Spar;2026-11-05;3000;Överföring;Från lönekontot
Kort;2026-11-08;-1200;Mat;Storhandling
Kort;2026-11-20;200;Mat;Retur av varor
Lön;2026-11-22;-2300;Mat;Veckohandling
Kort;2026-11-30;-300;Hälsa;Apotek
```

Sparar man samma data blir filen version 2: första raden blir `HUSHALL;2`, och varje transaktion får ett sjätte fält, till exempel `Lön;2026-11-03;-6500;Boende;Hyra;rörlig`.

## Versionshistorik för filformatet

| Version | Datum | Ändring |
|---|---|---|
| 1 (`HUSHALL;1`) | 2026-11-22 (Lab 2) | Konton, budgetposter och transaktioner. Transaktioner har fem fält. |
| 2 (`HUSHALL;2`) | 2026-12-03 (ÄB1) | Transaktioner får ett sjätte fält, kostnadstyp (fast eller rörlig). |

- Filer i version 1 kan fortfarande öppnas. Alla transaktioner får då standardvärdet rörlig (AK10.3).
- Programmet sparar alltid i version 2.
- `data/hushallExempel.txt` är version 1, så att det finns en fil i version 1 att öppna (AK10.c).
