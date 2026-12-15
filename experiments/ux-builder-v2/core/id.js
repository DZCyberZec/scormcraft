// Generatore di id: prefisso + sale di sessione + contatore. Unici (anche tra sessioni) e mai riassegnati.
let contatore = 0;
let sale = Math.random().toString(36).slice(2, 6);

export function nuovoId(prefisso = 'x') {
  contatore += 1;
  return `${prefisso}-${sale}${contatore.toString(36)}`;
}

// Solo per test deterministici.
export function impostaSaleId(nuovoSale) {
  sale = nuovoSale;
  contatore = 0;
}
