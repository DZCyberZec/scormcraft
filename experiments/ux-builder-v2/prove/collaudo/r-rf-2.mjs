// Revisione finale, punti 3 (Ctrl+Z dopo digitazione continua), 4 (incolla con a capo finale), 5 (Stile dei pulsanti dichiarato), 6 (video senza schema).
import { nuova, attesa, verifica, riepilogo, URL_V2, stato } from './r-rf-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
const vai = (u) => Promise.race([b.vai(u, 900), attesa(10000).then(() => { throw new Error('navigazione bloccata: ' + u); })]);
const testo0 = async () => (await stato(b))[0]?.testo;
const incolla = (t) => b.js(`(()=>{const el=document.activeElement;const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,cancelable:true,bubbles:true}))})()`);
try {
  // ---------- punto 3: 10 s di digitazione continua ----------
  await vai(URL_V2 + '?senzasalvataggio');
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(200);
  await b.clicSel('.blocco [contenteditable]');
  const frase = 'Questa e una frase lunga scritta senza fermarsi mai nemmeno per un attimo di pausa';
  const t0 = Date.now(); let ultimoPasso = 0;
  for (const ch of frase) { await b.digita(ch); await attesa(60); }
  const durata = Date.now() - t0;
  const finale = await testo0();
  const info = await b.js(`JSON.stringify(__builder.bu.leggi().cronologia)`);
  verifica(`digitazione continua di ${(durata / 1000).toFixed(1)} s (>= 8 s): testo completo`, durata >= 8000 && finale === frase, { durata, finale });
  verifica('piu passi di annulla (non uno solo)', JSON.parse(info).passi >= 3, info);
  await b.tasto('z', 2, false); await attesa(200);
  const dopo1 = await testo0();
  verifica('un Ctrl+Z NON svuota il campo: toglie solo l\'ultimo pezzo', dopo1.length > 0 && dopo1.length < frase.length && frase.startsWith(dopo1), JSON.stringify(dopo1));
  await b.foto('3-dopo-ctrl-z');
  await b.tasto('z', 2, false); await attesa(200);
  const dopo2 = await testo0();
  verifica('il secondo Ctrl+Z toglie un altro pezzo, ancora senza svuotare tutto', dopo2.length < dopo1.length && dopo2.length > 0, JSON.stringify(dopo2));

  // ---------- punto 4: incolla con a capo finale ----------
  const casi = [['X\n', '#', 'abX\n#'], ['X\n\n', '#', 'abX\n\n#'], ['X\r\nY\r\n', '#', 'abX\nY\n#'], ['X\nY', '#', 'abX\nY#']];
  for (const [inc, poi, atteso] of casi) {
    await vai(URL_V2 + '?senzasalvataggio');
    await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(200);
    await b.clicSel('.blocco [contenteditable]'); await b.scrivi('ab');
    await incolla(inc); await attesa(120);
    const a = await testo0();
    await b.scrivi(poi); await attesa(120);
    const v = await testo0();
    verifica(`incolla ${JSON.stringify(inc)} poi ${JSON.stringify(poi)} -> ${JSON.stringify(atteso)}`, v === atteso, { dopoIncolla: a, finale: v, html: await b.js(`document.activeElement.innerHTML`) });
  }
  // solo "\n" incollato dopo "ab": una riga vuota scritta davvero deve restare
  await vai(URL_V2 + '?senzasalvataggio');
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(200);
  await b.clicSel('.blocco [contenteditable]'); await b.scrivi('ab'); await incolla('\n'); await attesa(120);
  verifica('incolla solo "\\n" dopo "ab": "ab\\n" (un a capo, non due)', (await testo0()) === 'ab\n', JSON.stringify(await testo0()));
  // Invio con Maiusc+Invio alla fine (riga vuota voluta) non deve cambiare
  await vai(URL_V2 + '?senzasalvataggio');
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(200);
  await b.clicSel('.blocco [contenteditable]'); await b.scrivi('ab'); await b.tasto('Enter', 8, false); await b.scrivi('c'); await attesa(120);
  verifica('Maiusc+Invio poi "c": "ab\\nc" (comportamento di prima invariato)', (await testo0()) === 'ab\nc', JSON.stringify(await testo0()));

  // ---------- punto 6: video senza schema ----------
  await vai(URL_V2 + '?senzasalvataggio&pannello');
  await b.js(`__builder.bu.inserisciBlocco('video')`); await attesa(300);
  const id = (await stato(b)).find((x) => x.tipo === 'video').id;
  await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"]').focus()`); await attesa(200);
  await b.js(`document.querySelector('#pp-url').focus()`);
  await b.digita('evil.com/x'); await attesa(200);
  const url1 = (await stato(b)).find((x) => x.id === id).url;
  verifica('video: "evil.com/x" non arriva al nucleo', url1 !== 'evil.com/x', url1);
  const err = await b.js(`(()=>{const e=document.querySelector('#pp-url-errore');return {visibile:!e.hidden,testo:e.textContent,invalido:document.querySelector('#pp-url').getAttribute('aria-invalid')}})()`);
  verifica('video: avviso "usa http o https" visibile vicino al campo', err.visibile && /usa http o https/.test(err.testo) && err.invalido === 'true', err);
  await b.foto('6-video-senza-schema');
  await b.js(`document.querySelector('#pp-url').select()`); await b.tasto('Backspace', 0, false);
  await incolla('https://youtu.be/abc'); await attesa(100);
  await b.js(`(()=>{const i=document.querySelector('#pp-url');i.select();document.execCommand('insertText',false,'https://youtu.be/abc')})()`); await attesa(300);
  verifica('video: https://youtu.be/abc accettato e salvato', (await stato(b)).find((x) => x.id === id).url === 'https://youtu.be/abc');
  verifica('video: avviso sparito', await b.js(`document.querySelector('#pp-url-errore').hidden`));

  // ---------- punto 5: Stile dei pulsanti dichiarato ----------
  await b.tasto('t', 3, false); // Ctrl+Alt+T
  await attesa(400);
  const aiuto = await b.js(`(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const r=[...d.querySelectorAll('p.aiuto')].find(p=>/Riprova/.test(p.textContent));return r?.textContent})()`);
  verifica('pannello Tema: "Stile dei pulsanti" dichiara dove si vede', /Si vede su: «Riprova» del quiz in anteprima e pulsanti del campione/.test(aiuto ?? ''), aiuto);
  await b.js(`(()=>{const p=[...document.querySelectorAll('dialog[open] p.aiuto')].find(p=>/Riprova/.test(p.textContent));p.scrollIntoView({block:'center'})})()`); await attesa(300);
  await b.foto('5-tema-stile-pulsanti');
  console.log(b.log.filter((x) => /ECCEZIONE/i.test(x)));
} finally { b.chiudi(); }
const r = riepilogo(); process.exit(r.ko ? 1 : 0);
