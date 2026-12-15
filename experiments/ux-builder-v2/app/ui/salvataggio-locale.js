// Salvataggio locale: copia automatica in localStorage (debounce 500 ms), ripristino al caricamento, indicatore VERO nella barra,
// finestra "Salvataggio" con Esporta copia / Apri copia / Ricomincia da capo. NON e un salvataggio su server ne un pacchetto SCORM.
// Due protezioni contro la perdita silenziosa: di un salvataggio che non si ripristina si tiene una copia (scaricabile) prima di sovrascriverlo;
// se un'altra scheda salva, questa smette di salvare finche l'utente sceglie (Ricarica oppure Continua qui e sovrascrivi).
// Il contenuto passa solo da bu.esporta()/bu.importa() del nucleo; qui si decide solo quando e dove.
import { h } from './dom.js';
import { icona } from './icone.js';
import { apriDialogo } from './dialogo.js';
import { nuovoCorso } from '../../core/contenuti.js';
import { temaPredefinito } from '../../core/tema.js';
import { LIMITE, scrivi, leggiCopia, ripristinaDallaMemoria, leggiCopiaTenuta, eAltraScheda, motivo, oraBreve, nomeFile } from './salvataggio-logica.js';

const DEBOUNCE_MS = 500;
const ICONA = { idle: 'file', pendente: 'file', salvato: 'check', errore: 'warning', spento: 'file' };

// attivo:false (?demo, ?senzasalvataggio) = nessuna lettura e nessuna scrittura: la demo non deve sovrascrivere il lavoro vero.
export function montaSalvataggio(ctx, barra, { attivo = true } = {}) {
  const { bu } = ctx;
  const memoria = () => { try { return window.localStorage; } catch { return null; } };
  let pendente = false, errore = null, quando = null, timer = 0, finestra = null;
  let fermo = null; // salvataggio automatico fermo di proposito: { breve, lungo, altra } (altra = un'altra scheda ha salvato)
  let ultimo = { c: bu.leggi().contenuti, t: bu.leggi().tema }; // riferimenti dell'ultimo stato salvato o ripristinato: cambia solo cio che e contenuto o tema

  const stato = () => {
    if (!attivo) return { k: 'spento', breve: 'Non si salva', lungo: 'Demo: le modifiche non vengono salvate.' };
    if (fermo) return { k: 'errore', breve: fermo.breve, lungo: fermo.lungo };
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
    if (finestra) { finestra.stato.textContent = s.lungo; finestra.stato.dataset.stato = s.k; finestra.altra.hidden = !fermo?.altra; }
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
      const r = ripristinaDallaMemoria(m, bu.importa);
      if (r.esito === 'ripristinato') { quando = r.salvatoIl; ultimo = { c: bu.leggi().contenuti, t: bu.leggi().tema }; ctx.annuncia('Ho ripristinato il tuo lavoro salvato in questo browser'); }
      else if (r.esito === 'non-ripristinato') {
        if (r.copiaTenuta) ctx.annuncia(`Non sono riuscito a ripristinare il lavoro salvato (${r.errore}): ne ho tenuto una copia, puoi scaricarla.`, { tipo: 'errore', durata: 20000, azione: { etichetta: 'Scarica la copia', fai: scaricaTenuta } });
        else {
          fermo = { breve: 'Salvataggio fermo', lungo: 'Il lavoro salvato non si ripristina e non riesco a tenerne una copia: per non cancellarlo, qui il salvataggio automatico è fermo.' };
          ctx.annuncia(`Non sono riuscito a ripristinare il lavoro salvato (${r.errore}) e non riesco a tenerne una copia. Per non cancellarlo, in questa scheda il salvataggio automatico resta fermo.`, { tipo: 'errore', durata: 20000 });
        }
      }
    }
  }
  mostra();

  bu.sottoscrivi((v) => {
    if (!attivo || (v.contenuti === ultimo.c && v.tema === ultimo.t)) return;
    pendente = true;
    clearTimeout(timer);
    if (!fermo) timer = setTimeout(salva, DEBOUNCE_MS);
    mostra();
  });
  // Un'altra scheda ha salvato questo corso: da qui in poi questa non scrive, o cancellerebbe il lavoro dell'altra.
  window.addEventListener('storage', (e) => {
    if (!attivo || !eAltraScheda(e)) return;
    clearTimeout(timer);
    fermo = { altra: true, breve: 'Salvataggio fermo', lungo: 'Questo corso è stato modificato in un\'altra scheda: qui il salvataggio è fermo finché scegli cosa fare.' };
    ctx.annuncia('Questo corso è stato modificato in un\'altra scheda. Qui non salvo più, per non cancellare il suo lavoro. Per continuare qui apri «Salvataggio» dalla barra e scegli «Continua qui e sovrascrivi».', { tipo: 'errore', durata: 30000, azione: { etichetta: 'Ricarica', fai: ricarica } });
    mostra();
  });
  // L'avviso del browser compare SOLO se, provando a salvare ora, le modifiche restano non salvate.
  window.addEventListener('beforeunload', (e) => {
    if (!pendente) return;
    if (!fermo) salva(); // con il salvataggio fermo non si scrive: si avvisa soltanto
    if (pendente) { e.preventDefault(); e.returnValue = ''; }
  });

  function ricarica() { pendente = false; location.reload(); } // la scelta e fatta: niente avviso di uscita
  function continuaQui() {
    fermo = null;
    salva();
    ctx.annuncia(errore ? 'Non sono riuscito a salvare.' : 'Da ora salvo da questa scheda: il lavoro dell\'altra scheda è stato sostituito.', errore ? { tipo: 'errore' } : {});
  }
  function scarica(testo, nome) {
    const url = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    const a = h('a', { href: url, download: nome, hidden: true });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function scaricaTenuta() {
    const testo = leggiCopiaTenuta(memoria());
    if (testo === null) return ctx.annuncia('Non trovo più la copia del lavoro che non ho ripristinato.', { tipo: 'errore' });
    scarica(testo, nomeFile('corso non ripristinato'));
    ctx.annuncia('Ho scaricato la copia del lavoro che non ho ripristinato (di solito nella cartella Download).');
  }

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
      h('p', { id: 'salva-conferma-t' }, 'Vuoi cancellare il corso di questa scheda e ricominciare da capo? Si perdono anche i passi di annulla (Ctrl+Z): per qualche secondo potrai annullare dal messaggio che compare.'),
      h('div', { classe: 'salva-azioni' }, btnSi, btnNo));
    const btnEsporta = h('button', { type: 'button', classe: 'btn' }, icona('down', 's'), 'Esporta copia (file .json)');
    const btnApri = h('button', { type: 'button', classe: 'btn' }, icona('file', 's'), 'Apri copia');
    const btnRicarica = h('button', { type: 'button', classe: 'btn' }, 'Ricarica');
    const btnContinua = h('button', { type: 'button', classe: 'btn primario' }, 'Continua qui e sovrascrivi');
    const altra = h('div', { classe: 'salva-aviso', role: 'group', 'aria-labelledby': 'salva-altra-t', hidden: !fermo?.altra },
      h('p', { id: 'salva-altra-t' }, 'Questo corso è stato modificato in un\'altra scheda. «Ricarica» mostra quel lavoro e butta via le modifiche fatte qui dopo l\'avviso; «Continua qui e sovrascrivi» tiene questa scheda e cancella il lavoro dell\'altra.'),
      h('div', { classe: 'salva-azioni' }, btnRicarica, btnContinua));
    const tenuta = leggiCopiaTenuta(memoria()) !== null;
    const btnTenuta = h('button', { type: 'button', classe: 'btn' }, icona('down', 's'), 'Scarica la copia');
    const copiaTenuta = tenuta && h('div', { classe: 'salva-aviso', role: 'group', 'aria-labelledby': 'salva-tenuta-t' },
      h('p', { id: 'salva-tenuta-t' }, 'In questo browser c\'era un lavoro salvato che non sono riuscito a ripristinare: ne ho tenuto una copia.'), h('div', { classe: 'salva-azioni' }, btnTenuta));
    const corpo = h('div', { classe: 'salvataggio-corpo' },
      statoEl, altra, copiaTenuta,
      h('p', null, 'Il lavoro si salva da solo nella memoria di questo browser, su questo computer. Non è un salvataggio su un server e non è un pacchetto SCORM. Se cancelli i dati del sito o usi un altro browser, non lo ritrovi: per tenerlo al sicuro o portarlo altrove esporta una copia. «Apri copia» e «Ricomincia da capo» sostituiscono il corso e azzerano i passi di annulla (Ctrl+Z).'),
      h('div', { classe: 'salva-azioni' }, btnEsporta, btnApri, btnRicomincia), conferma, esito, file);
    const { chiudi, dialog } = apriDialogo({ titolo: 'Salvataggio', corpo, classe: 'dialogo-salvataggio' });
    finestra = { stato: statoEl, altra };
    dialog.addEventListener('close', () => { finestra = null; });
    mostra();

    btnEsporta.addEventListener('click', () => {
      const nome = nomeFile(bu.leggi().contenuti.titolo);
      scarica(JSON.stringify(bu.esporta(), null, 2), nome);
      segnala(`Ho scaricato «${nome}» (di solito nella cartella Download).`);
    });

    btnTenuta.addEventListener('click', () => { scaricaTenuta(); segnala('Ho scaricato la copia (di solito nella cartella Download).'); });
    btnRicarica.addEventListener('click', ricarica);
    btnContinua.addEventListener('click', () => { continuaQui(); chiudi(); });
    btnApri.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0];
      file.value = ''; // anche lo stesso file si puo riaprire
      if (!f) return;
      if (f.size > LIMITE) return segnala('Non ho aperto il file: è troppo grande. Il corso non è cambiato.', true);
      let testo;
      try { testo = await f.text(); } catch { return segnala('Non riesco a leggere il file. Il corso non è cambiato.', true); }
      const a = leggiCopia(testo);
      const r = a.ok ? applica(a.copia, `Ho aperto la copia «${f.name}». I passi di annulla (Ctrl+Z) di prima non ci sono più.`, chiudi) : a;
      if (!r.ok) segnala(`Non ho aperto il file: ${r.errore}. Il corso non è cambiato.`, true);
    });

    btnRicomincia.addEventListener('click', () => { conferma.hidden = false; btnRicomincia.setAttribute('aria-expanded', 'true'); btnNo.focus(); }); // il predefinito e non cancellare
    btnNo.addEventListener('click', () => { conferma.hidden = true; btnRicomincia.setAttribute('aria-expanded', 'false'); btnRicomincia.focus(); });
    btnSi.addEventListener('click', () => {
      const r = applica({ versione: 2, corso: nuovoCorso().stato, tema: temaPredefinito() }, 'Ho cancellato il corso: ricominci da capo. I passi di annulla (Ctrl+Z) di prima non ci sono più.', chiudi);
      if (!r.ok) segnala(`Non sono riuscito a ricominciare: ${r.errore}.`, true);
    });
  }

  return { salva, apri };
}
