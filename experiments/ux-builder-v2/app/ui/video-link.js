// Indirizzo del video -> cosa mostrare. Il builder non incorpora il video (nessun iframe): mostra il sito e un link sicuro per aprirlo.
// { host, href } solo per http/https; { demo: true } per il video dimostrativo del nucleo; null se vuoto o non apribile.
import { h } from './dom.js';

export function infoVideo(url) {
  if (typeof url !== 'string') return null;
  if (/^\s*demo:/i.test(url)) return { demo: true };
  try {
    const u = new URL(url.trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? { host: u.host, href: u.href } : null;
  } catch { return null; }
}

// Link "Apri il video" in una nuova scheda (rel=noopener); null se non c'e un indirizzo apribile.
export const linkVideo = (info) => info?.href && h('p', { classe: 'b-video-apri' },
  h('a', { href: info.href, target: '_blank', rel: 'noopener noreferrer' }, 'Apri il video', h('span', { classe: 'solo-lettori' }, ' (si apre in una nuova scheda)')),
  h('span', { classe: 'b-video-host' }, ` su ${info.host}`));
