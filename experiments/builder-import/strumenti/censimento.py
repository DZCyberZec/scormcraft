"""Censimento di un export Rise estratto: solo tipi e conteggi, nessun testo (sola lettura).

Uso: python3 -I censimento.py <cartella-estratta> [...]  -> una riga JSON per cartella.
"""
import collections, json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from rise_dati import carica  # noqa: E402


def media_in(v, conta):
    """Conta video, audio, immagini (non di default) e allegati sotto v."""
    if isinstance(v, dict):
        m = v.get("media")
        if isinstance(m, dict):
            if "video" in m: conta["video"] += 1
            if "audio" in m: conta["audio"] += 1
            if "attachment" in m: conta["allegati"] += 1
            img = m.get("image")
            if isinstance(img, dict) and img.get("sourcedFrom") != "DEFAULT": conta["immagini"] += 1
            if "embed" in m: conta["embed"] += 1
        for k, x in v.items():
            if k != "media": media_in(x, conta)
    elif isinstance(v, list):
        for x in v: media_in(x, conta)


def censisci(cartella):
    d = carica(cartella)
    c = d["course"]
    lezioni = collections.Counter(l.get("type") for l in c["lessons"])
    blocchi, voci, quiz, conta = collections.Counter(), collections.defaultdict(list), collections.Counter(), collections.Counter()
    ids = {"blocchi_con_id": 0, "blocchi": 0, "voci_con_id": 0, "voci": 0}
    for l in c["lessons"]:
        for b in l.get("items") or []:
            k = f'{b.get("type")}/{b.get("variant")}'
            blocchi[k] += 1
            ids["blocchi"] += 1; ids["blocchi_con_id"] += bool(b.get("id"))
            items = b.get("items") or []
            for it in items:
                ids["voci"] += 1; ids["voci_con_id"] += bool(isinstance(it, dict) and it.get("id"))
            if b.get("type") in ("interactive", "gallery"):
                voci[k].append(len([i for i in items if not i.get("isHidden")]))
            if b.get("type") == "knowledgeCheck":
                for it in items:
                    quiz[it.get("type")] += 1
            media_in(b, conta)
    es = c.get("exportSettings") or {}
    return {
        "cartella": pathlib.Path(cartella).name,
        "lezioni": dict(lezioni),
        "blocchi": dict(sorted(blocchi.items())),
        "voci_per_interazione": {k: v for k, v in sorted(voci.items())},
        "quiz": dict(quiz),
        "media": dict(conta),
        "id": ids,
        "navigazione": c.get("navigationMode") or (c.get("navigation") or {}).get("mode"),
        "completamento": es.get("completionPercentage"),
        "lingua": (d.get("labelSet") or {}).get("iso639Code"),
    }


if __name__ == "__main__":
    for a in sys.argv[1:]:
        print(json.dumps(censisci(a), ensure_ascii=False))
