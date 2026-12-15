// Fisarmonica: in modifica tutte le sezioni sono aperte (titolo + testo); l'apri/chiudi si prova nell'anteprima.
import { montaVociTitoloTesto } from './voci-titolo-testo.js';

export const monta = (ctx, b) => montaVociTitoloTesto(ctx, b, { classe: 'b-fisarmonica', nome: 'sezione', aggiungi: 'Aggiungi una sezione', segno: 'chev-down' });
