// Monta l'interfaccia: UN solo builder (creaBuilder), moduli di interfaccia, sottoscrizione unica.
// Per i test (non per l'interfaccia) espone `window.__builder`:
//   __builder.creaBuilder   funzione del nucleo, per provare scenari a parte
//   __builder.bu            il builder in uso (tutti i comandi del nucleo)
//   __builder.stato()       copia di sola lettura: { vista, lezione, blocchi, selezione }
// Parametri dell'indirizzo: ?demo carica il corso di esempio del nucleo; ?pannello apre il pannello proprieta.
import { creaBuilder } from '../core/stato.js';
import { corsoDemo } from '../core/demo-dati.js';
import { trovaLezione } from '../core/contenuti.js';
import { h } from './ui/dom.js';
import { creaAvvisi } from './ui/avvisi.js';
import { creaMenuAzioni } from './ui/menu-azioni.js';
import { montaIntestazione } from './ui/intestazione.js';
import { montaSalvataggio } from './ui/salvataggio-locale.js';
import { montaNavigazione } from './ui/navigazione.js';
import { montaPagina } from './ui/pagina.js';
import { montaAnteprima } from './ui/anteprima.js';
import { montaPannello } from './ui/pannello-proprieta.js';
import * as libreria from './ui/libreria.js';
import * as galleria from './ui/galleria-modelli.js';
import * as slash from './ui/comando-slash.js';
import * as formattazione from './ui/barra-formattazione.js';
import * as trascinamento from './ui/trascinamento.js';
import * as tastiera from './ui/tastiera.js';

const params = new URLSearchParams(location.search);
// finestraMs: digitando, una pausa di 1,5 s chiude il passo; durataMaxMs: anche scrivendo di continuo il passo si chiude dopo 4 s dal primo tasto
// (un Ctrl+Z toglie l'ultimo pezzo scritto, non l'intero paragrafo).
const bu = creaBuilder({ finestraMs: 1500, durataMaxMs: 4000, ...(params.has('demo') && { corso: corsoDemo() }) });
if (!params.has('pannello')) bu.impostaUi('pannelloProprieta', false); // primo accesso: foglio e indice, nient'altro

// --- scheletro ---
const barra = h('header', { classe: 'barra' });
const indice = h('aside', { classe: 'indice', 'aria-label': 'Indice del corso' });
const areaModifica = h('div', { classe: 'area-modifica' });
const areaAnteprima = h('div', { classe: 'area-anteprima', hidden: true });
const scorri = h('div', { classe: 'tavolo-scroll' }, areaModifica, areaAnteprima);
const tavolo = h('main', { classe: 'tavolo', id: 'contenuto' }, scorri);
const pannelloEl = h('aside', { classe: 'pannello', 'aria-label': 'Proprietà' });
const appEl = h('div', { classe: 'app' }, barra, indice, tavolo, pannelloEl);
document.body.append(h('a', { classe: 'salta', href: '#contenuto' }, 'Vai al contenuto'), appEl);
indice.addEventListener('click', (e) => { if (e.target.closest('.lezione-voce')) ctx.indice.chiudi(); }); // sotto i 900 px l'indice e un cassetto: si chiude scegliendo una lezione

// --- contesto condiviso dai moduli ---
// Dopo "Annulla" o "Chiudi" il pulsante sparisce: il fuoco va al blocco scelto (o al titolo), non sul corpo della pagina.
// I messaggi stanno in basso a sinistra (sopra i comandi dell'indice), fuori dal foglio: non coprono mai il '+' ne i comandi dei blocchi.
const avvisi = creaAvvisi(document.body, { rifocalizza: () => { const id = bu.leggi().selezione.bloccoId; if (id && pagina.bloccoEl(id)) pagina.bloccoEl(id).focus(); else pagina.focalizzaTitolo(); } });
const cron = () => bu.leggi().cronologia.passoId;
// Messaggio con "Annulla": vale solo per l'azione annunciata. Se nel frattempo e successo altro (si e scritto, spostato...)
// il messaggio si chiude da solo e l'Annulla non tocca nulla: Ctrl+Z e i pulsanti della barra restano per tornare indietro.
let marca = null;
bu.sottoscrivi(() => { if (marca !== null && cron() !== marca) { marca = null; avvisi.chiudi(); } });
const eventi = new EventTarget();
const ctx = {
  bu, eventi,
  menu: creaMenuAzioni(), // menu delle azioni ("...") condiviso da indice e voci dei blocchi
  annuncia(testo, opz = {}) {
    const a = opz.azione;
    marca = a?.etichetta === 'Annulla' ? cron() : null;
    const m = marca;
    avvisi.annuncia(testo, !a ? opz : { ...opz, azione: { ...a, fai: () => { marca = null; if (cron() === m || m === null) a.fai(); else avvisi.annuncia('Non si può più annullare da qui: nel frattempo è cambiato altro. Usa Annulla nella barra in alto.'); } } });
  },
  emetti: (nome, detail) => eventi.dispatchEvent(new CustomEvent(nome, { detail })),
  // Mostra errori e avvisi dell'esito di un comando del nucleo; con { annulla:true } e un avviso offre "Annulla".
  esito(r, { annulla = false } = {}) {
    if (!r.ok) ctx.annuncia(r.errore, { tipo: 'errore' });
    else if (r.avviso) ctx.annuncia(r.avviso, annulla ? { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } } : {});
    else if (r.cambiato === false) ctx.annuncia('Nessun cambiamento: era già così.');
    return r;
  },
  annulla() { const r = bu.annulla(); ctx.annuncia(r.ok ? `Annullato: ${r.etichetta}` : 'Niente da annullare.'); ctx.dopoCronologia(); return r; },
  ripristina() { const r = bu.ripristina(); ctx.annuncia(r.ok ? `Ripristinato: ${r.etichetta}` : 'Niente da ripristinare.'); ctx.dopoCronologia(); return r; },
  // Annulla/Ripristina possono togliere dalla pagina l'elemento col fuoco (o la riga di un menu aperto): menu chiuso e fuoco su un posto sensato, mai su <body>.
  dopoCronologia() {
    ctx.menu.chiudi();
    if (document.activeElement !== document.body) return;
    const l = trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId)?.lezione, sel = bu.leggi().selezione.bloccoId;
    if (sel) ctx.focalizzaBlocco(sel); else if (l && !l.blocchi.length) ctx.focalizzaInvito();
  },
  eliminaBlocco(id) {
    const prima = trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId).lezione.blocchi;
    const r = ctx.esito(bu.eliminaBlocco(id));
    if (!r.ok) return r;
    ctx.annuncia('Blocco eliminato.', { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } });
    const vicino = bu.leggi().selezione.bloccoId;
    if (vicino) ctx.focalizzaBlocco(vicino); else if (prima.length === 1) ctx.focalizzaInvito();
    return r;
  },
  focalizzaBlocco: (id, o) => pagina.focalizzaBlocco(id, o),
  bloccoEl: (id) => pagina.bloccoEl(id),
  focalizzaCornice: (id) => pagina.bloccoEl(id)?.focus(),
  focalizzaTitolo: () => pagina.focalizzaTitolo(),
  focalizzaInvito: () => pagina.focalizzaInvito(),
};

const intestazione = montaIntestazione(ctx, barra);
montaSalvataggio(ctx, barra, { attivo: !params.has('demo') && !params.has('senzasalvataggio') }); // ripristina il lavoro salvato PRIMA che gli altri moduli disegnino
const navigazione = montaNavigazione(ctx, indice);
ctx.indice = navigazione.cassetto; // apri()/chiudi()/aperto(): i moduli non toccano piu la classe di .app
const pagina = montaPagina(ctx, areaModifica);
const anteprima = montaAnteprima(ctx, areaAnteprima);
const pannello = montaPannello(ctx, pannelloEl);
[libreria, galleria, slash, formattazione, trascinamento, tastiera].forEach((m) => m.collega(ctx));

let lezioneVista = null;
function aggiorna(vista) {
  const anteprimaOn = vista.ui.modalita === 'anteprima';
  areaModifica.hidden = anteprimaOn; areaAnteprima.hidden = !anteprimaOn;
  document.body.dataset.modalita = vista.ui.modalita;
  pannelloEl.hidden = anteprimaOn;
  pannelloEl.classList.toggle('chiuso', !vista.ui.pannelloProprieta);
  [intestazione, navigazione, pagina, anteprima, pannello].forEach((m) => m.aggiorna(vista));
  if (vista.selezione.lezioneId !== lezioneVista) { lezioneVista = vista.selezione.lezioneId; scorri.scrollTop = 0; }
}
bu.sottoscrivi(aggiorna);
aggiorna(bu.leggi());
// Primo accesso a una pagina vuota: il fuoco parte dal titolo, con il nome provvisorio selezionato: scrivere lo sostituisce (0 clic, 0 Tab).
if (document.activeElement === document.body && !trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId)?.lezione.blocchi.length) { pagina.focalizzaTitolo(); getSelection().selectAllChildren(document.activeElement); }
tavolo.addEventListener('click', (e) => { if (e.target === tavolo || e.target === scorri || e.target === areaModifica) bu.deseleziona(); });

window.__builder = {
  creaBuilder, bu,
  stato() {
    const vista = bu.leggi();
    const pos = trovaLezione(vista.contenuti, vista.selezione.lezioneId);
    return { vista, lezione: pos?.lezione, blocchi: pos?.lezione.blocchi ?? [], selezione: vista.selezione };
  },
};
