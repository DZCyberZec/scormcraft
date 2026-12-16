// Comportamento delle impostazioni dei blocchi: funzioni pure che l'anteprima e il player chiamano (nessun DOM).
// Le impostazioni solo di aspetto (tono, stile, orientamento, numerazione...) sono descritte nel campo `effetto` del registro.

// Ordine di visualizzazione delle voci: indici in 0..n-1. Identita se `mescola` e spento; altrimenti permutazione
// deterministica per `seme` (il player passa un numero nuovo a ogni apertura).
export function ordineVoci(blocco, seme = 1) {
  const idx = Array.from({ length: blocco?.voci?.length ?? 0 }, (_, i) => i);
  if (blocco?.mescola !== true) return idx;
  let s = Number(seme) >>> 0; // mulberry32
  const caso = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

// Esito di una risposta: punti (solo se giusta), messaggio scelto, spiegazione.
export function esitoQuiz(blocco, voceId) {
  if (blocco?.tipo !== 'quiz' || !Array.isArray(blocco.voci)) return { ok: false, errore: 'Non e un quiz' };
  const voce = blocco.voci.find((v) => v.id === voceId);
  if (!voce) return { ok: false, errore: 'Risposta non trovata' };
  const corretta = voce.corretta === true;
  return {
    ok: true, corretta, punti: corretta ? blocco.punti : 0, messaggio: corretta ? blocco.messaggioGiusto : blocco.messaggioSbagliato,
    spiegazione: blocco.spiegazione, rispostaCorrettaId: blocco.voci.find((v) => v.corretta === true)?.id ?? null,
  };
}

// Fisarmonica: voci aperte all'inizio e effetto di un clic su una voce (`aperte` = id aperti ora).
export const vociAperteIniziali = (blocco) => (blocco?.tipo === 'fisarmonica' && blocco.apriPrima === true && blocco.voci?.length ? [blocco.voci[0].id] : []);
export function alternaVoce(blocco, aperte, voceId) {
  if (blocco?.tipo !== 'fisarmonica' || !blocco.voci.some((v) => v.id === voceId)) return aperte;
  if (aperte.includes(voceId)) return aperte.filter((id) => id !== voceId);
  return blocco.apertureMultiple === true ? [...aperte, voceId] : [voceId];
}
