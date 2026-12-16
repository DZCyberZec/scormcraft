// Ingresso unico: il builder da zero, oppure (index.html?importato=<id>) lo stesso builder sopra un corso importato.
await import(new URLSearchParams(location.search).has('importato') ? './ui/importato/modalita.js' : './main.js');
