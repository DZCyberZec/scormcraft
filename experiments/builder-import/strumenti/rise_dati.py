"""Legge i dati di corso di un export Rise estratto (sola lettura).

Uso: python3 -I rise_dati.py <cartella-estratta>   -> stampa il JSON decodificato.
Stessa regola dell'importatore (crates/scorm/src/rise.rs:40): __jsonp("...","<base64>").
"""
import base64, json, pathlib, re, sys

RX = re.compile(r'^\s*__jsonp\(\s*"[^"]*"\s*,\s*"([^"]*)"', re.S)


def carica(cartella):
    trovati = [p for p in pathlib.Path(cartella).rglob("*") if p.name.lower() == "runtime-data.js" and p.is_file() and not p.is_symlink()]
    for p in trovati:
        m = RX.match(p.read_text("utf-8", "replace"))
        if m:
            d = json.loads(base64.b64decode("".join(m.group(1).split())))
            if isinstance(d.get("course", {}).get("lessons"), list):
                return d
    raise SystemExit(f"nessun runtime-data.js Rise in {cartella}")


if __name__ == "__main__":
    json.dump(carica(sys.argv[1]), sys.stdout, ensure_ascii=False)
