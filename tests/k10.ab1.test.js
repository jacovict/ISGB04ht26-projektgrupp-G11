// Tester för K10 ändringsbegäran ÄB1 (AK10.a–AK10.c) och beställarbeslut 7–10,
// testfall T47–T60 i docs/testprotokoll.docx. T42, T43 och T61 är manuella och kodas inte.
// Sammanställningen läses som { rader, fasta, rorliga } (design.md 1.8 avsnitt 4 och 5).
// Raderna jämförs som objekt { kategori, budget, utfall, avvikelse, andel }. "–" är tankstreck (U+2013).
// Transaktionens kostnadstyp läses med gettern kostnadstyp ("fast" eller "rörlig", gemener).
// Felen kontrolleras med felklassen, inte texten: RegelFel (E-K9, E-T6) och ValideringsFel (E-T8).
//
// Modulerna importeras som namespace så att filen går att ladda även innan implementationen finns;
// då blir varje test rött för sig i stället för att hela filen kraschar vid inläsning.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as hushallModul from '../src/model/hushall.js';
import * as kontotyperModul from '../src/model/kontotyper.js';
import * as felModul from '../src/model/fel.js';
import * as filformatModul from '../src/storage/filformat.js';
import * as sammanstallningModul from '../src/logic/manadssammanstallning.js';

const { Hushall } = hushallModul;
const { Kontotyper } = kontotyperModul;
const { lasHushall, skrivHushall } = filformatModul;
const { manadssammanstallning } = sammanstallningModul;

const STRECK = '–';

// Räkneexemplet i filformatet version 1 (design.md avsnitt 6), kopierat från tests/k5.filformat.test.js.
const EXEMPEL = [
  'HUSHALL;1',
  '[KONTON]',
  'Lön;Lönekonto;12000',
  'Spar;Sparkonto;20000',
  'Kort;Kreditkort;0',
  '[BUDGETPOSTER]',
  'Boende;2026-11;6500;Aktiv',
  'Mat;2026-11;3000;Aktiv',
  'Nöje;2026-11;500;Aktiv',
  'Hälsa;2026-11;600;Planerad',
  'Mat;2026-10;3000;Avslutad',
  '[TRANSAKTIONER]',
  'Lön;2026-11-01;25000;Inkomst;Månadsavgifter',
  'Lön;2026-11-03;-6500;Boende;Hyra',
  'Lön;2026-11-05;-3000;Överföring;Till sparkontot',
  'Spar;2026-11-05;3000;Överföring;Från lönekontot',
  'Kort;2026-11-08;-1200;Mat;Storhandling',
  'Kort;2026-11-20;200;Mat;Retur av varor',
  'Lön;2026-11-22;-2300;Mat;Veckohandling',
  'Kort;2026-11-30;-300;Hälsa;Apotek',
].join('\n');

// Direktivets facit för räkneexemplet i 2026-11 (AK4.1), sorterat enligt ÄB1 (AK10.b), samma som i T19.
const FACIT = [
  { kategori: 'Mat', budget: 3000, utfall: 3300, avvikelse: 300, andel: '110,0 %' },
  { kategori: 'Boende', budget: 6500, utfall: 6500, avvikelse: 0, andel: '100,0 %' },
  { kategori: 'Nöje', budget: 500, utfall: 0, avvikelse: -500, andel: '0,0 %' },
  { kategori: 'Hälsa', budget: STRECK, utfall: 300, avvikelse: 300, andel: STRECK },
];

// Skapar ett konto av kontotypen typ via singletonen Kontotyper (K3).
function skapaKonto(typ, namn, ingaendeSaldo) {
  return Kontotyper.hamta().skapa(typ, namn, ingaendeSaldo);
}

// Bygger räkneexemplet med de riktiga kontotyperna, på samma sätt som i tests/k4.sammanstallning.test.js.
function byggRakneexemplet() {
  const hushall = new Hushall();

  hushall.laggTillKonto(skapaKonto('Lönekonto', 'Lön', 12000));
  hushall.laggTillKonto(skapaKonto('Sparkonto', 'Spar', 20000));
  hushall.laggTillKonto(skapaKonto('Kreditkort', 'Kort', 0));

  hushall.skapaBudgetpost('Boende', '2026-11', 6500).aktiveraBudgetpost();
  hushall.skapaBudgetpost('Mat', '2026-11', 3000).aktiveraBudgetpost();
  hushall.skapaBudgetpost('Nöje', '2026-11', 500).aktiveraBudgetpost();
  hushall.skapaBudgetpost('Hälsa', '2026-11', 600);
  const matOktober = hushall.skapaBudgetpost('Mat', '2026-10', 3000);
  matOktober.aktiveraBudgetpost();
  matOktober.avslutaBudgetpost();

  hushall.registreraTransaktion('Lön', '2026-11-01', 'Inkomst', 25000, 'Månadsavgifter');
  hushall.registreraTransaktion('Lön', '2026-11-03', 'Boende', -6500, 'Hyra');
  hushall.registreraTransaktion('Lön', '2026-11-05', 'Överföring', -3000, 'Till sparkontot');
  hushall.registreraTransaktion('Spar', '2026-11-05', 'Överföring', 3000, 'Från lönekontot');
  hushall.registreraTransaktion('Kort', '2026-11-08', 'Mat', -1200, 'Storhandling');
  hushall.registreraTransaktion('Kort', '2026-11-20', 'Mat', 200, 'Retur av varor');
  hushall.registreraTransaktion('Lön', '2026-11-22', 'Mat', -2300, 'Veckohandling');
  hushall.registreraTransaktion('Kort', '2026-11-30', 'Hälsa', -300, 'Apotek');

  return hushall;
}

// Nytt hushåll med kontot Buffert (Buffertkonto, ingående saldo 5000).
function byggBuffert() {
  const hushall = new Hushall();
  hushall.laggTillKonto(skapaKonto('Buffertkonto', 'Buffert', 5000));
  return hushall;
}

// Buffert som efter T47: ÄB1 nr 9, 10 och 12 är registrerade (nr 11 nekades). Saldo 5000.
function byggBuffertEfterT47() {
  const hushall = byggBuffert();
  hushall.registreraTransaktion('Buffert', '2026-12-02', 'Hälsa', -1000, 'ÄB1 nr 9');
  hushall.registreraTransaktion('Buffert', '2026-12-10', 'Nöje', -500, 'ÄB1 nr 10');
  hushall.registreraTransaktion('Buffert', '2026-12-20', 'Överföring', 1500, 'ÄB1 nr 12');
  return hushall;
}

// Transaktion nr (räknat från 1) på kontot.
function transaktion(hushall, kontonamn, nr) {
  return hushall.hittaKonto(kontonamn).hamtaTransaktioner()[nr - 1];
}

// Kontrollerar att fn kastar felklassen med namnet klassnamn i src/model/fel.js.
function forvantaFel(fn, klassnamn) {
  const felklass = felModul[klassnamn];
  assert.ok(felklass, `${klassnamn} saknas i src/model/fel.js`);
  assert.throws(fn, felklass);
}

test('AK10.a T47: buffertkonto nekar tredje uttaget', () => {
  const hushall = byggBuffert();
  const buffert = hushall.hittaKonto('Buffert');

  hushall.registreraTransaktion('Buffert', '2026-12-02', 'Hälsa', -1000, 'ÄB1 nr 9');
  assert.equal(buffert.saldo(), 4000);

  hushall.registreraTransaktion('Buffert', '2026-12-10', 'Nöje', -500, 'ÄB1 nr 10');
  assert.equal(buffert.saldo(), 3500);

  forvantaFel(
    () => hushall.registreraTransaktion('Buffert', '2026-12-15', 'Mat', -200, 'ÄB1 nr 11'),
    'RegelFel'
  );
  assert.equal(buffert.hamtaTransaktioner().length, 2);
  assert.equal(buffert.saldo(), 3500);

  hushall.registreraTransaktion('Buffert', '2026-12-20', 'Överföring', 1500, 'ÄB1 nr 12');
  assert.equal(buffert.saldo(), 5000);
  assert.equal(buffert.hamtaTransaktioner().length, 3);
});

test('AK10.a T48: ränta buffertkonto december = 7', () => {
  const hushall = byggBuffertEfterT47();
  const buffert = hushall.hittaKonto('Buffert');

  const ranta = hushall.beraknaRanta('Buffert', '2026-12');

  assert.ok(ranta, 'beraknaRanta ska returnera en transaktion');
  assert.equal(ranta.belopp, 7);
  assert.equal(ranta.kategori, 'Ränta');
  assert.equal(ranta.datum, '2026-12-31');
  assert.equal(buffert.hamtaTransaktioner().length, 4);
  assert.equal(buffert.saldo(), 5007);
});

test('AK10.a T49: buffertkontots saldo får inte understiga 0', () => {
  const hushall = byggBuffert();
  const buffert = hushall.hittaKonto('Buffert');

  forvantaFel(() => hushall.registreraTransaktion('Buffert', '2026-12-05', 'Mat', -5001, 'Test'), 'RegelFel');
  assert.equal(buffert.hamtaTransaktioner().length, 0);
  assert.equal(buffert.saldo(), 5000);

  hushall.registreraTransaktion('Buffert', '2026-12-06', 'Mat', -5000, 'Test');
  assert.equal(buffert.saldo(), 0);

  hushall.registreraTransaktion('Buffert', '2026-12-07', 'Inkomst', 100, 'Test');
  hushall.registreraTransaktion('Buffert', '2026-12-08', 'Mat', -100, 'Test');
  assert.equal(buffert.hamtaTransaktioner().length, 3);
  assert.equal(buffert.saldo(), 0);
});

test('Beslut7 T50: insättning ändrad till tredje uttag nekas', () => {
  const hushall = byggBuffertEfterT47();
  const buffert = hushall.hittaKonto('Buffert');

  forvantaFel(
    () => hushall.andraTransaktion('Buffert', 3, '2026-12-20', 'Överföring', -1500, 'ÄB1 nr 12'),
    'RegelFel'
  );

  const nr3 = transaktion(hushall, 'Buffert', 3);
  assert.equal(nr3.datum, '2026-12-20');
  assert.equal(nr3.belopp, 1500);
  assert.equal(nr3.kategori, 'Överföring');
  assert.equal(buffert.hamtaTransaktioner().length, 3);
  assert.equal(buffert.saldo(), 5000);
});

test('Beslut7 T51: uttag flyttat till månad med två uttag nekas', () => {
  const hushall = byggBuffertEfterT47();
  const buffert = hushall.hittaKonto('Buffert');

  hushall.registreraTransaktion('Buffert', '2027-01-10', 'Mat', -100, 'Januari');
  assert.equal(buffert.saldo(), 4900);

  forvantaFel(
    () => hushall.andraTransaktion('Buffert', 4, '2026-12-25', 'Mat', -100, 'Januari'),
    'RegelFel'
  );

  assert.equal(transaktion(hushall, 'Buffert', 4).datum, '2027-01-10');
  assert.equal(buffert.hamtaTransaktioner().length, 4);
  assert.equal(buffert.saldo(), 4900);
});

test('Beslut7 T52: uttag med nytt belopp i samma månad godtas', () => {
  const hushall = byggBuffertEfterT47();
  const buffert = hushall.hittaKonto('Buffert');

  assert.doesNotThrow(() => {
    hushall.andraTransaktion('Buffert', 2, '2026-12-10', 'Nöje', -600, 'ÄB1 nr 10');
  });

  assert.equal(transaktion(hushall, 'Buffert', 2).belopp, -600);
  assert.equal(buffert.hamtaTransaktioner().length, 3);
  assert.equal(buffert.saldo(), 4900);
});

test('AK10.b T53: lika andel sorteras på utfall och budget 0 hamnar bland utan budget', () => {
  const hushall = byggRakneexemplet();

  hushall.skapaBudgetpost('Mat', '2026-12', 1000).aktiveraBudgetpost();
  hushall.skapaBudgetpost('Nöje', '2026-12', 500).aktiveraBudgetpost();
  hushall.skapaBudgetpost('Kläder', '2026-12', 0).aktiveraBudgetpost();

  hushall.registreraTransaktion('Kort', '2026-12-05', 'Nöje', -250, 'Test');
  hushall.registreraTransaktion('Kort', '2026-12-05', 'Kläder', -100, 'Test');
  hushall.registreraTransaktion('Kort', '2026-12-05', 'Hälsa', -300, 'Test');
  hushall.registreraTransaktion('Kort', '2026-12-05', 'Mat', -500, 'Test');

  assert.deepStrictEqual(manadssammanstallning(hushall, '2026-12'), {
    rader: [
      { kategori: 'Mat', budget: 1000, utfall: 500, avvikelse: -500, andel: '50,0 %' },
      { kategori: 'Nöje', budget: 500, utfall: 250, avvikelse: -250, andel: '50,0 %' },
      { kategori: 'Hälsa', budget: STRECK, utfall: 300, avvikelse: 300, andel: STRECK },
      { kategori: 'Kläder', budget: 0, utfall: 100, avvikelse: 100, andel: STRECK },
    ],
    fasta: 0,
    rorliga: 1150,
  });
});

test('AK10.c T54: fil i version 1 öppnas med kostnadstyp rörlig', () => {
  let hushall;
  assert.doesNotThrow(() => {
    hushall = lasHushall(EXEMPEL);
  });

  assert.equal(hushall.hamtaKonton().length, 3);
  assert.equal(hushall.hamtaBudgetposter().length, 5);
  const transaktioner = hushall.hamtaKonton().flatMap((k) => k.hamtaTransaktioner());
  assert.equal(transaktioner.length, 8);
  for (const t of transaktioner) {
    assert.equal(t.kostnadstyp, 'rörlig', `${t.datum} ${t.kategori} ska ha kostnadstyp rörlig`);
  }

  assert.deepStrictEqual(manadssammanstallning(hushall, '2026-11'), {
    rader: FACIT,
    fasta: 0,
    rorliga: 10100,
  });
});

test('AK10.c T55: hyran fast ger 6 500 och 3 600 kr, även efter rundresa', () => {
  const hushall = byggRakneexemplet();
  hushall.andraTransaktion('Lön', 2, '2026-11-03', 'Boende', -6500, 'Hyra', 'fast');

  const forvantat = { rader: FACIT, fasta: 6500, rorliga: 3600 };
  assert.deepStrictEqual(manadssammanstallning(hushall, '2026-11'), forvantat);

  const text = skrivHushall(hushall);
  const rader = text.split(/\r?\n/);
  assert.equal(rader[0], 'HUSHALL;2');
  const hyran = rader.find((r) => r.startsWith('Lön;2026-11-03;-6500;Boende;Hyra'));
  assert.ok(hyran, 'raden för hyran saknas i filen');
  assert.ok(hyran.endsWith(';fast'), `raden "${hyran}" ska sluta med ";fast"`);

  const b = lasHushall(text);
  assert.deepStrictEqual(manadssammanstallning(b, '2026-11'), forvantat);
});

test('Beslut9 T56: retur minskar summan för sin kostnadstyp', () => {
  const hushall = byggRakneexemplet();

  hushall.registreraTransaktion('Kort', '2026-12-05', 'Mat', -1000, 'Test', 'fast');
  hushall.registreraTransaktion('Kort', '2026-12-05', 'Mat', 200, 'Retur', 'fast');
  hushall.registreraTransaktion('Kort', '2026-12-05', 'Nöje', -300, 'Test', 'rörlig');

  assert.deepStrictEqual(manadssammanstallning(hushall, '2026-12'), {
    rader: [
      { kategori: 'Mat', budget: STRECK, utfall: 800, avvikelse: 800, andel: STRECK },
      { kategori: 'Nöje', budget: STRECK, utfall: 300, avvikelse: 300, andel: STRECK },
    ],
    fasta: 800,
    rorliga: 300,
  });
});

test('Beslut9 T57: fast inkomst räknas inte i summaraderna', () => {
  const hushall = byggRakneexemplet();

  hushall.registreraTransaktion('Lön', '2026-12-25', 'Inkomst', 25000, 'Test', 'fast');
  hushall.registreraTransaktion('Lön', '2026-12-25', 'Mat', -400, 'Test', 'fast');

  assert.deepStrictEqual(manadssammanstallning(hushall, '2026-12'), {
    rader: [{ kategori: 'Mat', budget: STRECK, utfall: 400, avvikelse: 400, andel: STRECK }],
    fasta: 400,
    rorliga: 0,
  });
});

test('Beslut10 T58: registrering utan kostnadstyp ger rörlig', () => {
  const hushall = byggRakneexemplet();

  hushall.registreraTransaktion('Kort', '2026-12-05', 'Mat', -100, 'Utan typ');
  hushall.registreraTransaktion('Kort', '2026-12-06', 'Mat', -100, 'Med typ', 'Fast');

  assert.equal(transaktion(hushall, 'Kort', 4).kostnadstyp, 'rörlig');
  assert.equal(transaktion(hushall, 'Kort', 5).kostnadstyp, 'fast');
});

test('Beslut10 T59: ändring utan kostnadstyp behåller den befintliga', () => {
  const hushall = byggRakneexemplet();

  hushall.andraTransaktion('Lön', 2, '2026-11-03', 'Boende', -6500, 'Hyra', 'fast');
  hushall.andraTransaktion('Lön', 2, '2026-11-03', 'Boende', -6600, 'Hyra');

  const hyran = transaktion(hushall, 'Lön', 2);
  assert.equal(hyran.belopp, -6600);
  assert.equal(hyran.kostnadstyp, 'fast');
});

test('Beslut10 T60: ogiltig kostnadstyp ger fel och inget ändras', () => {
  const hushall = byggRakneexemplet();

  forvantaFel(
    () => hushall.registreraTransaktion('Kort', '2026-12-05', 'Mat', -100, 'Test', 'halvfast'),
    'ValideringsFel'
  );
  forvantaFel(
    () => hushall.andraTransaktion('Lön', 2, '2026-11-03', 'Boende', -6600, 'Hyra', 'halvfast'),
    'ValideringsFel'
  );

  const kort = hushall.hittaKonto('Kort');
  assert.equal(kort.hamtaTransaktioner().length, 3);
  assert.equal(kort.saldo(), -1300);

  const hyran = transaktion(hushall, 'Lön', 2);
  assert.equal(hyran.belopp, -6500);
  assert.equal(hyran.kostnadstyp, 'rörlig');
  assert.equal(hushall.hittaKonto('Lön').saldo(), 25200);
});
