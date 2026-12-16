// Schede: in modifica le schede sono una sotto l'altra con il loro numero; le linguette si vedono nell'anteprima.
import { montaVociTitoloTesto } from './voci-titolo-testo.js';

export const monta = (ctx, b) => montaVociTitoloTesto(ctx, b, { classe: 'b-schede', nome: 'scheda', aggiungi: 'Aggiungi una scheda' });
