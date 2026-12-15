import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await b.clicSel('.porta.principale'); await attesa(250);
await b.clicSel('.tessera[data-tipo="titolo"]'); await attesa(250);
await b.scrivi('Benvenuti');
for (const t of ['paragrafo','immagine','immagine-testo','video','avviso','elenco','schede','fisarmonica','flashcard','quiz','separatore']) {
  const n = (await tipi(b)).length;
  await inserisci(b, t, n - 1);
  console.log(t, JSON.stringify(await tipi(b)));
}
console.log(JSON.stringify(await blocchi(b)).slice(0, 3000));
await b.shot('a1-12-blocchi.png');
console.log(b.log.join('\n'));
b.chiudi();
