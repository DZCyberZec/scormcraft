// Riga di comando sulla vista di un Course JSON importato (la logica sta in ux-builder-v2/core/importato.js).
//
//   node vista.mjs vista   <course.json> [origine.json]           -> vista (JSON) su stdout
//   node vista.mjs esempio <course.json>                          -> modifiche di prova (JSON) su stdout
//   node vista.mjs applica <course.json> <modifiche.json> <uscita.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { applica, scriviPezzo, valore, vista } from '../../ux-builder-v2/core/importato.js';

export * from '../../ux-builder-v2/core/importato.js';

// Le due modifiche di prova: il testo della prima voce modificabile di un'interazione e la risposta corretta del primo quiz.
export function esempio(corso) {
  const pagine = vista(corso).lezioni.flatMap((l) => l.pagine);
  const out = [];
  for (const b of pagine.filter((p) => p.tipo === 'voci').flatMap((p) => p.voci.flatMap((v) => v.blocchi))) {
    const p = (b.parti ?? []).find((x) => x.frammenti && !x.eco);
    if (!p) continue;
    const prima = valore(corso, b.id, b.campo);
    out.push({ id: b.id, campo: b.campo, prima, dopo: scriviPezzo(prima, p.k, [...p.frammenti, { t: ' [modificato]' }]) });
    break;
  }
  const quiz = pagine.find((p) => p.tipo === 'quiz' && !p.multipla);
  if (quiz) {
    const giusta = quiz.risposte.find((r) => valore(corso, r.id, 'correct'));
    const altra = quiz.risposte.find((r) => r !== giusta);
    out.push({ id: giusta.id, campo: 'correct', prima: true, dopo: false }, { id: altra.id, campo: 'correct', prima: false, dopo: true });
  }
  return out;
}

const [cmd, a, b, c] = process.argv.slice(2);
const leggi = (p) => JSON.parse(readFileSync(p, 'utf8'));
if (!process.argv[1] || import.meta.url !== pathToFileURL(process.argv[1]).href) { /* importato: niente riga di comando */ }
else if (cmd === 'vista') console.log(JSON.stringify(vista(leggi(a), b ? leggi(b) : []), null, 2));
else if (cmd === 'esempio') console.log(JSON.stringify(esempio(leggi(a)), null, 2));
else if (cmd === 'applica') writeFileSync(c, JSON.stringify(applica(leggi(a), leggi(b)), null, 2));
else { console.error('uso: vista|esempio <course.json>  |  applica <course.json> <modifiche.json> <uscita.json>'); process.exit(2); }
