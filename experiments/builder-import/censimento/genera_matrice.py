#!/usr/bin/env python3
"""Genera MATRICE-RISE.md da RISE.md e dai giudizi in matrice_dati.py.

Uso: python3 genera_matrice.py (da qualunque cartella).
Si ferma se manca un ID, se un riferimento al codice non si trova o se un "si/parziale" non ha evidenza.
"""
import re
from collections import Counter
from pathlib import Path

from matrice_dati import RIF, RIGHE, P1, DIP, TESTA, CODA

QUI = Path(__file__).resolve().parent
RADICE = QUI.parents[2]
VAL = {"s": "si", "p": "parziale", "n": "no", "?": "?", "-": "n.a."}
STATO = {"s": "si", "p": "parziale", "n": "no", "?": "non verificato"}


def risolvi(chiave, cache={}):
    percorso, modello = RIF[chiave]
    righe = cache.setdefault(percorso, (RADICE / percorso).read_text().splitlines())
    for n, riga in enumerate(righe, 1):
        if re.search(modello, riga):
            return f"{percorso}:{n}"
    raise SystemExit(f"riferimento non trovato: {chiave} ({modello} in {percorso})")


def censimento():
    voci = {}
    for riga in (QUI / "RISE.md").read_text().splitlines():
        if riga.startswith("| R-"):
            c = [x.strip() for x in riga.strip().strip("|").split(" | ")]
            voci[c[0]] = (c[1], c[-1])
    return voci


def main():
    voci = censimento()
    dati = {}
    for area, blocco in RIGHE.items():
        for riga in blocco.strip().splitlines():
            num, cap, stato, rif, dove, *resto = riga.split("|")
            ident = f"R-{area}-{num}"
            assert ident in voci and ident not in dati, f"ID ignoto o doppio: {ident}"
            assert len(cap) == 5 and set(cap) <= set(VAL), f"capacita errate: {ident}"
            chiavi = [k for k in rif.split(",") if k]
            assert stato in STATO and (stato in "n?" or chiavi), f"stato senza evidenza: {ident}"
            prio = resto[0] if resto else "3"
            dip = resto[1] if len(resto) > 1 else ""
            dati[ident] = dict(cap=cap, stato=stato, rif=chiavi, dove=dove, prio=prio, dip=dip)
    assert set(dati) == set(voci), f"mancano: {sorted(set(voci) - set(dati))}"
    assert len(P1) == 30 and len({i for i, _ in P1}) == 30
    for i, (ident, _) in enumerate(P1):
        dati[ident]["prio"] = "1"
    assert sum(d["prio"] == "1" for d in dati.values()) == 30, "righe P1 fuori elenco: " + str(
        [k for k, d in dati.items() if d["prio"] == "1" and k not in dict(P1)])

    cat = {k: "ESCLUDERE" if voci[k][1].startswith("specifica Articulate") else "RIPROPORRE" for k in voci}
    pr = lambda p: "-" if p == "0" else f"P{p}"

    out = [TESTA.strip(), "", "## Conteggi", ""]
    c_cat = Counter(cat.values())
    out += [f"Voci: {len(voci)}. RIPROPORRE {c_cat['RIPROPORRE']}, ESCLUDERE ecosistema {c_cat['ESCLUDERE']}.", ""]
    out += ["| Stato attuale | RIPROPORRE | ESCLUDERE (equivalente) | Totale |", "|---|---|---|---|"]
    for s, nome in STATO.items():
        a = sum(d["stato"] == s and cat[k] == "RIPROPORRE" for k, d in dati.items())
        b = sum(d["stato"] == s and cat[k] == "ESCLUDERE" for k, d in dati.items())
        out.append(f"| {nome} | {a} | {b} | {a + b} |")
    out += ["", "| Priorita | Voci |", "|---|---|"]
    c_p = Counter(d["prio"] for d in dati.values())
    out += [f"| {pr(p)} | {c_p[p]} |" for p in "1230"]
    out += ["", "| Capacita | si | parziale | no | ? | n.a. |", "|---|---|---|---|---|---|"]
    for i, nome in enumerate(["Crea", "Recupera", "Modifica", "Salva", "Riesporta"]):
        c = Counter(d["cap"][i] for d in dati.values())
        out.append(f"| {nome} | " + " | ".join(str(c[v]) for v in "spn?-") + " |")
    out += ["", "| Area | Voci | si | parziale | no | non verificato | P1 |", "|---|---|---|---|---|---|---|"]
    for area in RIGHE:
        d = [v for k, v in dati.items() if k.split("-")[1] == area]
        c = Counter(x["stato"] for x in d)
        out.append(f"| {area} | {len(d)} | {c['s']} | {c['p']} | {c['n']} | {c['?']} | {sum(x['prio'] == '1' for x in d)} |")

    out += ["", "## I 30 P1, in ordine di lavoro", "", "Fondamenta citate nelle dipendenze:", ""]
    out += [f"- **{k}**: {v}" for k, v in DIP.items()]
    out += ["", "| # | ID | Funzione | Stato | Recupera da Rise | Cosa fare | Dipende da |", "|---|---|---|---|---|---|---|"]
    prima = set()
    for i, (ident, dip) in enumerate(P1, 1):
        for x in re.findall(r"R-[A-Z]+-\d+", dip):
            assert x in prima, f"{ident} dipende da {x} che viene dopo"
        prima.add(ident)
        out.append(f"| {i} | {ident} | {voci[ident][0]} | {STATO[dati[ident]['stato']]} | {VAL[dati[ident]['cap'][1]]} | {dati[ident]['dove']} | {dip} |")
        dati[ident]["dip"] = dip

    out += ["", "## Matrice completa", ""]
    for area in RIGHE:
        out += [f"### {area}", "", "| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |",
                "|" + "---|" * 13]
        for k in voci:
            if k.split("-")[1] != area:
                continue
            d = dati[k]
            c = cat[k]
            if c == "ESCLUDERE":
                m = re.search(r"\(bisogno: (.*)\)", voci[k][1])
                c = "ESCLUDERE: legata all'ecosistema Articulate" + (f"; bisogno: {m[1]}" if m else "; nessun bisogno autonomo")
            out.append("| " + " | ".join([k, voci[k][0], c, STATO[d["stato"]], "; ".join(risolvi(x) for x in d["rif"]) or "-",
                                           *(VAL[x] for x in d["cap"]), d["dove"], pr(d["prio"]), d["dip"] or "-"]) + " |")
        out.append("")

    out += ["## Esclusioni (elenco breve)", ""]
    for k in voci:
        if cat[k] == "ESCLUDERE":
            m = re.search(r"\(bisogno: (.*)\)", voci[k][1])
            out.append(f"- {k} {voci[k][0]}: " + (f"resta il bisogno \"{m[1]}\"" if m else "nessun bisogno da conservare"))
    out += ["", CODA.strip(), ""]
    (QUI / "MATRICE-RISE.md").write_text("\n".join(out))
    print(f"{len(dati)} righe; categorie {dict(c_cat)}; stato {dict(Counter(d['stato'] for d in dati.values()))}; priorita {dict(c_p)}")


if __name__ == "__main__":
    main()
