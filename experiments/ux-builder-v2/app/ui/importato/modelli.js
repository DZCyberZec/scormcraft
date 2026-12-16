// «Usa un modello» nel corso importato: gli stessi modelli del builder (core/modelli.js), aggiunti in pagine nuove.
import { h } from '../dom.js';
import { apriDialogo } from '../dialogo.js';
import { miniatura } from '../miniature.js';
import { MODELLI, creaBlocchiModello } from '../../../core/modelli.js';

const SEGNAPOSTO = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#e5ecf3"/><path d="M180 260l90-110 60 70 50-50 80 90z" fill="#9fb0c3"/><circle cx="420" cy="110" r="32" fill="#9fb0c3"/></svg>';

// Un blocco del builder -> quello che capisce l'operazione `modello` del ponte.
function voce(b, src) {
  if (b.tipo === 'titolo') return { tipo: 'titolo', testo: b.testo, livello: String(b.livello) };
  if (b.tipo === 'paragrafo') return { tipo: 'paragrafo', testo: b.testo };
  if (b.tipo === 'elenco') return { tipo: 'elenco', testo: b.voci.map((v) => v.testo).join('\n'), elenco: b.stile };
  if (b.tipo === 'avviso') return { tipo: 'avviso', testo: `${b.titolo}\n${b.testo}`, variante: b.variante };
  if (b.tipo === 'separatore') return { tipo: 'separatore' };
  if (b.tipo === 'immagine') return { tipo: 'immagine', src, alt: b.alt };
  if (b.tipo === 'immagine-testo') return { tipo: 'immagine-testo', src, alt: b.alt, testo: `${b.titolo}\n${b.testo}`, posizione: b.posizione };
  if (b.tipo === 'schede' || b.tipo === 'fisarmonica') return { tipo: b.tipo, voci: b.voci.map((v) => [v.titolo, v.testo]) };
  if (b.tipo === 'flashcard') return { tipo: 'flashcard', voci: b.voci.map((v) => [v.fronte, v.retro]) };
  if (b.tipo === 'quiz') return { tipo: 'quiz', testo: b.domanda, voci: b.voci.map((v) => [v.testo, v.corretta ? 'si' : 'no']), spiegazione: b.spiegazione };
  return null; // il video ha bisogno di un file: si aggiunge a mano
}

export function apriModelli({ pagina, caricaFile, opera, errore, annuncia }) {
  const corpo = h('div', { classe: 'galleria-corpo' });
  const { chiudi } = apriDialogo({ titolo: 'Usa un modello', corpo, classe: 'dialogo-modelli' });
  async function applica(m) {
    chiudi();
    try {
      const blocchi = creaBlocchiModello(m.id);
      const src = blocchi.some((b) => b.tipo.startsWith('immagine'))
        ? await caricaFile(new File([SEGNAPOSTO], 'segnaposto.svg', { type: 'image/svg+xml' }), 'image') : null;
      await opera([{ op: 'modello', pagina, blocchi: JSON.stringify(blocchi.map((b) => voce(b, src)).filter(Boolean)) }]);
      if (blocchi.some((b) => b.tipo === 'video')) annuncia('Il modello ha un video: aggiungilo con «+» scegliendo il file.', { durata: 12000 });
    } catch (e) { errore(e.message); }
  }
  corpo.append(
    h('p', { classe: 'dialogo-nota' }, 'Il modello va in pagine nuove, in fondo alla lezione: ogni testo è un esempio da riscrivere. Si toglie con Annulla.'),
    h('div', { classe: 'modelli-lista' }, MODELLI.map((m) => h('button', { type: 'button', classe: 'modello', dati: { modello: m.id }, onClick: () => applica(m) },
      h('span', { classe: 'modello-anteprima', 'aria-hidden': 'true' }, m.tipi.map((t) => h('span', { classe: 'modello-mini' }, miniatura(t)))),
      h('strong', null, m.nome), h('span', { classe: 'modello-testo' }, m.descrizione)))));
}
