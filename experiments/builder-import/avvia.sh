#!/bin/sh
# Compila ciò che serve, avvia il ponte e apre il builder (macOS). Ctrl+C per spegnere.
#   PORTA=4600  SENZA_BROWSER=1  CARGO_TARGET_DIR=...  SCORMCRAFT_PLAYER_DIR=... (player già compilato da questo ramo)
set -e
PORTA="${PORTA:-4600}"
RADICE="$(cd "$(dirname "$0")/../.." && pwd)"
PATH="$HOME/.cargo/bin:$PATH"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$RADICE/target}"
cd "$RADICE"
cargo build --release -p scormcraft-cli --bin scormcraft
export SCORMCRAFT_BIN="$CARGO_TARGET_DIR/release/scormcraft"
if [ -z "$SCORMCRAFT_PLAYER_DIR" ]; then
  # Il player che finisce nel pacchetto esportato si compila da questo ramo.
  (cd apps/player-web && dx build --platform web --profile player --locked)
  export SCORMCRAFT_PLAYER_DIR="$CARGO_TARGET_DIR/dx/scormcraft-player-web/release/web/public"
fi
URL="http://127.0.0.1:$PORTA/app/index.html"
[ -z "$SENZA_BROWSER" ] && (sleep 1; open "$URL") &
exec python3 -I experiments/builder-import/ponte/ponte.py --porta "$PORTA"
