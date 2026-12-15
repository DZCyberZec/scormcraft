// Tastiera globale: tutto si fa anche senza mouse. Nessuna scorciatoia a un solo tasto "sempre attiva" (WCAG 2.1.4):
// Canc/frecce/Invio/Esc valgono solo con il fuoco sul blocco stesso (la cornice del blocco), mai mentre si scrive.
//   Ctrl+Z, Ctrl+Maiusc+Z, Ctrl+Y   annulla / ripristina (storia del nucleo, anche dentro i campi dei blocchi)
//   Ctrl+K                          "Vai a una lezione"      Ctrl+/   libreria dei blocchi (evento 'apri-libreria')
//   Ctrl+Alt+T                      tema del corso            Ctrl+Alt+P   alterna Modifica / Anteprima
//   Ctrl+D                          duplica il blocco        Alt+Su / Alt+Giu   sposta il blocco (annuncia la nuova posizione)
//   sul blocco: Su/Giu/Inizio/Fine = blocco vicino, Invio = entra, Esc = esce (poi deseleziona), Canc o Ctrl+Backspace = elimina (con "Annulla")
// Eventi: ascolta 'apri-scorciatoie' (emesso dal pulsante "Scorciatoie" dell'indice); emette 'apri-libreria' { indice, origine }.
import { h } from './dom.js';
import { icona } from './icone.js';
import { apriDialogo } from './dialogo.js';
import { cercaLezioni } from './navigazione.js';
import { apriPannelloTema } from './pannello-tema.js';
import { spostaBloccoAnnunciando } from './trascinamento.js';
import { trovaLezione } from '../../core/contenuti.js';

const eCampo = (t) => t instanceof Element && !!t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
const eTesto = (t) => t instanceof Element && !!t.closest('input, textarea'); // qui Ctrl+Z e quello nativo del campo

const GRUPPI = [
  ['Blocchi', [
    ['Su / Giù, Inizio / Fine', 'Vai al blocco vicino (con il fuoco sul blocco, non dentro un campo)'],
    ['Invio', 'Entra nel blocco e scrivi'], ['Esc', 'Esci dal blocco; ancora Esc: nessun blocco selezionato'],
    ['Alt+Su / Alt+Giù', 'Sposta il blocco (si può annullare)'], ['Ctrl+D', 'Duplica il blocco'],
    ['Canc o Ctrl+Backspace', 'Elimina il blocco (con "Annulla"; non dentro un campo di testo)'],
    ['Alt+Invio', 'Apri le proprietà del blocco'], ['Ctrl+/', 'Apri la libreria dei blocchi'],
  ]],
  ['Indice del corso', [
    ['Su / Giù, Inizio / Fine', 'Muoviti tra capitoli e lezioni'], ['Destra / Sinistra', 'Apri o richiudi un capitolo'],
    ['Invio', 'Apri la lezione'], ['F2 o doppio clic', 'Rinomina in linea (Invio conferma, Esc annulla)'],
    ['Ctrl+D', 'Duplica la lezione'], ['Alt+Su / Alt+Giù', 'Sposta la lezione o il capitolo'], ['Canc', 'Elimina (con "Annulla")'],
  ]],
  ['Ovunque', [
    ['Ctrl+Z', 'Annulla'], ['Ctrl+Maiusc+Z o Ctrl+Y', 'Ripristina'], ['Ctrl+K', 'Vai a una lezione per nome (con del testo selezionato: crea un collegamento)'],
    ['Ctrl+Alt+T', 'Apri il tema del corso'], ['Ctrl+Alt+P', 'Passa da Modifica ad Anteprima e viceversa'],
    ['Tab', 'Il primo Tab porta a "Vai al contenuto"'], ['Esc', 'Chiude finestre, menu e il cassetto dell\'indice'],
  ]],
];

export function apriScorciatoie() {
  const tabelle = GRUPPI.map(([titolo, righe]) => h('section', { classe: 'scorciatoie-gruppo' },
    h('h3', null, titolo),
    h('table', null, h('tbody', null, righe.map(([tasti, cosa]) => h('tr', null,
      h('th', { scope: 'row' }, tasti.split(' o ').flatMap((t, i) => [i ? ' o ' : '', ...t.split(', ').flatMap((p, k) => [k ? ', ' : '', h('kbd', null, p)])])),
      h('td', null, cosa)))))));
  apriDialogo({ titolo: 'Scorciatoie da tastiera', corpo: h('div', { classe: 'scorciatoie-corpo' }, h('p', { classe: 'nota' }, 'Su Mac, Ctrl diventa Cmd. Nessuna scorciatoia a un solo tasto è sempre attiva: funzionano solo quando il fuoco è sul blocco o sull\'indice.'), tabelle), classe: 'dialogo-scorciatoie' });
}

function apriCercaLezione(ctx) {
  const { bu } = ctx;
  const campo = h('input', { type: 'search', classe: 'campo-ricerca', 'aria-label': 'Cerca una lezione per nome', placeholder: 'Scrivi il nome di una lezione o di un capitolo', autocomplete: 'off', spellcheck: 'false' });
  const risultati = h('ul', { classe: 'cerca-risultati', role: 'list', 'aria-label': 'Lezioni trovate' });
  const nota = h('p', { classe: 'nota cerca-nota', role: 'status' });
  const { dialog, chiudi } = apriDialogo({ titolo: 'Vai a una lezione', classe: 'dialogo-cerca', daFocalizzare: campo,
    corpo: h('div', { classe: 'cerca-corpo' }, h('div', { classe: 'lib-ricerca' }, icona('search'), campo), nota, risultati) });
  const corrente = bu.leggi().selezione.lezioneId;
  const vai = (id) => {
    chiudi();
    bu.apriLezione(id);
    dialog.addEventListener('close', () => setTimeout(() => ctx.focalizzaTitolo())); // dopo il ritorno del fuoco del dialogo
  };
  function mostra() {
    const tutte = cercaLezioni(bu.leggi().contenuti, campo.value), prime = tutte.slice(0, 50);
    risultati.replaceChildren(...prime.map(({ lezione, capitolo, ci }) => h('li', null, h('button', { type: 'button', classe: 'cerca-voce', onClick: () => vai(lezione.id), 'aria-current': lezione.id === corrente ? 'page' : null },
      icona('file', 's'), h('span', { classe: 'cerca-titolo', title: lezione.titolo }, lezione.titolo || 'Senza titolo'), h('small', null, `Cap. ${ci + 1}: ${capitolo.titolo || 'Senza titolo'}`)))));
    nota.textContent = !tutte.length ? 'Nessuna lezione trovata.' : tutte.length > prime.length ? `${tutte.length} lezioni: scrivi per restringere (ne vedi ${prime.length}).` : `${tutte.length} ${tutte.length === 1 ? 'lezione' : 'lezioni'}.`;
  }
  campo.addEventListener('input', mostra);
  campo.addEventListener('keydown', (e) => {
    const primo = risultati.querySelector('button');
    if (e.key === 'Enter' && primo) { e.preventDefault(); primo.click(); }
    else if (e.key === 'ArrowDown' && primo) { e.preventDefault(); primo.focus(); }
  });
  risultati.addEventListener('keydown', (e) => {
    const v = [...risultati.querySelectorAll('button')], i = v.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); v[Math.min(v.length - 1, i + 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) campo.focus(); else v[i - 1].focus(); }
  });
  mostra();
}

export function collega(ctx) {
  const { bu } = ctx;
  const selezionato = () => bu.leggi().selezione.bloccoId;
  const lezione = () => trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId)?.lezione;
  const focalizzaCornice = (id) => ctx.focalizzaCornice(id);
  document.getElementById('contenuto')?.setAttribute('tabindex', '-1'); // il link "Vai al contenuto" porta davvero il fuoco nel tavolo
  // Primo accesso a una pagina vuota: il fuoco parte da "Parti da zero" (da soli Tab ne servivano 13 per arrivarci).
  if (document.activeElement === document.body && !lezione()?.blocchi.length) document.querySelector('.porta.principale')?.focus();

  const ascolta = (e) => {
    if (e.defaultPrevented || e.isComposing) return;
    if (document.querySelector('dialog[open]')) return; // le finestre sono modali: ci pensa il browser (Esc, Tab)
    const t = e.target, mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();

    // --- barra alta: il tema e la modalita si raggiungono senza decine di Tab (e.code: con Alt il tasto puo dare un altro carattere) ---
    if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyT') { e.preventDefault(); return apriPannelloTema(ctx); }
    if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyP') { e.preventDefault(); const m = bu.leggi().ui.modalita === 'modifica' ? 'anteprima' : 'modifica'; bu.impostaUi('modalita', m); return ctx.annuncia(m === 'anteprima' ? 'Anteprima.' : 'Modifica.'); }

    // --- cronologia: la storia del nucleo (non quella nativa del browser), tranne nei <input> (li' Ctrl+Z e del campo) ---
    if (mod && !e.altKey && k === 'z' && !eTesto(t)) { e.preventDefault(); return e.shiftKey ? ctx.ripristina() : ctx.annulla(); }
    if (mod && !e.altKey && k === 'y' && !eTesto(t)) { e.preventDefault(); return ctx.ripristina(); }
    if (mod && !e.altKey && !e.shiftKey && k === 'k') { e.preventDefault(); return apriCercaLezione(ctx); }

    const nelTavolo = t instanceof Element && (t.closest('.tavolo') || t === document.body);
    if (mod && !e.altKey && e.key === '/') { // libreria: dopo il blocco selezionato, altrimenti in fondo
      e.preventDefault();
      const l = lezione(), i = l?.blocchi.findIndex((b) => b.id === selezionato()) ?? -1;
      return ctx.emetti('apri-libreria', { indice: i >= 0 ? i + 1 : l?.blocchi.length ?? 0, origine: document.activeElement });
    }
    if (!nelTavolo || !selezionato()) return;
    const id = selezionato();

    if (e.altKey && !mod && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); return spostaBloccoAnnunciando(ctx, id, e.key === 'ArrowUp' ? 'su' : 'giu'); }
    if (mod && !e.altKey && !e.shiftKey && k === 'd') { e.preventDefault(); const r = ctx.esito(bu.duplicaBlocco(id)); if (r.ok) { ctx.annuncia('Blocco duplicato.', { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } }); const copia = selezionato(); if (copia) (eCampo(t) ? ctx.focalizzaBlocco(copia) : focalizzaCornice(copia)); } return; }

    // Esc: dal campo alla cornice del blocco; poi nessun blocco selezionato
    if (e.key === 'Escape' && !mod && !e.altKey) {
      if (eCampo(t) && t.closest('.blocco')) { e.preventDefault(); return focalizzaCornice(t.closest('.blocco').dataset.bloccoId); }
      if (t instanceof Element && t.matches('.blocco')) { e.preventDefault(); bu.deseleziona(); return document.getElementById('contenuto')?.focus(); } // il fuoco resta nel foglio, non sulla cornice che non risponde piu
      return;
    }
    if (eCampo(t)) return; // dentro un campo di testo le frecce, Canc e Backspace sono del testo

    const eCornice = t instanceof Element && t.matches('.blocco');
    if (mod && (e.key === 'Backspace' || e.key === 'Delete') && !e.altKey) { e.preventDefault(); return ctx.eliminaBlocco(id); }
    if (!eCornice || mod || e.altKey) return;
    if (e.key === 'Delete') { e.preventDefault(); return ctx.eliminaBlocco(id); }
    if (e.key === 'Enter') { e.preventDefault(); return ctx.focalizzaBlocco(id); }
    const dir = { ArrowUp: 'su', ArrowDown: 'giu', Home: 'primo', End: 'ultimo' }[e.key];
    if (dir) { e.preventDefault(); bu.bloccoVicino(dir); const nuovo = selezionato(); if (nuovo) focalizzaCornice(nuovo); }
  };
  document.addEventListener('keydown', ascolta);
  const scorciatoie = () => apriScorciatoie();
  ctx.eventi.addEventListener('apri-scorciatoie', scorciatoie);
  return { scollega() { document.removeEventListener('keydown', ascolta); ctx.eventi.removeEventListener('apri-scorciatoie', scorciatoie); } };
}
