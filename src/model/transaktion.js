// Transaktion – K1, K10 (kostnadstyp). Konstruktorn kontrollerar fälten, så en Transaktion är alltid giltig.

import { ValideringsFel } from './fel.js';
import { kontrolleraKategori, tolkaHeltal } from './kategori.js';

// Kontrollerar att datum har formen ÅÅÅÅ-MM-DD (E-T3) och finns i kalendern (E-T4).
function kontrolleraDatum(datum) {
  const text = String(datum ?? '');
  const delar = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!delar) {
    throw new ValideringsFel(
      `Datumet "${text}" har fel format. Skriv datumet som ÅÅÅÅ-MM-DD, till exempel 2026-11-08.`
    );
  }
  const ar = Number(delar[1]);
  const manad = Number(delar[2]);
  const dag = Number(delar[3]);
  const d = new Date(Date.UTC(ar, manad - 1, dag));
  if (d.getUTCFullYear() !== ar || d.getUTCMonth() !== manad - 1 || d.getUTCDate() !== dag) {
    throw new ValideringsFel(
      `Datumet "${text}" finns inte. Kontrollera månad och dag, till exempel 2026-11-30.`
    );
  }
  return text;
}

// Kontrollerar att beloppet (tal eller text, tolkaHeltal) är ett heltal (E-T2) och inte 0 (E-T1, AK1.3).
// Returnerar beloppet som tal; felmeddelandet visar värdet som det skickades in.
function kontrolleraBelopp(belopp) {
  const tal = tolkaHeltal(belopp);
  if (!Number.isInteger(tal)) {
    throw new ValideringsFel(
      `Beloppet "${belopp ?? ''}" är inte ett belopp i hela kronor. Skriv bara siffror utan mellanslag, med minustecken för en utgift, till exempel -1200.`
    );
  }
  if (tal === 0) {
    throw new ValideringsFel(
      'Beloppet får inte vara 0. Skriv ett positivt belopp för en insättning eller ett negativt för en utgift, till exempel -1200.'
    );
  }
  return tal;
}

// Kontrollerar att kostnadstypen är "fast" eller "rörlig" utan hänsyn till skiftläge och omgivande
// blanksteg (ÄB1 c, beställarbeslut 10). Returnerar den med gemener; annars ValideringsFel (E-T8)
// med värdet som det skickades in.
export function kontrolleraKostnadstyp(varde) {
  const text = String(varde ?? '').trim().toLowerCase();
  if (text !== 'fast' && text !== 'rörlig') {
    throw new ValideringsFel(`Kostnadstypen "${varde ?? ''}" finns inte. Välj fast eller rörlig.`);
  }
  return text;
}

export class Transaktion {
  #datum;
  #belopp;
  #kategori;
  #beskrivning;
  #kostnadstyp;

  constructor(datum, belopp, kategori, beskrivning = '', kostnadstyp = 'rörlig') {
    this.#datum = kontrolleraDatum(datum);
    this.#belopp = kontrolleraBelopp(belopp);
    this.#kategori = kontrolleraKategori(kategori);
    this.#beskrivning = String(beskrivning ?? '');
    this.#kostnadstyp = kontrolleraKostnadstyp(kostnadstyp);
  }

  get datum() {
    return this.#datum;
  }

  get belopp() {
    return this.#belopp;
  }

  get kategori() {
    return this.#kategori;
  }

  get beskrivning() {
    return this.#beskrivning;
  }

  // "fast" eller "rörlig", med gemener.
  get kostnadstyp() {
    return this.#kostnadstyp;
  }
}
