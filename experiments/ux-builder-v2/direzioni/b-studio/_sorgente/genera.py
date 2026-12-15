#!/usr/bin/env python3
"""Genera le schermate statiche della direzione B "Studio".
Serve solo a non ripetere sprite e frammenti uguali in ogni file; l'output e HTML+CSS puro.
Uso: python3 _sorgente/genera.py   (dalla cartella b-studio)"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent

# ---------------------------------------------------------------- icone proprie (griglia 24)
ICONS = {
    "book": '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    "library": '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><path d="M16.5 13v7M13 16.5h7"/>',
    "theme": '<circle cx="12" cy="12" r="8"/><path class="f" d="M12 4a8 8 0 0 1 0 16z"/>',
    "template": '<rect x="4" y="4" width="16" height="16" rx="2.2"/><path d="M4 10h16M10 10v10"/>',
    "undo": '<path d="M8 5 4 9l4 4"/><path d="M4 9h9a6 6 0 0 1 0 12h-3"/>',
    "redo": '<path d="m16 5 4 4-4 4"/><path d="M20 9h-9a6 6 0 0 0 0 12h3"/>',
    "eye": '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    "search": '<circle cx="11" cy="11" r="6.2"/><path d="m16 16 4.2 4.2"/>',
    "desktop": '<rect x="3" y="4" width="18" height="12" rx="2.2"/><path d="M9 20h6M12 16v4"/>',
    "phone": '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M11 18.5h2"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "trash": '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
    "copy": '<rect x="8" y="8" width="12" height="12" rx="2.2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    "up": '<path d="M12 19V5M6 11l6-6 6 6"/>',
    "down": '<path d="M12 5v14M6 13l6 6 6-6"/>',
    "grip": '<circle class="f" cx="9" cy="6" r="1.4"/><circle class="f" cx="15" cy="6" r="1.4"/><circle class="f" cx="9" cy="12" r="1.4"/><circle class="f" cx="15" cy="12" r="1.4"/><circle class="f" cx="9" cy="18" r="1.4"/><circle class="f" cx="15" cy="18" r="1.4"/>',
    "close": '<path d="m6 6 12 12M18 6 6 18"/>',
    "chev": '<path d="m6 9 6 6 6-6"/>',
    "chevr": '<path d="m9 6 6 6-6 6"/>',
    "check": '<path d="m5 12.5 4.5 4.5L19 7"/>',
    "more": '<circle class="f" cx="5.5" cy="12" r="1.6"/><circle class="f" cx="12" cy="12" r="1.6"/><circle class="f" cx="18.5" cy="12" r="1.6"/>',
    "play": '<path class="f" d="M8 5v14l11-7z"/>',
    "image": '<rect x="3" y="5" width="18" height="14" rx="2.2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    "heading": '<path d="M5 6h14M12 6v13M9 19h6"/>',
    "para": '<path d="M4 6h16M4 11h16M4 16h10"/>',
    "list": '<circle class="f" cx="5" cy="7" r="1.4"/><circle class="f" cx="5" cy="12" r="1.4"/><circle class="f" cx="5" cy="17" r="1.4"/><path d="M10 7h10M10 12h10M10 17h7"/>',
    "alert": '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle class="f" cx="12" cy="7.8" r="1.1"/>',
    "cards": '<rect x="3" y="6" width="5.6" height="12" rx="1.4"/><rect x="9.2" y="6" width="5.6" height="12" rx="1.4"/><rect x="15.4" y="6" width="5.6" height="12" rx="1.4"/>',
    "accordion": '<rect x="4" y="4" width="16" height="5" rx="1.6"/><path d="M4 13h16M4 18h16"/>',
    "flash": '<rect x="3" y="8" width="14" height="11" rx="2.2"/><path d="M7 4.5h12a2 2 0 0 1 2 2V15"/>',
    "quiz": '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1.1.9-1.1 1.7"/><circle class="f" cx="12" cy="16.6" r="1"/>',
    "divider": '<path d="M4 12h4M10.5 12h3M16 12h4"/>',
    "video": '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path class="f" d="m10.5 9.2 4.6 2.8-4.6 2.8z"/>',
    "swap": '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    "sliders": '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    "folder": '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    "cmd": '<path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zm0 0h6m-6 0v6m6-6V6.5A2.5 2.5 0 1 1 17.5 9H15zm0 0v6m0 0h2.5a2.5 2.5 0 1 1-2.5 2.5V15zm0 0H9m0 0v2.5A2.5 2.5 0 1 1 6.5 15H9z"/>',
    "bulb": '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
}


def ic(name, cls=""):
    c = "i " + cls if cls else "i"
    return f'<svg class="{c}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'


def sprite():
    return ""  # le icone sono inline: un solo file per schermata, nessun riferimento esterno


# ---------------------------------------------------------------- miniature dei 12 blocchi (96x60)
INK, GR, LT, TEAL, AMB = "#1B1E25", "#C5CAD5", "#E3E6EC", "#0F6E6A", "#E8A317"


def thumb(inner):
    return f'<svg viewBox="0 0 96 60" aria-hidden="true">{inner}</svg>'


THUMBS = {
    "titolo": thumb(f'<rect x="12" y="16" width="62" height="9" rx="2" fill="{INK}"/><rect x="12" y="32" width="40" height="4" rx="2" fill="{GR}"/>'),
    "paragrafo": thumb("".join(f'<rect x="12" y="{14 + i * 8}" width="{w}" height="4" rx="2" fill="{GR}"/>' for i, w in enumerate([72, 68, 72, 60, 40]))),
    "immagine": thumb(f'<rect x="10" y="9" width="76" height="42" rx="5" fill="{LT}"/><circle cx="30" cy="22" r="5" fill="{AMB}"/><path d="M10 44l24-14 16 10 14-9 22 12v8a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="{TEAL}"/>'),
    "immagine e testo": thumb(f'<rect x="9" y="12" width="36" height="36" rx="4" fill="{LT}"/><path d="M9 38l12-8 10 6 6-4 8 6v6a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z" fill="{TEAL}"/><circle cx="20" cy="22" r="3.5" fill="{AMB}"/><rect x="52" y="14" width="30" height="6" rx="2" fill="{INK}"/>' + "".join(f'<rect x="52" y="{26 + i * 7}" width="{w}" height="3.5" rx="1.75" fill="{GR}"/>' for i, w in enumerate([32, 28, 32, 20]))),
    "video dimostrativo": thumb(f'<rect x="8" y="9" width="80" height="42" rx="5" fill="{INK}"/><circle cx="48" cy="30" r="12" fill="#D4F25A"/><path d="M44.5 24v12l10-6z" fill="{INK}"/><rect x="14" y="44" width="48" height="2.5" rx="1.25" fill="#4A4F5B"/><rect x="14" y="44" width="20" height="2.5" rx="1.25" fill="#D4F25A"/>'),
    "avviso": thumb(f'<rect x="8" y="14" width="80" height="32" rx="5" fill="#FFF4D9"/><rect x="8" y="14" width="4" height="32" rx="2" fill="#B26B00"/><circle cx="24" cy="30" r="6" fill="#B26B00"/><rect x="23" y="26" width="2" height="5" rx="1" fill="#fff"/><circle cx="24" cy="33.4" r="1.1" fill="#fff"/><rect x="36" y="23" width="40" height="4" rx="2" fill="#7A5200"/><rect x="36" y="32" width="32" height="3.5" rx="1.75" fill="#D9B46B"/>'),
    "elenco": thumb("".join(f'<circle cx="16" cy="{15 + i * 12}" r="2.6" fill="{TEAL}"/><rect x="26" y="{13 + i * 12}" width="{w}" height="4" rx="2" fill="{GR}"/>' for i, w in enumerate([52, 44, 56, 36]))),
    "schede": thumb("".join(f'<rect x="{8 + i * 28}" y="12" width="24" height="36" rx="4" fill="#fff" stroke="{GR}"/><rect x="{8 + i * 28}" y="12" width="24" height="14" rx="4" fill="{c}"/><rect x="{12 + i * 28}" y="32" width="16" height="3" rx="1.5" fill="{INK}"/><rect x="{12 + i * 28}" y="39" width="12" height="3" rx="1.5" fill="{GR}"/>' for i, c in enumerate([TEAL, AMB, "#5A6AD6"]))),
    "fisarmonica": thumb(f'<rect x="10" y="9" width="76" height="12" rx="3" fill="#fff" stroke="{GR}"/><rect x="10" y="24" width="76" height="20" rx="3" fill="{LT}"/><rect x="16" y="28" width="30" height="4" rx="2" fill="{INK}"/><rect x="16" y="36" width="52" height="3" rx="1.5" fill="{GR}"/><rect x="10" y="47" width="76" height="8" rx="3" fill="#fff" stroke="{GR}"/><path d="M74 13.5l3 3 3-3" stroke="{INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
    "flashcard": thumb(f'<rect x="20" y="8" width="62" height="38" rx="5" fill="{GR}"/><rect x="12" y="14" width="62" height="38" rx="5" fill="#fff" stroke="{GR}"/><rect x="26" y="28" width="34" height="5" rx="2.5" fill="{INK}"/><rect x="26" y="37" width="22" height="3.5" rx="1.75" fill="{GR}"/><circle cx="66" cy="22" r="5" fill="{TEAL}"/><path d="M64 22h4m-1.6-1.6L68 22l-1.6 1.6" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    "quiz a risposta singola": thumb(f'<rect x="12" y="8" width="56" height="5" rx="2.5" fill="{INK}"/><rect x="12" y="17" width="72" height="10" rx="4" fill="#fff" stroke="{GR}"/><circle cx="19" cy="22" r="2.6" fill="none" stroke="{GR}" stroke-width="1.4"/><rect x="12" y="29" width="72" height="10" rx="4" fill="#E3F2F1" stroke="{TEAL}"/><circle cx="19" cy="34" r="2.9" fill="{TEAL}"/><rect x="12" y="41" width="72" height="10" rx="4" fill="#fff" stroke="{GR}"/><circle cx="19" cy="46" r="2.6" fill="none" stroke="{GR}" stroke-width="1.4"/><rect x="26" y="20.5" width="30" height="3" rx="1.5" fill="{GR}"/><rect x="26" y="32.5" width="38" height="3" rx="1.5" fill="{TEAL}"/><rect x="26" y="44.5" width="26" height="3" rx="1.5" fill="{GR}"/>'),
    "separatore": thumb(f'<rect x="12" y="29" width="30" height="2" rx="1" fill="{GR}"/><circle cx="48" cy="30" r="2.4" fill="{INK}"/><rect x="54" y="29" width="30" height="2" rx="1" fill="{GR}"/>'),
}

BLOCKS = [  # nome, icona, categoria, descrizione
    ("Titolo", "heading", "Testo", "Un titolo di sezione che organizza la lezione."),
    ("Paragrafo", "para", "Testo", "Testo corrente con grassetto, corsivo e link."),
    ("Immagine", "image", "Media", "Una foto o un'illustrazione con didascalia."),
    ("Immagine e testo", "image", "Media", "Un'immagine accanto a un breve testo."),
    ("Video dimostrativo", "video", "Media", "Un video da guardare dentro la lezione."),
    ("Avviso", "alert", "Testo", "Mette in evidenza un punto da ricordare."),
    ("Elenco", "list", "Testo", "Punti elencati o numerati."),
    ("Schede", "cards", "Interazioni", "Affianca contenuti brevi, da scoprire uno alla volta."),
    ("Fisarmonica", "accordion", "Interazioni", "Voci con titolo e testo che si aprono al clic."),
    ("Flashcard", "flash", "Interazioni", "Carte da girare per allenare la memoria."),
    ("Quiz a risposta singola", "quiz", "Verifica", "Una domanda, tre o più risposte, una sola è giusta."),
    ("Separatore", "divider", "Struttura", "Una pausa visiva tra due parti."),
]
THUMB_KEY = {"Titolo": "titolo", "Paragrafo": "paragrafo", "Immagine": "immagine", "Immagine e testo": "immagine e testo", "Video dimostrativo": "video dimostrativo", "Avviso": "avviso", "Elenco": "elenco", "Schede": "schede", "Fisarmonica": "fisarmonica", "Flashcard": "flashcard", "Quiz a risposta singola": "quiz a risposta singola", "Separatore": "separatore"}

# ---------------------------------------------------------------- frammenti comuni
MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" fill="none" stroke="#12150A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="#12150A"/></svg>'


def topbar(device="desktop", sel=False):
    d = "true" if device == "desktop" else "false"
    p = "false" if device == "desktop" else "true"
    return f'''<header class="topbar">
  <div class="tb-left">
    <div class="mark" title="Studio">{MARK}</div>
    <div class="crumb"><span>Sicurezza al videoterminale</span>{ic("chevr", "sm")}<span>1 Fondamenti</span>{ic("chevr", "sm")}<b>Postura corretta</b></div>
    <span class="saved"><i></i>Salvato</span>
  </div>
  <div class="seg" role="group" aria-label="Anteprima del dispositivo">
    <button aria-pressed="{d}">{ic("desktop")}Desktop</button>
    <button aria-pressed="{p}">{ic("phone")}Smartphone</button>
  </div>
  <div class="tb-right">
    <button class="cmdk" aria-label="Comandi">{ic("search", "sm")}<span>Cerca un comando</span><kbd>⌘K</kbd></button>
    <button class="ibtn" aria-label="Annulla">{ic("undo")}</button>
    <button class="ibtn" aria-label="Ripristina" disabled>{ic("redo")}</button>
    <button class="btn">{ic("eye", "sm")}Anteprima</button>
    <button class="btn primary">Pubblica</button>
  </div>
</header>'''


def rail(active=None, tip=None):
    items = [("book", "Lezioni"), ("library", "Libreria"), None, ("theme", "Tema"), ("template", "Modelli")]
    out = []
    for it in items:
        if it is None:
            out.append("<hr>")
            continue
        n, label = it
        pr = "true" if active == label else "false"
        t = f'<span class="tip">{label} · L</span>' if tip == label else ""
        h = ' class="h"' if tip == label else ""
        out.append(f'<button{h} aria-label="{label}" aria-pressed="{pr}">{ic(n, "lg")}{t}</button>')
    return '<nav class="float rail" aria-label="Strumenti">' + "".join(out) + "</nav>"


def tile(b, on=False):
    name, icn, cat, desc = b
    return f'<button class="tile{" on" if on else ""}"><span class="th">{THUMBS[THUMB_KEY[name]]}</span><span class="n">{name}</span></button>'


def library(on="Quiz a risposta singola", query=""):
    cats = ["Tutti", "Testo", "Media", "Interazioni", "Verifica", "Struttura"]
    counts = {"Tutti": 12, "Testo": 4, "Media": 3, "Interazioni": 3, "Verifica": 1, "Struttura": 1}
    chips = "".join(f'<button class="chip" aria-pressed="{"true" if c == "Tutti" else "false"}">{c}</button>' for c in cats)
    cur = next(b for b in BLOCKS if b[0] == on)
    return f'''<section class="float fly" style="width:468px" aria-label="Libreria dei blocchi">
  <div class="fly-h"><h2>Libreria dei blocchi</h2><button class="ibtn" aria-label="Chiudi">{ic("close", "sm")}</button></div>
  <div class="search focus">{ic("search", "sm")}<span>{query or "Cerca un blocco"}</span><kbd>/</kbd></div>
  <div class="chips">{chips}</div>
  <div class="grid">{"".join(tile(b, b[0] == on) for b in BLOCKS)}</div>
  <div class="peek"><div class="th">{THUMBS[THUMB_KEY[cur[0]]]}</div><div><b>{cur[0]}</b><p>{cur[3]}</p><div class="go"><kbd>↵</kbd> inserisce dopo il blocco selezionato</div></div></div>
</section>'''


def lessons():
    def row(num, name, cur=False):
        return f'<div class="row{" cur" if cur else ""}"><span class="num">{num}</span><span>{name}</span><span class="more">{ic("more", "sm")}</span></div>'
    return f'''<section class="float fly" style="width:232px" aria-label="Lezioni">
  <div class="fly-h"><h2>Lezioni</h2><button class="ibtn" aria-label="Chiudi">{ic("close", "sm")}</button></div>
  <div class="tree">
    <h3><span>1 Fondamenti</span></h3>
    {row("1.1", "Introduzione")}{row("1.2", "Postura corretta", True)}{row("1.3", "Illuminazione")}
    <div class="add">{ic("plus", "sm")}Nuova lezione</div>
    <h3><span>2 Pause e movimento</span></h3>
    {row("2.1", "La regola dei 15 minuti")}{row("2.2", "Esercizi alla scrivania")}
    <div class="add">{ic("plus", "sm")}Nuova lezione</div>
  </div>
  <div class="fly-f"><button class="btn">{ic("folder", "sm")}Nuovo capitolo</button></div>
</section>'''


def barra(tipo, icona, first=False, last=False, extra_class=""):
    d1 = " disabled" if first else ""
    d2 = " disabled" if last else ""
    return f'''<div class="bar" role="toolbar" aria-label="Barra del blocco {tipo}">
  <span class="ibtn grip" aria-hidden="true">{ic("grip", "sm")}</span>
  <span class="type">{ic(icona, "sm")}{tipo}{ic("chev", "sm")}</span>
  <span class="sep"></span>
  <button class="ibtn" aria-label="Sposta su"{d1}>{ic("up")}</button>
  <button class="ibtn" aria-label="Sposta giù"{d2}>{ic("down")}</button>
  <span class="sep"></span>
  <button class="ibtn" aria-label="Duplica">{ic("copy")}</button>
  <button class="ibtn danger" aria-label="Elimina">{ic("trash")}</button>
  <button class="ibtn" aria-label="Altro">{ic("more")}</button>
</div>'''


def page(inner, device="desktop", flush=False, label=True):
    ph = "phone" if device == "phone" else ""
    fl = " flush" if flush else ""
    lab = '<div class="plabel"><b>Pagina</b><span>' + ("Smartphone · 390" if device == "phone" else "Desktop · 720") + "</span></div>"
    return f'<div class="stage {ph}{fl}">{lab}<div class="page"><i class="crop tl"></i><i class="crop tr"></i>{inner}</div></div>'


def shell(title, body, device="desktop", sel=False):
    return f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio - {title}</title>
<link rel="stylesheet" href="studio.css">
</head>
<body>
<div class="app">
{topbar(device)}
<main class="canvas">
{body}
</main>
</div>
</body>
</html>
'''


# ---------------------------------------------------------------- contenuti della lezione
HEADER = '<header class="hdr"><h1>Postura corretta al videoterminale</h1></header>'
H2 = '<section class="blk tight"><h2>Perché la postura conta</h2></section>'
P1 = '<section class="blk"><p>Chi lavora al videoterminale per più di venti ore a settimana mantiene la stessa posizione per ore. Una postura scorretta carica collo, spalle e zona lombare e, nel tempo, può causare disturbi muscolo-scheletrici.</p></section>'

ILLU = """<svg viewBox="0 0 160 120" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="160" height="120" fill="#E3F2F1"/><rect y="100" width="160" height="20" fill="#CBE5E3"/><rect x="96" y="64" width="56" height="5" rx="2" fill="#1B1E25"/><rect x="104" y="69" width="4" height="31" fill="#1B1E25"/><rect x="142" y="69" width="4" height="31" fill="#1B1E25"/><rect x="112" y="32" width="34" height="23" rx="3" fill="#1B1E25"/><rect x="115" y="35" width="28" height="17" rx="1.5" fill="#D4F25A"/><path d="M129 55v9" stroke="#1B1E25" stroke-width="3"/><path d="M40 78h30M40 52v26M60 78v22" stroke="#B26B00" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="50" cy="26" r="9" fill="#F2B880"/><path d="M50 38v32h28v28M50 48l36 8" stroke="#0F6E6A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M68 70v-8h-8" stroke="#1B1E25" stroke-width="1.6" fill="none"/><text x="82" y="88" font-family="ui-monospace,Menlo,monospace" font-size="9" font-weight="700" fill="#1B1E25">90°</text></svg>"""

IMGTXT_INNER = f'''<div class="imgtxt"><div class="ph">{ILLU}</div><div><h3>La regola dei 90 gradi</h3><p style="font-size:15.5px">Gomiti, anche e ginocchia formano angoli di circa 90 gradi. Lo schermo è davanti a te, con il bordo superiore all'altezza degli occhi.</p></div></div>'''
CALLOUT = f'<section class="blk"><div class="callout">{ic("alert")}<div><b>Da ricordare</b><p>Ogni due ore di lavoro continuo, fai una pausa di 15 minuti lontano dallo schermo.</p></div></div></section>'


def accordion(open_idx=1, edit=True):
    voci = [
        ("Sedia", "Regola l'altezza in modo che i piedi poggino a terra e le cosce siano orizzontali. Lo schienale sostiene la zona lombare."),
        ("Schermo", "Distanza di circa 50-70 cm, bordo superiore all'altezza degli occhi, nessun riflesso diretto di finestre o lampade."),
        ("Tastiera e mouse", "Avambracci appoggiati, polsi in linea con l'avambraccio. Il mouse sta vicino alla tastiera."),
        ("Pause", "Quindici minuti ogni centoventi di lavoro continuo."),
    ]
    out = []
    for i, (t, b) in enumerate(voci):
        op = i == open_idx
        tools = ""
        if edit:
            tools = f'<span class="tools"><span>{ic("up", "sm")}</span><span>{ic("down", "sm")}</span><span>{ic("copy", "sm")}</span><span class="d">{ic("trash", "sm")}</span></span>' if op else f'<span class="tools"><span>{ic("trash", "sm")}</span></span>'
        title = f'{t}<span class="caret"></span>' if op else t
        body = f'<div class="body">{b}</div>' if op else ""
        out.append(f'<div class="it{" open" if op else ""}"><div class="hd"><span class="grp">{ic("grip", "sm")}</span><span class="t">{title}</span>{tools}<span class="ch">{ic("chev")}</span></div>{body}</div>')
    out.append(f'<div class="addit">{ic("plus", "sm")}Aggiungi voce</div>')
    return '<div class="acc">' + "".join(out) + "</div>"


def quiz():
    q = "Qual è la posizione corretta dello schermo rispetto agli occhi?"
    ans = [
        ("Il bordo superiore dello schermo è all'altezza degli occhi", "ok"),
        ("Lo schermo è più in alto degli occhi, per tenere la testa sollevata", "edit"),
        ("Lo schermo è di lato e si ruota il collo per guardarlo", ""),
    ]
    rows = []
    for i, (t, st) in enumerate(ans):
        rad = f'<span class="rad">{ic("check", "sm")}</span>'
        tag = '<span class="tag">Corretta</span>' if st == "ok" else ""
        cur = '<span class="caret"></span>' if st == "edit" else ""
        rows.append(f'<div class="ans {st}"><span class="grp">{ic("grip", "sm")}</span>{rad}<span class="t">{t}{cur}</span>{tag}<span class="del">{ic("trash", "sm")}</span></div>')
    rows.append(f'<div class="ans add">{ic("plus", "sm")}Aggiungi risposta</div>')
    return f'<div class="quiz"><div class="qh">{ic("quiz", "sm")}Quiz · risposta singola</div><div class="q">{q}<span class="caret" style="display:none"></span></div>{"".join(rows)}</div>'


def pp_quiz():
    return f'''<aside class="pp" aria-label="Proprietà del quiz">
  <div class="pp-h"><div class="tt"><b>Risposta B</b><small>nel quiz «Posizione dello schermo»</small></div><button class="ibtn" aria-label="Chiudi">{ic("close", "sm")}</button></div>
  <div class="pp-s"><h4>Azioni sulla risposta</h4>
    <div class="acts">
      <button class="act">{ic("check", "sm")}Corretta</button>
      <button class="act">{ic("up", "sm")}Su</button>
      <button class="act">{ic("down", "sm")}Giù</button>
      <button class="act danger">{ic("trash", "sm")}Elimina</button>
    </div>
  </div>
  <div class="pp-s"><h4>Quiz</h4>
    <div class="fld"><span>Mescola le risposte</span><span class="sw"></span></div>
    <div class="fld"><span>Mostra subito l'esito<small>Dopo ogni risposta</small></span><span class="sw on"></span></div>
    <div class="fld"><span>Tentativi</span><span class="mini-seg"><span>1</span><span class="on">2</span><span>Più</span></span></div>
    <div class="fld"><span>Punti</span><span class="step"><button aria-label="Meno">−</button><b>1</b><button aria-label="Più">+</button></span></div>
  </div>
  <div class="pp-s"><h4>Messaggio se sbagliata</h4><div class="inp">Riguarda la regola dei 90 gradi e riprova.</div></div>
  <div class="pp-f"><kbd>Esc</kbd> chiude il pannello</div>
</aside>'''


def pp_acc():
    return f'''<aside class="pp" aria-label="Proprietà della fisarmonica">
  <div class="pp-h"><div class="tt"><b>Voce 2 · Schermo</b><small>nella fisarmonica «Controlli iniziali»</small></div><button class="ibtn" aria-label="Chiudi">{ic("close", "sm")}</button></div>
  <div class="pp-s"><h4>Azioni sulla voce</h4>
    <div class="acts">
      <button class="act">{ic("up", "sm")}Su</button>
      <button class="act">{ic("down", "sm")}Giù</button>
      <button class="act">{ic("copy", "sm")}Duplica</button>
      <button class="act danger">{ic("trash", "sm")}Elimina</button>
    </div>
  </div>
  <div class="pp-s"><h4>Fisarmonica</h4>
    <div class="fld"><span>Una voce aperta alla volta</span><span class="sw on"></span></div>
    <div class="fld"><span>Prima voce già aperta</span><span class="sw"></span></div>
    <div class="fld"><span>Stile</span><span class="mini-seg"><span class="on">Riquadro</span><span>Linee</span></span></div>
  </div>
  <div class="pp-f"><kbd>Esc</kbd> chiude il pannello</div>
</aside>'''


def sel_block(inner, tipo, icona, panel="", first=False, last=False, tether=False):
    t = '<span class="tether"></span>' if tether else ""
    return f'<section class="blk is-sel lift">{barra(tipo, icona, first, last)}{inner}{t}{panel}</section>'


# ---------------------------------------------------------------- schermate
def s1():
    empty = f'''<div class="empty">
  <span class="big"><span class="pl">{ic("plus")}</span>Aggiungi il primo blocco</span>
  <p class="sub">Scrivi <kbd>/</kbd> in qualsiasi punto per cercare un blocco, oppure premi <kbd>⌘K</kbd>.</p>
  <div class="or">Inizia con</div>
  <div class="quick">
    <span class="qk">{ic("heading", "sm")}Titolo</span><span class="qk">{ic("para", "sm")}Paragrafo</span><span class="qk">{ic("image", "sm")}Immagine</span><span class="qk">{ic("video", "sm")}Video</span>
  </div>
  <div class="or">Oppure parti da un modello</div>
  <div class="quick">
    <span class="qk tpl">{ic("template", "sm")}Introduzione</span><span class="qk tpl">{ic("template", "sm")}Lezione teorica</span><span class="qk tpl">{ic("template", "sm")}Lezione con video</span><span class="qk tpl">{ic("template", "sm")}Caso pratico</span><span class="qk tpl">{ic("template", "sm")}Verifica finale</span>
  </div>
</div>'''
    body = rail(tip="Libreria") + page(HEADER + f'<p class="ghost">Scrivi qualcosa, o premi / per scegliere un blocco<span class="caret"></span></p>' + empty)
    return shell("1 Pagina vuota", body)


def s2():
    slot = '<div class="slot">Il blocco verrà inserito qui</div>'
    body = rail("Libreria") + library() + page(HEADER + slot)
    return shell("2 Libreria dei blocchi", body)


def s3():
    tail = '<section class="blk" style="margin-top:-6px">' + f'<div class="callout">{ic("alert")}<div><b>Da ricordare</b><p>Ogni due ore di lavoro continuo, fai una pausa di 15 minuti lontano dallo schermo.</p></div></div></section>'
    blocco = sel_block(quiz(), "Quiz", "quiz", pp_quiz(), tether=True)
    body = rail("Libreria") .replace('aria-pressed="true"', 'aria-pressed="false"') + page(tail + blocco, flush=True)
    return shell("3 Modifica di un quiz", body)


def s4():
    tail = '<section class="blk" style="margin-top:-6px">' + f'<div class="callout">{ic("alert")}<div><b>Da ricordare</b><p>Ogni due ore di lavoro continuo, fai una pausa di 15 minuti lontano dallo schermo.</p></div></div></section>'
    blocco = sel_block(accordion(), "Fisarmonica", "accordion", pp_acc(), tether=True)
    nxt = '<section class="blk"><div class="quiz" style="opacity:.9"><div class="qh">Quiz · risposta singola</div><div class="q">Qual è la posizione corretta dello schermo rispetto agli occhi?</div></div></section>'
    body = rail() + page(tail + blocco + nxt, flush=True)
    return shell("4 Modifica di una fisarmonica", body)


def s5(device="desktop"):
    blocco = sel_block(IMGTXT_INNER, "Immagine e testo", "image")
    ins = f'<div class="ins"><span class="plus">{ic("plus")}</span></div>'
    inner = HEADER + H2.replace('margin-bottom:32px', '') + P1 + blocco + ins + CALLOUT
    if device == "desktop":
        body = rail("Lezioni") + lessons() + page(inner)
    else:
        body = rail() + page(inner, device="phone")
    return shell("5 Pagina con contenuto" if device == "desktop" else "6 Smartphone", body, device)


SCREENS = {
    "01-pagina-vuota.html": s1,
    "02-libreria-blocchi.html": s2,
    "03-modifica-quiz.html": s3,
    "04-modifica-fisarmonica.html": s4,
    "05-pagina-con-blocco-selezionato.html": s5,
    "06-smartphone.html": lambda: s5("phone"),
}

if __name__ == "__main__":
    for name, fn in SCREENS.items():
        (OUT / name).write_text(fn(), encoding="utf-8")
        print("scritto", name)
