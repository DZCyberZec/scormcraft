#!/bin/sh
# Avvia il prototipo in locale e apre il browser (macOS). Ctrl+C per spegnere il server.
# Porta diversa: PORTA=4180 ./avvia-builder.sh   Senza aprire il browser: SENZA_BROWSER=1 ./avvia-builder.sh
# Serve la cartella ux-builder-v2 (non solo app/): la pagina legge anche core/.
PORTA="${PORTA:-4175}"
cd "$(dirname "$0")" || exit 1
URL="http://127.0.0.1:$PORTA/app/index.html"
[ -z "$SENZA_BROWSER" ] && (sleep 1; open "$URL") &
echo "Builder su $URL  (Ctrl+C per fermare)"
exec python3 -m http.server "$PORTA" --bind 127.0.0.1
