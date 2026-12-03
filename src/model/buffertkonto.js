// Buffertkonto – K3, K10 (ÄB1 a). Saldot får inte bli negativt och kontot tillåter högst två uttag
// (negativa belopp) per kalendermånad; räntan är 0,2 % per månad på lägsta saldot.

import { Konto } from './konto.js';
import { RegelFel } from './fel.js';

export class Buffertkonto extends Konto {
  static #MAX_UTTAG_PER_MANAD = 2;

  // Saldot prövas alltid. Om t anges och är ett uttag räknas kontots uttag i t:s kalendermånad,
  // utom transaktion nr ersattNr (räknat från 1) som t ersätter (beställarbeslut 7). Är de redan två
  // kastas RegelFel (E-K9). Utan t (Kontotyper.skapa, Hushall.andraKonto) prövas bara saldot.
  tillaten(belopp, nyttSaldo, t, ersattNr) {
    if (nyttSaldo < 0) {
      return false;
    }
    if (t && t.belopp < 0) {
      const manad = t.datum.slice(0, 7);
      const uttag = this.hamtaTransaktioner().filter(
        (befintlig, i) => i + 1 !== ersattNr && befintlig.belopp < 0 && befintlig.datum.slice(0, 7) === manad
      ).length;
      if (uttag >= Buffertkonto.#MAX_UTTAG_PER_MANAD) {
        throw new RegelFel(
          `Transaktionen nekas: den skulle bli det tredje uttaget på kontot "${this.namn}" i ${manad}. Kontotypen Buffertkonto tillåter högst två uttag (negativa belopp) per kalendermånad. Ange ett datum i en annan månad, eller gör uttaget från ett annat konto.`
        );
      }
    }
    return true;
  }

  rantesats() {
    return 0.002;
  }

  kontotyp() {
    return 'Buffertkonto';
  }
}
