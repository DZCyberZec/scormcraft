# Punto 28 - prefers-reduced-motion emulato davvero

- Data: 2026-12-15. Esito: **superato**, la preferenza è stata emulata (non simulata copiando le regole).
- Metodo: Chrome 159 headless con profilo dedicato (`--headless=new --remote-debugging-port=9333 --user-data-dir=<temp>`), separato dal Chrome dell'utente. Piccolo script Node senza dipendenze (WebSocket nativo di Node 26): apre la pagina, misura, chiama `Emulation.setEmulatedMedia` con `{ name: "prefers-reduced-motion", value: "reduce" }` e rimisura. A fine prova il Chrome headless è stato spento.
- Server: `demo/` su 127.0.0.1:4173.

Il cuore dello script:

```js
await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
```

| Pagina | Misura (stile calcolato) | Senza preferenza | Con `reduce` |
|---|---|---|---|
| `player-solo.html` | `matchMedia('(prefers-reduced-motion: reduce)')` | false | **true** |
| `player-solo.html` | `animation-name` del testo della carta girata (`.pl-anima .pl-card-testo`) | `pl-appari` | **none** |
| `player-solo.html` | `transition-duration` del chevron della fisarmonica | 0.2s | **0s** |
| `index.html` (editor) | `transition-duration` del toast | 0.2s | **0s** |
| `index.html` (editor) | `transition-duration` del chevron dei capitoli dell'indice | 0.15s | **0s** |

Conclusione: con la preferenza attiva né il player né l'editor animano. Resta da dire che `scrollIntoView` usa `behavior: "auto"` quando `matchMedia` lo richiede (`menoMoto` in `editor.js`), non misurato qui.
