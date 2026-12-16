import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json', '.mp4': 'video/mp4' };
export function servi(radice, porta) {
  const s = createServer((q, r) => {
    const p = join(radice, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    let st; try { st = statSync(p); if (!st.isFile() || !p.startsWith(radice)) throw 0; } catch { r.writeHead(404); return r.end(); }
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    const [a, b] = m ? [+m[1], m[2] ? +m[2] : st.size - 1] : [0, st.size - 1];
    r.writeHead(m ? 206 : 200, { 'Content-Type': TIPI[extname(p)] ?? 'application/octet-stream', 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes', ...(m && { 'Content-Range': `bytes ${a}-${b}/${st.size}` }) });
    createReadStream(p, { start: a, end: b }).pipe(r);
  });
  return new Promise((ok) => s.listen(porta, '127.0.0.1', () => ok(s)));
}
