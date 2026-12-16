#!/bin/sh
# Avvia la demo in locale e apre il browser (macOS). Ctrl+C per spegnere il server.
# Porta diversa: PORTA=4180 ./avvia-demo.sh   Senza aprire il browser: SENZA_BROWSER=1 ./avvia-demo.sh
PORTA="${PORTA:-4173}"
cd "$(dirname "$0")/demo" || exit 1
[ -z "$SENZA_BROWSER" ] && (sleep 1; open "http://127.0.0.1:$PORTA") &
echo "Demo su http://127.0.0.1:$PORTA  (Ctrl+C per fermare)"
exec python3 -m http.server "$PORTA" --bind 127.0.0.1
