"""Dove è finito ogni blocco Rise nel Course JSON importato (sola lettura).

Uso: python3 -I mappa_blocchi.py <cartella-estratta> <course.json>
Stampa TSV: n, tipo/variante, id Rise, slide (id), livello, cosa c'è, esito.
Nessun testo del corso in uscita: solo tipi, id e conteggi. Il collegamento è
ricostruito a posteriori cercando il testo del blocco nelle slide (l'importatore
non lo scrive): è un'euristica, non un riferimento conservato.
"""
import html, json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from rise_dati import carica  # noqa: E402

TAG = re.compile(r"<[^>]+>")


def norm(t):
    return " ".join(html.unescape(TAG.sub(" ", t or "")).split()).lower()


def stringhe(v, out):
    if isinstance(v, str):
        out.append(v)
    elif isinstance(v, list):
        for x in v: stringhe(x, out)
    elif isinstance(v, dict):
        for k, x in v.items():
            if k not in ("id", "targetId", "layerId", "objectId", "variableId"): stringhe(x, out)


def testo(v):
    out = []
    stringhe(v, out)
    return norm(" ".join(out))


def tipi(blocchi):
    r = []
    for b in blocchi:
        r.append(b["type"] if b["type"] != "container" else "contenitore(" + "+".join(tipi(b.get("children", []))) + ")")
    return r


def firma(b):
    """Testi del blocco Rise da cercare, dal più specifico."""
    cand = []
    for it in b.get("items") or []:
        for k in ("title", "heading", "paragraph", "description", "caption"):
            if isinstance(it.get(k), str): cand.append(norm(it[k]))
        for lato in ("front", "back"):
            v = it.get(lato)
            if isinstance(v, dict):
                for k in ("title", "description"):
                    if isinstance(v.get(k), str): cand.append(norm(v[k]))
            elif isinstance(v, str): cand.append(norm(v))
    return [c[:60] for c in cand if len(c) >= 8]


def principale():
    rise = carica(sys.argv[1])
    corso = json.load(open(sys.argv[2], encoding="utf-8"))
    luoghi = []  # (posizione, slide, livello o None, testo, tipi)
    pos = 0
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            base = {k: v for k, v in s.items() if k != "layers"}
            luoghi.append((pos, s, None, testo(base) + " " + norm(s.get("name")), tipi(s.get("blocks", []))))
            for i, l in enumerate(s.get("layers", [])):
                luoghi.append((pos, s, i, testo(l), tipi(l.get("blocks", []))))
            pos += 1
    n, ultimo = 0, 0  # l'ordine Rise è l'ordine delle slide: si cerca solo in avanti
    print(f"# slide nel corso: {pos}")
    print("n\ttipo\tid_rise\tslide\tlivello\tcontenuto\tslide_tipo\tlivelli\tvoci\tesito")
    for lez in rise["course"]["lessons"]:
        for b in lez.get("items") or []:
            n += 1
            k = f'{b.get("type")}/{b.get("variant")}'
            if b.get("type") == "divider":
                print(f"{n}\t{k}\t{b.get('id')}\t-\t-\t-\t-\t-\t-\t{'taglia la slide' if b.get('variant') == 'continue' else 'ignorato'}")
                continue
            f = firma(b)
            trovati = [(s, li, t) for c in f for (q, s, li, x, t) in luoghi if q >= ultimo and c in x]
            gemelli = len({id(s) for c in f[:1] for (q, s, li, x, t) in luoghi if c in x})
            if not trovati:
                print(f"{n}\t{k}\t{b.get('id')}\t?\t?\t?\t?\t?\t{len(b.get('items') or [])}\tnon trovato per testo ({len(f)} firme)")
                continue
            s, li, t = trovati[0]
            if gemelli <= 1:  # un testo ripetuto (titoli uguali) non sposta il punto di ricerca
                ultimo = next(q for (q, x, *_r) in luoghi if x is s)
            # Le voci di un'interazione: quante finiscono in livelli diversi della stessa slide.
            livelli = sorted({x[1] for x in trovati if x[0] is s and x[1] is not None})
            print(f"{n}\t{k}\t{b.get('id')}\t{s['id']}\t{li if li is not None else 'base'}\t{'+'.join(t)}\t{s['type']}\t{len(s.get('layers', []))}\t{len(b.get('items') or [])}\tvoci in livelli {livelli}{' (AMBIGUO: testo presente in %d slide)' % gemelli if gemelli > 1 else ''}" if livelli else
                  f"{n}\t{k}\t{b.get('id')}\t{s['id']}\t{li if li is not None else 'base'}\t{'+'.join(t)}\t{s['type']}\t{len(s.get('layers', []))}\t{len(b.get('items') or [])}\tnella base{' (AMBIGUO: testo presente in %d slide)' % gemelli if gemelli > 1 else ''}")


if __name__ == "__main__":
    principale()
