// Il controllo "Leggibilita dei colori" del tema copre 4 coppie; il testo attenuato (didascalie, segnaposto, etichette) e derivato dal tema ma non controllato.
import { temaPredefinito, validaTema, temaToCssVars, contrasto, contrasti } from '../../core/tema.js';
const t = temaPredefinito(); t.colori = { primario: '#1d4ed8', sfondo: '#ffffff', testo: '#595959', accento: '#0e7490' }; t.preset = 'personalizzato';
const v = validaTema(t); const css = temaToCssVars(t);
console.log('validaTema: ok=%s avvisi=%j', v.ok, v.avvisi);
console.log('coppie controllate:', contrasti(t).map((c) => `${c.nome} ${c.rapporto.toFixed(2)}`).join(' | '));
console.log('testo attenuato derivato %s su sfondo %s = %s:1 (minimo 4,5)', css['--tema-testo-attenuato'], css['--tema-sfondo'], contrasto(css['--tema-testo-attenuato'], css['--tema-sfondo']).toFixed(2));
console.log('testo attenuato su superficie %s = %s:1', css['--tema-superficie'], contrasto(css['--tema-testo-attenuato'], css['--tema-superficie']).toFixed(2));
console.log('bordo derivato %s su sfondo = %s:1 (componenti: servono 3:1)', css['--tema-bordo'], contrasto(css['--tema-bordo'], css['--tema-sfondo']).toFixed(2));
