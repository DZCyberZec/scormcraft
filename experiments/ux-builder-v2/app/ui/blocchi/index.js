// Registro dei componenti di modifica: un modulo per tipo di blocco.
// Contratto: monta(ctx, blocco) -> { el, aggiorna(blocco, info) } con info = { selezionato, voceId, tema, indice, totale }.
// `aggiorna` e chiamato solo se il blocco (riferimento), la selezione o il tema sono cambiati: deve toccare il DOM solo dove serve.
import { monta as titolo } from './titolo.js';
import { monta as paragrafo } from './paragrafo.js';
import { monta as immagine } from './immagine.js';
import { monta as immagineTesto } from './immagine-testo.js';
import { monta as video } from './video.js';
import { monta as avviso } from './avviso.js';
import { monta as elenco } from './elenco.js';
import { monta as schede } from './schede.js';
import { monta as fisarmonica } from './fisarmonica.js';
import { monta as flashcard } from './flashcard.js';
import { monta as quiz } from './quiz.js';
import { monta as separatore } from './separatore.js';

export const COMPONENTI = Object.freeze({
  titolo, paragrafo, immagine, 'immagine-testo': immagineTesto, video, avviso, elenco, schede, fisarmonica, flashcard, quiz, separatore,
});
