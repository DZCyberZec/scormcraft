// Chiamate al ponte locale (experiments/builder-import/ponte/ponte.py) e la finestra «Importa corso».
import { h } from '../dom.js';
import { apriDialogo } from '../dialogo.js';

export async function chiedi(percorso, opzioni) {
  let r;
  try { r = await fetch(percorso, opzioni); } catch { throw new Error('Il ponte non risponde: è ancora acceso (avvia.sh)?'); }
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(corpo.errore ?? `Errore ${r.status}`), { stato: r.status, corpo });
  return corpo;
}
export const indirizzoCorso = (id) => `index.html?importato=${encodeURIComponent(id)}`;

export async function apriImporta() {
  const stato = h('p', { classe: 'imp-stato', role: 'status', 'aria-live': 'polite' });
  const file = h('input', { type: 'file', accept: '.zip,application/zip', id: 'imp-file' });
  const elenco = h('ul', { classe: 'imp-elenco' });
  const lingua = h('select', { id: 'imp-lingua' }, h('option', { value: 'it' }, 'Italiano'));
  const corpo = h('div', { classe: 'imp-corpo' },
    h('label', { for: 'imp-lingua' }, 'Lingua del corso (pulsanti e messaggi del player)'), lingua,
    h('label', { for: 'imp-file' }, 'Scegli il pacchetto SCORM esportato da Rise (.zip)'), file, stato,
    h('h3', null, 'Corsi già importati'), elenco);
  apriDialogo({ titolo: 'Importa corso', corpo, daFocalizzare: file });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    file.disabled = lingua.disabled = true;
    stato.textContent = 'Importazione in corso: per un corso con video può richiedere qualche secondo…';
    try {
      const nome = f.name.replace(/\.zip$/i, '');
      const r = await chiedi(`/api/importa?nome=${encodeURIComponent(nome)}&lingua=${lingua.value}`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: f });
      location.href = indirizzoCorso(r.id);
    } catch (e) {
      stato.textContent = `Importazione non riuscita. ${e.message}`;
      file.disabled = lingua.disabled = false; file.value = '';
    }
  });
  try {
    const corsi = await chiedi('/api/corsi');
    elenco.replaceChildren(...(corsi.length
      ? corsi.map((c) => h('li', null, h('a', { href: indirizzoCorso(c.id) }, c.nome), h('span', null, ` · ${new Date(c.creato * 1000).toLocaleString('it-IT')}`)))
      : [h('li', null, 'Nessuno, per ora.')]));
    lingua.replaceChildren(...(await chiedi('/api/lingue')).map((l) => h('option', { value: l.codice }, l.nome)));
  } catch (e) { stato.textContent = e.message; }
}
