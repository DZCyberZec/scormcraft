// Logica PURA del salvataggio locale (nessun DOM: gira anche in Node, provata in prove/salvataggio.test.mjs).
// Il salvataggio e una busta { formato, v, salvatoIl, copia } con dentro l'esportazione del nucleo (`bu.esporta()`):
// il contenuto lo valida `bu.importa()`, qui si controlla solo la busta, la dimensione e il JSON ostile.
export const CHIAVE = 'scormcraft-ux-v2:corso:v1'; // la versione e nella chiave: un formato nuovo usa una chiave nuova e non legge questa per sbaglio
export const CHIAVE_TENUTA = `${CHIAVE}-non-ripristinato`; // copia grezza di un salvataggio che non si e riusciti a ripristinare: il salvataggio automatico non la tocca
export const LIMITE = 8_000_000; // caratteri: oltre non si legge (file o memoria) per non bloccare la scheda
const FORMATO = 'scormcraft-ux-v2-salvataggio';

const no = (errore) => ({ ok: false, errore });
const eOggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// `__proto__` come chiave del JSON viene scartata alla lettura: nessun oggetto ostile entra nel nucleo con quel nome.
const senzaProto = (k, v) => (k === '__proto__' ? undefined : v);

function analizza(testo) {
  if (typeof testo !== 'string' || !testo.trim()) return no('il file è vuoto');
  if (testo.length > LIMITE) return no('il file è troppo grande');
  let dati;
  try { dati = JSON.parse(testo, senzaProto); } catch { return no('non è un file JSON valido'); }
  return eOggetto(dati) ? { ok: true, dati } : no('non contiene un corso');
}

export const serializza = (copia, ora = Date.now()) => JSON.stringify({ formato: FORMATO, v: 1, salvatoIl: ora, copia });

// Salvataggio dalla memoria del browser -> { ok, copia, salvatoIl } | { ok:false, errore }
export function ripristina(testo) {
  const a = analizza(testo);
  if (!a.ok) return a;
  const { formato, v, salvatoIl, copia } = a.dati;
  if (formato !== FORMATO) return no('non è un salvataggio di questo editor');
  if (v !== 1) return no(typeof v === 'number' && v > 1 ? 'è stato salvato da una versione più recente dell\'editor' : 'versione del salvataggio non riconosciuta');
  if (!eOggetto(copia)) return no('il salvataggio è incompleto');
  return { ok: true, copia, salvatoIl: Number.isFinite(salvatoIl) ? salvatoIl : null };
}

// File scelto dall'utente (l'esportazione del nucleo cosi com'e) -> { ok, copia } | { ok:false, errore }
export function leggiCopia(testo) {
  const a = analizza(testo);
  return a.ok ? { ok: true, copia: a.dati } : a;
}

export function motivo(e) {
  return e?.name === 'QuotaExceededError' || e?.code === 22 || e?.code === 1014 ? 'lo spazio del browser è pieno' : 'il browser non permette di salvare qui';
}

// `memoria` = window.localStorage o null/finto: qualunque eccezione diventa un esito, mai un'eccezione.
export function scrivi(memoria, copia, ora = Date.now()) {
  if (!memoria) return no(motivo());
  try { memoria.setItem(CHIAVE, serializza(copia, ora)); return { ok: true, ora }; } catch (e) { return no(motivo(e)); }
}
export function leggi(memoria) {
  let testo;
  try { testo = memoria ? memoria.getItem(CHIAVE) : null; } catch { return no(motivo()); }
  return testo === null || testo === undefined ? { ok: false, vuoto: true } : { ...ripristina(testo), grezzo: testo };
}

// Copia il testo grezzo di un salvataggio non ripristinabile sotto CHIAVE_TENUTA (sovrascrive una copia precedente).
export function tieniCopia(memoria, grezzo) {
  if (!memoria || typeof grezzo !== 'string') return no(motivo());
  try { memoria.setItem(CHIAVE_TENUTA, grezzo); return { ok: true }; } catch (e) { return no(motivo(e)); }
}
export function leggiCopiaTenuta(memoria) {
  try { return memoria?.getItem(CHIAVE_TENUTA) ?? null; } catch { return null; }
}

// Ripristino al caricamento: `importa` e bu.importa. Un salvataggio che non si ripristina (JSON rovinato, versione piu recente, corso non valido)
// NON va sovrascritto dal primo salvataggio automatico: se ne tiene prima una copia. `copiaTenuta:false` = non ci si e riusciti: chi chiama non deve salvare.
// -> { esito:'vuoto' } | { esito:'ripristinato', salvatoIl } | { esito:'non-ripristinato', errore, copiaTenuta }
export function ripristinaDallaMemoria(memoria, importa) {
  const r = leggi(memoria);
  if (r.vuoto) return { esito: 'vuoto' };
  let errore = r.errore;
  if (r.ok) {
    const i = importa(r.copia);
    if (i.ok) return { esito: 'ripristinato', salvatoIl: r.salvatoIl };
    errore = i.errore;
  }
  return { esito: 'non-ripristinato', errore, copiaTenuta: r.grezzo !== undefined && tieniCopia(memoria, r.grezzo).ok };
}

// Evento `storage` di un'ALTRA scheda che ha scritto il salvataggio (il browser non lo manda alla scheda che scrive). Una cancellazione (newValue null) non conta.
export const eAltraScheda = (e) => e?.key === CHIAVE && e.newValue !== null && e.newValue !== undefined;

const due = (n) => String(n).padStart(2, '0');
export const oraBreve = (ms) => { const d = new Date(ms); return `${due(d.getHours())}:${due(d.getMinutes())}`; };

// Nome del file di una copia: titolo del corso (senza accenti, solo lettere e cifre) + data.
export function nomeFile(titolo, ms = Date.now()) {
  const d = new Date(ms);
  const base = String(titolo ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'corso';
  return `${base}-${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}.json`;
}
