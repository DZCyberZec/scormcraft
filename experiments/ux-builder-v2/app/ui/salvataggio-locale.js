// Salvataggio locale: copia automatica in localStorage (debounce 500 ms), ripristino al caricamento, indicatore VERO nella barra,
// finestra "Salvataggio" con Esporta copia / Apri copia / Ricomincia da capo. NON e un salvataggio su server ne un pacchetto SCORM.
// Il contenuto passa solo da bu.esporta()/bu.importa() del nucleo; qui si decide solo quando e dove.
import { h } from './dom.js';
import { icona } from './icone.js';
import { apriDialogo } from './dialogo.js';
import { nuovoCorso } from '../../core/contenuti.js';
import { temaPredefinito } from '../../core/tema.js';
import { LIMITE, scrivi, leggi, leggiCopia, motivo, oraBreve, nomeFile } from './salvataggio-logica.js';

const DEBOUNCE_MS = 500;
const ICONA = { idle: 'file', pendente: 'file', salvato: 'check', errore: 'warning', spento: 'file' };

// attivo:false (?demo, ?senzasalvataggio) = nessuna lettura e nessuna scrittura: la demo non deve sovrascrivere il lavoro vero.
export function montaSalvataggio(ctx, barra, { attivo = true } = {}) {
  const { bu } = ctx;
  const memoria = () => { try { return window.localStorage; } catch { return null; } };
  let pendente = false, errore = null, quando = null, timer = 0, finestra = null;
  let ultimo = { c: bu.leggi().contenuti, t: bu.leggi().tema }; // riferimenti dell'ultimo stato salvato o ripristinato: cambia solo cio che e contenuto o tema

  const stato = () => {
    if (!attivo) return { k: 'spento', breve: 'Non si salva', lungo: 'Demo: le modifiche non vengono salvate.' };
    if (errore) return { k: 'errore', breve: 'Non salvato', lungo: `Salvataggio non riuscito: ${errore}.` };
    if (pendente) return { k: 'pendente', breve: 'Non ancora salvato', lungo: 'Modifiche non ancora salvate…' };
    if (quando) return { k: 'salvato', breve: `Salvato alle ${oraBreve(quando)}`, lungo: `Salvato in questo browser alle ${oraBreve(quando)}.` };
    return { k: 'idle', breve: 'Salvataggio', lungo: 'Le modifiche si salvano da sole in questo browser.' };
  };

  const bottone = h('button', { type: 'button', classe: 'btn fantasma salvataggio', 'aria-haspopup': 'dialog', onClick: () => apri() });
  const spazio = barra.querySelector('.spazio');
  if (spazio) spazio.after(bottone); else barra.append(bottone);

  function mostra() {
    const s = stato();
    bottone.dataset.stato = s.k;
    bottone.title = `${s.lungo} Non è un salvataggio su un server.`;
    bottone.setAttribute('aria-label', s.breve);
    bottone.replaceChildren(icona(ICONA[s.k], 's'), h('span', { classe: 'testo-btn' }, s.breve));
    if (finestra) { finestra.stato.textContent = s.lungo; finestra.stato.dataset.stato = s.k; }
  }

  function salva() {
    clearTimeout(timer);
    const v = bu.leggi();
    const r = scrivi(memoria(), bu.esporta());
    if (r.ok) { pendente = false; errore = null; quando = r.ora; ultimo = { c: v.contenuti, t: v.tema }; }
    else {
      if (errore !== r.errore) ctx.annuncia(`Salvataggio non riuscito: ${r.errore}. Esporta una copia del corso per non perdere il lavoro.`, { tipo: 'errore', durata: 12000 });
      errore = r.errore;
    }
    mostra();
  }

  // --- ripristino al caricamento (prima che gli altri moduli disegnino) ---
  if (attivo) {
    const m = memoria();
    if (!m) { errore = motivo(); ctx.annuncia(`Salvataggio non disponibile: ${errore}. Il lavoro si perde se chiudi la scheda: esporta una copia.`, { tipo: 'errore', durata: 12000 }); }
    else {
      const r = leggi(m);
      if (r.ok) {
        const i = bu.importa(r.copia);
        if (i.ok) { quando = r.salvatoIl; ultimo = { c: bu.leggi().contenuti, t: bu.leggi().tema }; ctx.annuncia('Ho ripristinato il tuo lavoro salvato in questo browser'); }
        else ctx.annuncia(`Non ho potuto ripristinare il lavoro salvato: ${i.errore}.`, { tipo: 'errore' });
      } else if (!r.vuoto) ctx.annuncia(`Non ho potuto ripristinare il lavoro salvato: ${r.errore}.`, { tipo: 'errore' });
    }
  }
  mostra();

  bu.sottoscrivi((v) => {
    if (!attivo || (v.contenuti === ultimo.c && v.tema === ultimo.t)) return;
    pendente = true;
    clearTimeout(timer);
    timer = setTimeout(salva, DEBOUNCE_MS);
    mostra();
  });
  // L'avviso del browser compare SOLO se, provando a salvare ora, le modifiche restano non salvate.
  window.addEventListener('beforeunload', (e) => {
    if (!pendente) return;
    salva();
    if (pendente) { e.preventDefault(); e.returnValue = ''; }
  });

  // Sostituisce il corso con `copia`. L'"Annulla" del messaggio vale solo finche non si cambia altro: lo garantisce ctx.annuncia (main.js).
  function applica(copia, messaggio, chiudi) {
    const prima = bu.esporta();
    const r = bu.importa(copia);
    if (!r.ok) return r;
    chiudi();
    ctx.annuncia(messaggio, { azione: { etichetta: 'Annulla', fai() {
      const q = bu.importa(prima);
      ctx.annuncia(q.ok ? 'Ho rimesso il corso di prima.' : `Non sono riuscito ad annullare: ${q.errore}.`, q.ok ? {} : { tipo: 'errore' });
    } } });
    return r;
  }

  function apri() {
    const statoEl = h('p', { classe: 'salva-stato', role: 'status' });
    const esito = h('p', { classe: 'salva-esito', role: 'status' });
    const segnala = (testo, errato = false) => { esito.textContent = testo; esito.toggleAttribute('data-errore', errato); };
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, tabindex: '-1' });
    const btnRicomincia = h('button', { type: 'button', classe: 'btn', 'aria-expanded': 'false' }, 'Ricomincia da capo');
    const btnNo = h('button', { type: 'button', classe: 'btn' }, 'Annulla');
    const btnSi = h('button', { type: 'button', classe: 'btn primario' }, 'Sì, ricomincia');
    const conferma = h('div', { classe: 'salva-conferma', role: 'group', 'aria-labelledby': 'salva-conferma-t', hidden: true },
      h('p', { id: 'salva-conferma-t' }, 'Vuoi cancellare il corso di questa scheda e ricominciare da capo? Per qualche secondo potrai annullare.'),
      h('div', { classe: 'salva-azioni' }, btnSi, btnNo));
    const btnEsporta = h('button', { type: 'button', classe: 'btn' }, icona('down', 's'), 'Esporta copia (file .json)');
    const btnApri = h('button', { type: 'button', classe: 'btn' }, icona('file', 's'), 'Apri copia');
    const corpo = h('div', { classe: 'salvataggio-corpo' },
      statoEl,
      h('p', null, 'Il lavoro si salva da solo nella memoria di questo browser, su questo computer. Non è un salvataggio su un server e non è un pacchetto SCORM. Se cancelli i dati del sito o usi un altro browser, non lo ritrovi: per tenerlo al sicuro o portarlo altrove esporta una copia.'),
      h('div', { classe: 'salva-azioni' }, btnEsporta, btnApri, btnRicomincia), conferma, esito, file);
    const { chiudi, dialog } = apriDialogo({ titolo: 'Salvataggio', corpo, classe: 'dialogo-salvataggio' });
    finestra = { stato: statoEl };
    dialog.addEventListener('close', () => { finestra = null; });
    mostra();

    btnEsporta.addEventListener('click', () => {
      const nome = nomeFile(bu.leggi().contenuti.titolo);
      const url = URL.createObjectURL(new Blob([JSON.stringify(bu.esporta(), null, 2)], { type: 'application/json' }));
      const a = h('a', { href: url, download: nome, hidden: true });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      segnala(`Ho scaricato «${nome}» (di solito nella cartella Download).`);
    });

    btnApri.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0];
      file.value = ''; // anche lo stesso file si puo riaprire
      if (!f) return;
      if (f.size > LIMITE) return segnala('Non ho aperto il file: è troppo grande. Il corso non è cambiato.', true);
      let testo;
      try { testo = await f.text(); } catch { return segnala('Non riesco a leggere il file. Il corso non è cambiato.', true); }
      const a = leggiCopia(testo);
      const r = a.ok ? applica(a.copia, `Ho aperto la copia «${f.name}».`, chiudi) : a;
      if (!r.ok) segnala(`Non ho aperto il file: ${r.errore}. Il corso non è cambiato.`, true);
    });

    btnRicomincia.addEventListener('click', () => { conferma.hidden = false; btnRicomincia.setAttribute('aria-expanded', 'true'); btnNo.focus(); }); // il predefinito e non cancellare
    btnNo.addEventListener('click', () => { conferma.hidden = true; btnRicomincia.setAttribute('aria-expanded', 'false'); btnRicomincia.focus(); });
    btnSi.addEventListener('click', () => {
      const r = applica({ versione: 2, corso: nuovoCorso().stato, tema: temaPredefinito() }, 'Ho cancellato il corso: ricominci da capo.', chiudi);
      if (!r.ok) segnala(`Non sono riuscito a ricominciare: ${r.errore}.`, true);
    });
  }

  return { salva, apri };
}
