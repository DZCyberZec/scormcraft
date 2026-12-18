// Pezzi comuni delle prove reali. I dati (zip riservato, corsi, screenshot) restano in ../locale/ (ignorata da git);
// a video vanno solo conteggi, tipi e id di campo, mai testi del corso.
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const SPIKE = fileURLToPath(new URL('..', import.meta.url));
export const RADICE = fileURLToPath(new URL('../../..', import.meta.url));
export const LOCALE = `${SPIKE}locale/prove/`;
mkdirSync(LOCALE, { recursive: true });
const target = process.env.CARGO_TARGET_DIR ?? `${RADICE}target`;
export const BIN = process.env.SCORMCRAFT_BIN ?? `${target}/release/scormcraft`;
export const PLAYER = process.env.SCORMCRAFT_PLAYER_DIR ?? `${target}/dx/scormcraft-player-web/release/web/public`;

export const leggi = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const sha = (b) => createHash('sha256').update(b).digest('hex');
export const scrivi = (nome, dati) => writeFileSync(LOCALE + nome, dati);
export const python = (codice, ...args) => execFileSync('python3', ['-I', '-c', codice, ...args], { maxBuffer: 1 << 28 });
export const vociZip = (zip) => JSON.parse(python('import sys,zipfile,hashlib,json; z=zipfile.ZipFile(sys.argv[1]); print(json.dumps({n: hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()}))', zip));
export const corsoZip = (zip) => JSON.parse(python('import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("scormcraft/course.json"))', zip));
export function f4() {
  const riga = readFileSync(`${SPIKE}locale/mappa-fixture.txt`, 'utf8').split('\n').find((r) => r.startsWith('F4\t'));
  return `${RADICE}../../${riga.split('\t')[1]}`;
}

// PONTE=<ponte.py di un altro albero> per confrontare il «prima»: il ponte serve l'interfaccia che ha accanto.
export async function ponte(porta, corsi, script = process.env.PONTE ?? `${SPIKE}ponte/ponte.py`) {
  const p = spawn('python3', ['-I', script, '--porta', String(porta)], { env: { ...process.env, CORSI_DIR: corsi, SCORMCRAFT_BIN: BIN, SCORMCRAFT_PLAYER_DIR: PLAYER }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { p.stdout.once('data', ok); p.once('exit', () => no(new Error('ponte non partito'))); });
  return { base: `http://127.0.0.1:${porta}`, async spegni() { const fine = new Promise((r) => p.once('exit', r)); p.kill(); await fine; } };
}

export async function scatta(b, nome) {
  const r = await b.cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${LOCALE}${nome}.png`, Buffer.from(r.result.data, 'base64'));
}

// Tutti i blocchi di una pagina, a qualsiasi profondità (le pagine importate stanno in un contenitore a flusso).
export const blocchi = (s) => (function giu(bs) { return bs.flatMap((b) => [b, ...giu(b.children ?? b.innerBlocks ?? [])]); })(s.blocks ?? []);

// Differenze foglia per foglia fra due JSON: ["percorso", prima, dopo].
export function differenze(a, b, dove = '') {
  if (a === b) return [];
  if (a && b && typeof a === 'object' && typeof b === 'object')
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => differenze(a[k], b[k], `${dove}/${k}`));
  return [[dove, a, b]];
}

// Dove Rise teneva chiuso «Continua», «Avanti» del player si apre solo dopo aver aperto ogni voce e girato ogni carta:
// si preme il pulsante di ciascuna (la sua etichetta: nome della scheda, o numero del punto sull'immagine) e il suo «Chiudi».
export async function apriParti(s, premi) {
  if (!(s.triggers ?? []).some((t) => t.actions.some((x) => x.type === 'lockNavigation' || x.operator === 'add' || x.type === 'unlockNavigation'))) return;
  const tutti = [s, ...(s.layers ?? [])].flatMap(blocchi), regole = [s, ...(s.layers ?? [])].flatMap((x) => x.triggers ?? []);
  const etichetta = (id) => { const b = tutti.find((x) => x.id === id); return b.label[Object.keys(b.label)[0]]; };
  for (const l of s.layers ?? []) {
    const apre = regole.find((t) => t.event.type === 'click' && t.actions.some((x) => x.type === 'showLayer' && x.layerId === l.id));
    if (!apre) continue;
    await premi(etichetta(apre.event.targetId));
    const chiude = blocchi(l).find((b) => regole.some((t) => t.event.targetId === b.id && t.actions.some((x) => x.type === 'hideLayer')));
    if (chiude) await premi(etichetta(chiude.id));
  }
  const carte = new Set(regole.filter((t) => t.event.type === 'stateChange' && t.event.state === 'selected' && t.actions.some((x) => x.type === 'unlockNavigation' || x.operator === 'add')).map((t) => t.event.targetId));
  for (const id of carte) await premi(etichetta(id));
}
