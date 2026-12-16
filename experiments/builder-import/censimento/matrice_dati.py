"""Giudizi della matrice. Una riga: num|CRMSE|stato|riferimenti|dove e come|priorita|dipendenze.

CRMSE = Crea, Recupera, Modifica, Salva, Riesporta (s si, p parziale, n no, ? non so, - non applicabile).
"""

_S = "crates/core/src/schema/"
_R = "crates/scorm/src/rise.rs"
_H = "crates/scorm/src/html.rs"
_P = "crates/player/src/"
_U = "crates/player-ui/src/"
_E = "apps/studio/src/editor/"
_B = "experiments/ux-builder-v2/"

RIF = {
    # core
    "sc.course": (_S + "course.rs", r"pub struct Course \{"),
    "sc.meta": (_S + "course.rs", r"pub struct CourseMetadata"),
    "sc.nav": (_S + "course.rs", r"pub struct NavigationConfig"),
    "sc.guard": (_S + "course.rs", r"pub enum VideoGuard"),
    "sc.score": (_S + "course.rs", r"pub struct ScoringConfig"),
    "sc.colors": (_S + "course.rs", r"pub struct ThemeColors"),
    "sc.theme": (_S + "course.rs", r"pub struct Theme \{"),
    "sc.pool": (_S + "interactions.rs", r"pub struct QuestionPool"),
    "sc.qbase": (_S + "interactions.rs", r"pub struct QuestionBase"),
    "sc.qkind": (_S + "interactions.rs", r"pub enum QuestionKind"),
    "sc.trig": (_S + "interactions.rs", r"pub enum TriggerAction"),
    "sc.slidedone": (_S + "interactions.rs", r"pub enum SlideCompletionRule"),
    "sc.coursedone": (_S + "interactions.rs", r"pub enum CourseCompletionRule"),
    "sc.text": (_S + "blocks.rs", r"^    Text \{"),
    "sc.image": (_S + "blocks.rs", r"^    Image \{"),
    "sc.video": (_S + "blocks.rs", r"^    Video \{"),
    "sc.audio": (_S + "blocks.rs", r"^    Audio \{"),
    "sc.button": (_S + "blocks.rs", r"^    Button \{"),
    "sc.embed": (_S + "blocks.rs", r"^    Embed \{"),
    "sc.marker": (_S + "blocks.rs", r"^    Marker \{"),
    "sc.cont": (_S + "blocks.rs", r"^    Container \{"),
    "sc.base": (_S + "blocks.rs", r"pub struct BlockBase"),
    "sc.shape": (_S + "blocks.rs", r"^    Shape \{"),
    "sc.player": (_S + "slides.rs", r"pub struct PlayerConfig"),
    "sc.results": (_S + "slides.rs", r"^    Results \{"),
    "sc.scroll": (_S + "slides.rs", r"pub struct SlideScroll"),
    "sc.layer": (_S + "slides.rs", r"pub struct SlideLayer"),
    "sc.preset": (_S + "player_layout.rs", r"pub enum PlayerPreset"),
    "sc.widget": (_S + "player_layout.rs", r"pub enum Widget"),
    "sc.a11y": (_S + "a11y.rs", r"pub struct A11yConfig"),
    "sc.font": (_S + "media.rs", r"pub struct FontEntry"),
    # import Rise
    "r.skiplesson": (_R, r'if s\(lesson, "type"\) != "blocks"'),
    "r.title": (_R, r"let course_title = "),
    "r.desc": (_R, r'let description = Some'),
    "r.look": (_R, r"fn read\(cx: &mut Ctx, from: &str, data: &Value\)"),
    "r.cover": (_R, r"fn apply\(self, cx"),
    "r.rules": (_R, r"^fn rules\("),
    "r.done": (_R, r"^fn completion\("),
    "r.item": (_R, r"fn item\(&mut self"),
    "r.block": (_R, r"fn block\(&mut self, b: &Value\)"),
    "r.media": (_R, r"fn media\(&mut self, media"),
    "r.alt": (_R, r"Piece::Image \{ src, alt: String::new\(\) \}"),
    "r.attach": (_R, r"fn attachment\(&mut self"),
    "r.list": (_R, r'let got = if ty == "list"'),
    "r.tabs": (_R, r"fn tabs\(&mut self"),
    "r.card": (_R, r"fn card\(&self"),
    "r.labeled": (_R, r"fn labeled\(&mut self"),
    "r.kc": (_R, r"fn knowledge\(&mut self"),
    "r.keys": (_R, r"const TEXT_KEYS"),
    "r.note": (_R, r"Animazioni e sfondi dei blocchi non sono riprodotti"),
    "h.frag": (_H, r"fn element\(&mut self, el: ElementRef\)"),
    "h.table": (_H, r'"table" => \{'),
    "h.link": (_H, r"pub\(crate\) fn is_safe_link"),
    "t.rise": ("crates/scorm/tests/import.rs", r"fn a_rise_video_unlocks_next"),
    # render e player
    "d.san": ("crates/render/src/html.rs", r"^const TAGS"),
    "d.schemes": ("crates/render/src/html.rs", r"\.url_schemes"),
    "d.style": ("crates/render/src/html.rs", r"^fn clean_style"),
    "d.video": ("crates/render/src/components/content.rs", r"^fn video\("),
    "d.audio": ("crates/render/src/components/content.rs", r"^fn audio\("),
    "d.image": ("crates/render/src/components/content.rs", r"^fn image\("),
    "d.embed": ("crates/render/src/components/content.rs", r"^fn embed\("),
    "d.chapters": ("crates/render/src/components/video.rs", r"pub fn current_chapter"),
    "p.grade": (_P + "grade.rs", r"pub fn grade_question"),
    "p.suspend": (_P + "lms.rs", r"pub fn encode_state"),
    "p.cmi": (_P + "lms.rs", r"pub fn cmi_values"),
    "p.resume": (_P + "lms.rs", r"pub const fn resume_elements"),
    "t.suspend": (_P + "lms.rs", r"fn big_state_is_trimmed"),
    "p.xapi": (_P + "xapi.rs", r"pub fn interaction\("),
    "p.tries": (_P + "engine.rs", r"fn max_attempts\("),
    "p.draw": (_P + "engine.rs", r"fn draw_pools\(&mut self\)"),
    "p.lock": (_P + "engine.rs", r"TriggerAction::LockNavigation"),
    "p.outlook": (_P + "completion.rs", r"pub fn outlook"),
    "u.menu": (_U + "panels.rs", r"fn MenuBody"),
    "u.transcript": (_U + "panels.rs", r"fn TranscriptBody"),
    "u.feedback": (_U + "quiz.rs", r"pub fn FeedbackDialog"),
    "u.shuffle": (_U + "quiz.rs", r"^fn shuffled"),
    "u.speed": (_U + "chrome.rs", r"fn SpeedButton"),
    "u.volume": (_U + "chrome.rs", r"fn VolumeControl"),
    "u.nav": (_U + "chrome.rs", r"fn NavButton"),
    "u.counter": (_U + "chrome.rs", r"fn CounterView"),
    "u.exit": (_U + "chrome.rs", r"fn ExitButton"),
    "u.cc": (_U + "chrome.rs", r"fn CaptionsButton"),
    "u.motion": (_U + "app.rs", r"fn prefers_reduced_motion"),
    "u.focus": (_U + "app.rs", r"layer_focus: Signal"),
    "u.phone": (_U + "app.rs", r"fn Viewport"),
    "u.trans": (_U + "app.rs", r"fn slide_transition"),
    "u.title": (_U + "chrome.rs", r"fn TitleView"),
    "i.langs": ("crates/i18n/src/lib.rs", r"pub enum Lang"),
    "a.check": (_E + "accessibility.rs", r"scormcraft_a11y::check"),
    "a.color": (_E + "accessibility.rs", r"scormcraft_a11y::color_problems"),
    # export
    "x.export": ("crates/export/src/lib.rs", r"pub fn export_scorm"),
    "x.ver": ("crates/export/src/manifest.rs", r"pub enum Version"),
    "x.review": ("crates/export/src/review.rs", r"pub fn review_copy"),
    "x.ui": (_E + "backstage.rs", r'\("scorm12"'),
    # studio
    "s.insert": (_E + "ribbon/insert.rs", r'label: tr\("Text box"\)'),
    "s.qinsert": (_E + "ribbon/insert.rs", r'label: tr\("Multiple choice slide"\)'),
    "s.layouts": (_E + "actions.rs", r"pub enum Layout"),
    "s.flow": (_E + "flow.rs", r"pub fn flow_slot"),
    "s.upload": (_E + "ribbon/insert.rs", r'title: tr\("Add a picture"\)'),
    "s.clip": (_E + "actions.rs", r"pub fn copy\(mut ui"),
    "s.dupblock": (_E + "actions.rs", r"pub fn duplicate\(doc"),
    "s.arrange": (_E + "actions.rs", r"pub fn arrange"),
    "s.comp": (_E + "actions.rs", r"pub fn make_component"),
    "s.template": (_E + "actions.rs", r"pub fn insert_template"),
    "s.dupslide": (_E + "actions.rs", r"pub fn duplicate_slide"),
    "s.delslide": (_E + "actions.rs", r"pub fn delete_slide"),
    "s.thumbs": (_E + "thumbnails.rs", r"Op::MoveSlide"),
    "s.scene": (_E + "thumbnails.rs", r"pub fn add_scene"),
    "s.inline": (_E + "canvas/inline_text.rs", r"pub fn InlineText"),
    "s.props": (_E + "inspector/block.rs", r"BlockKind::Text \{ content, style \} => text_section"),
    "s.textp": (_E + "inspector/block.rs", r'tr\("Content \(HTML\)"\)'),
    "s.imgp": (_E + "inspector/block.rs", r'tr\("Alt text"\)'),
    "s.embedp": (_E + "inspector/block.rs", r"fn embed_section"),
    "s.buttonp": (_E + "inspector/block.rs", r"fn button_section"),
    "s.btnact": (_E + "inspector/block.rs", r'ButtonActionType::OpenUrl\), "url"'),
    "s.visible": (_E + "inspector/block.rs", r'label: tr\("Visible"\)'),
    "s.border": (_E + "inspector/block.rs", r'tr\("Fill and border"\)'),
    "s.qset": (_E + "inspector/question_settings.rs", r"fn set_feedback"),
    "s.slide": (_E + "inspector/slide.rs", r'"showInMenu"'),
    "s.navmode": (_E + "inspector/slide.rs", r'NavigationMode::Linear, "linear"'),
    "s.donerule": (_E + "slide_props.rs", r"let rule = slide.base.completion_rule"),
    "s.trig": (_E + "triggers/kinds.rs", r'mark\("Navigation"\)'),
    "s.pool": (_E + "ribbon/insert.rs", r'"Question pool from slides'),
    "s.qfile": (_E + "ribbon/insert.rs", r'"Questions from a spreadsheet'),
    "s.themes": (_E + "themes.rs", r"Op::SetFonts"),
    "s.designs": (_E + "designs.rs", r"use scormcraft_designs"),
    "s.styles": (_E + "styles.rs", r"saved_styles.push"),
    "s.preview": (_E + "preview.rs", r"course.navigation.mode = NavigationMode::Free"),
    "s.phone": (_E + "phone_view.rs", r'"Phone, held upright"'),
    "s.res": (_E + "player_content.rs", r'tr\("Add resource"\)'),
    "s.find": (_E + "find_replace.rs", r'tr\("Find and replace"\)'),
    "s.spell": (_E + "spelling.rs", r"."),
    "s.history": (_E + "history.rs", r"."),
    "s.vo": (_E + "voiceover/mod.rs", r"captions.entry"),
    "s.subs": (_E + "voiceover/subtitles.rs", r"accept: \".srt,.vtt"),
    "s.story": (_E + "story/graph.rs", r"NavigationMode::Free && course.navigation.show_menu"),
    "s.review": ("apps/studio/src/review.rs", r"About the course"),
    "s.libdel": ("apps/studio/src/library.rs", r"fn DeleteDialog"),
    "srv.routes": ("apps/server/src/courses.rs", r"."),
    "srv.rev": ("crates/store/src/courses.rs", r"Course documents with full revision history"),
    "srv.review": ("apps/server/src/review.rs", r"."),
    "srv.roles": ("crates/core/src/access.rs", r"pub enum Role"),
    "srv.tts": ("crates/tts/src/lib.rs", r"pub use kokoro"),
    "cli.mcp": ("apps/cli/src/mcp.rs", r'"course_edit" =>'),
    "srv.import": ("crates/scorm/src/lib.rs", r"pub fn import\("),
    # builder v2 (prototipo, non collegato al prodotto)
    "b.types": (_B + "core/tipi-blocco.js", r"const DEFS = \["),
    "b.undo": (_B + "core/stato.js", r"annulla: \(\) => viaCronologia"),
}

DIP = {
    "F-A": "builder collegato al formato Course (apri, salva, riesporta con crates/core, crates/edit, crates/export); oggi v2 salva solo JSON in localStorage",
    "F-B": "lezione continua come slide a flusso che scorre (misurare editor e player con 30 blocchi, INTEGRAZIONE.md passo C)",
    "F-C": "blocco a voci modificabile (pulsanti + livelli + trigger generati, oppure nuovo tipo di schema)",
    "F-D": "testo ricco in pagina e allowlist di render/html.rs (tabelle, http)",
    "F-E": "pannello \"Impostazioni corso\" nel builder (v2 ha solo il pannello tema)",
    "F-F": "modello del quiz: blocco in pagina contro slide quiz (RIUSO-CORE.md sezione 3)",
    "F-G": "campo di schema facoltativo nuovo, con prova di compatibilita (docs/decisions/0001)",
}

P1 = [
    ("R-PUB-1", "F-A"),
    ("R-BLK-1", "F-A"),
    ("R-LEZ-1", "F-A, F-B"),
    ("R-BLK-18", "F-A"),
    ("R-PRE-1", "F-A"),
    ("R-TXT-1", "R-BLK-1"),
    ("R-TXT-15", "F-D"),
    ("R-TXT-19", "F-D"),
    ("R-IMG-13", "nessuna (correzione in rise.rs)"),
    ("R-STR-6", "nessuna (correzione in rise.rs)"),
    ("R-STR-9", "F-A, R-STR-6"),
    ("R-MED-1", "R-BLK-1"),
    ("R-MED-14", "R-MED-1"),
    ("R-INT-1", "F-C"),
    ("R-INT-3", "F-C, R-INT-1"),
    ("R-INT-5", "F-C"),
    ("R-INT-30", "F-C"),
    ("R-INT-10", "F-C"),
    ("R-QZ-1", "F-F"),
    ("R-QZ-2", "R-QZ-1"),
    ("R-KC-6", "R-QZ-1"),
    ("R-LEZ-2", "F-F, R-QZ-1"),
    ("R-QS-1", "R-LEZ-2"),
    ("R-QS-2", "R-LEZ-2"),
    ("R-DIV-1", "R-LEZ-1, F-B"),
    ("R-DIV-2", "R-DIV-1, F-G"),
    ("R-NAV-7", "F-E"),
    ("R-TRK-1", "F-E"),
    ("R-TRK-9", "R-QZ-1"),
    ("R-TRK-2", "R-LEZ-2, F-E"),
]

RIGHE = {}

RIGHE["STR"] = """
1|sssss|s|sc.meta,r.title|Impostazioni corso e indice (v2: doppio clic sul nome)|2
2|sssss|s|sc.meta,r.desc|Impostazioni corso: descrizione; mostrarla in copertina|2
3|pnpsp|p|sc.meta|Impostazioni corso: autore e organizzazione (campi gia in schema, nessuna UI ne resa verificata); leggere course.author da Rise|3|F-E
4|nnnnn|n||Proprieta lezione: interruttore autore|3|F-G
5|ppsss|p|r.cover,s.layouts|Modello "Copertina" (prima lezione) con immagine, descrizione, indice, Inizia|2
6|snsss|s|s.scene,sc.course,r.skiplesson|Indice v2: capitoli (= scene). Import: la riga Rise di tipo sezione va trasformata in scena; oggi scartata senza nota
7|sssss|s|sc.course,r.block|Indice: nessun lavoro (limiti del prodotto in core/limits.rs)|2
8|s-sss|s|s.scene,b.types|Indice: "Nuova lezione"/"+" fra le voci|2
9|s-sss|s|s.thumbs,s.scene|Indice: trascinamento e tastiera (v2 gia prototipato)
10|s-sss|s|s.thumbs,s.delslide|Indice: menu "..." della voce|2
11|s-sss|s|s.dupslide|Indice: menu "..." (v2: duplicaLezione)|2
12|n-nnn|n||Menu lezione: "Copia in altro corso" (assets inclusi)|3|F-A
13|nnnnn|n||Proprieta lezione: icona nell'indice|3|F-G
14|s-sss|p|s.template,s.designs|Galleria modelli (v2 ha 5 modelli lezione); equivalente: modelli SCORMCraft salvabili come corso|3
15|s-sss|p|s.template,s.designs|Galleria modelli lezione (v2 gia prototipata)|2
16|n-nnn|n|srv.routes|Libreria corsi: "Duplica corso"|2|F-A
17|ssnss|p|x.export,srv.import|Equivalente: esporta il pacchetto e reimportalo (course.json incluso, senza perdite)|3
18|n-nnn|n||Libreria corsi: cartelle|3
19|n-nnn|p|s.libdel,srv.rev|Libreria corsi: cestino e ripristino (lo store usa deleted_at, manca la UI)|2
"""

RIGHE["LEZ"] = """
1|pppsp|p|sc.scroll,sc.cont,r.block|Il foglio v2 e la lezione a blocchi; nel prodotto = slide a flusso. Import oggi taglia in slide fisse
2|pnpsp|p|r.skiplesson,sc.pool,s.qinsert|Indice: tipo lezione "Verifica" (scena di slide quiz + risultati). Import: la lezione quiz Rise e ESCLUSA
3|nnsss|p|r.skiplesson,s.layouts|Equivalente: modello "Riepilogo" scritto dal formatore (o via MCP)|3
4|sssss|s|sc.course|Corso = capitoli + lezioni (gia cosi)|2
5|ppsss|p|sc.scroll|Opzione corso "pagina unica": una lezione a flusso|3|F-B
6|snsss|p|sc.widget,u.counter|Lettura a passi = slide; stile indicatore nel player (Progress/SlideCounter)|3
7|nnnnn|n||Proprieta blocco: "Nuovo passo da qui"|3|R-DIV-1
8|sssss|p|sc.coursedone|Equivalente: regola "tutte le slide viste"; nessun limite di formato da copiare|0
9|nnnnn|n||Equivalente: modello "Procedura a passi" (immagine + testo numerato); cattura da video fuori perimetro|3
10|ppppp|p|s.layouts,sc.layer|Libreria blocchi: "Passo" nel blocco Processo|3|F-C
11|pnpsp|p|sc.shape,sc.marker|Editor immagine: frecce, forme, etichette; sfocatura dati sensibili mancante|3
12|pnpsp|p|sc.video,d.chapters|Proprieta video: capitoli e trascrizione (player pronto, Studio senza UI)|3|R-MED-14
13|nnnnn|n|sc.slidedone,sc.widget|Proprieta video: "Domande al minuto" (cue point + livello)|3|F-G
14|nnnsp|p|d.chapters|Proprieta video: mostra capitoli / trascrizione|3|R-LEZ-12
15|pnpsp|p|sc.trig,sc.layer|Libreria: "Dialogo a scelte" con personaggio, scene e risposte|3|F-C
16|sssss|p|s.layouts,s.designs|Equivalente: modalita presentazione con slide classiche di Studio|3
17|snsss|p|sc.widget|Note slide gia presenti; vista presentatore mancante|3
18|n-nnn|n||Fuori dal builder: richiede un servizio online|0
"""

RIGHE["BLK"] = """
1|s-sss|s|b.types,s.insert|Libreria blocchi v2 ("Aggiungi blocco", "+", "/")
2|s-sss|s|s.flow,s.arrange|Barra blocco: su/giu (v2 gia; in Studio nei contenitori a flusso)|2
3|p-ppp|p|s.arrange,s.clip|Foglio: selezione multipla con conferma eliminazione (Studio si, v2 no)|2
4|s-sss|s|s.dupblock|Barra blocco: duplica (v2 gia)|2
5|s-sss|s|b.undo,s.arrange|Barra blocco: elimina con "Annulla" (v2 gia)|2
6|p-ppp|p|s.clip|Barra blocco: copia/incolla fra lezioni e corsi (oggi appunti solo nel corso aperto)|2|F-A
7|n-nnn|n||Barra blocco: "Copia collegamento"; azione pulsante "vai al blocco"|3|F-G
8|snsss|p|s.designs|Barra blocco "Trasforma in" (v2: trasformazioni.js; Studio: design di slide senza perdita di testo)|2|F-C
9|n-nnn|n|cli.mcp|Equivalente: "Trasforma in" deterministico (R-BLK-8); AI solo via MCP|3
10|snsss|p|sc.cont|Pannello blocco: spazio sopra/sotto S/M/L (contenitore: gap e padding)|2
11|snsss|p|sc.base,s.border|Pannello blocco: sfondo (tema, tinta, immagine). Import non lo riporta (nota in rise.rs)|2
12|pnsss|p|sc.base,a.color|Pannello blocco: colore con avviso di contrasto automatico|2
13|pnpsp|p|sc.base|Pannello blocco: immagine di sfondo con velatura|3
14|snsss|p|sc.marker,s.styles|Pannello blocco: colore di numeri, marcatori e pulsanti|3
15|snsss|p|sc.cont,s.props|Pannello blocco: larghezza stretta/normale/ampia|3
16|p-sss|p|s.comp,s.template|Barra blocco: "Salva come modello" (oggi componenti e stili nel corso, non libreria personale)|2
17|n-nnn|n||Equivalente: libreria modelli esportabile come file|3
18|s-sss|s|b.undo,s.history|Intestazione: annulla/ripristina (crates/edit, gia presente)
19|snsss|p|sc.base,u.trans|Impostazioni corso: animazioni blocchi on/off (nel player: per oggetto e riduzione movimento)|3
"""

RIGHE["TXT"] = """
1|sssss|s|sc.text,r.item,s.insert|Libreria testo: Paragrafo
2|sssss|s|sc.text,r.item|Libreria testo: modello "Titolo + paragrafo" (due blocchi)|2
3|spsss|p|sc.text,r.item|Libreria testo: sottotitolo + testo; import non distingue il livello|2
4|sssss|s|sc.text,r.item|Libreria testo: Titolo (v2 con livello)|2
5|spsss|p|sc.text,r.item|Titolo con livello 2/3; import usa un solo stile titolo|2
6|snsss|p|sc.cont|Libreria testo: Colonne (contenitore a griglia)|2
7|snsss|p|sc.cont|Pannello blocco: spazio sotto il titolo|3
8|pnpsp|p|sc.text,s.textp,d.style|Barra testo: stile paragrafo e dimensione (oggi per tutto il riquadro)|3|F-D
9|pnpsp|p|d.style,s.textp,h.frag|Barra testo: colore e evidenziazione sulla selezione; l'import perde i colori in linea|2|F-D
10|pppsp|p|d.san,h.frag,s.inline|Barra testo: B I U S apice pedice (import perde il barrato)|2|F-D
11|nnnsp|p|sc.text,d.style|Pannello testo: interlinea e spaziatura (schema si, UI Studio non trovata)|3
12|ppppp|p|s.textp,h.frag|Barra testo: allineamento e rientri (import conserva solo il centrato)|3
13|p-ppp|p|s.inline,d.san|Barra testo: incolla pulito e "pulisci formattazione" (oggi sanitize al salvataggio)|2|F-D
14|p-p--|p|s.inline|Scorciatoie Ctrl/Cmd+B I K (v2: barra-formattazione.js)|3|F-D
15|pppsp|p|h.link,d.schemes,s.btnact|Barra testo: link a URL, lezione, blocco. Difetto: import tiene http, il player lo toglie (solo https e mailto)
16|nnnnn|n||Libreria: Formula (LaTeX → MathML sanificato)|3|F-D
17|nnnnn|n|d.san|Comando "/" nel testo: elenco, tabella, formula|3|R-TXT-19
18|pnpsp|p|d.san|Barra testo: stile Titolo 2-5 (tag ammessi, nessuna UI)|2|F-D
19|npnpn|n|h.table,d.san|Libreria: Tabella. Difetto: render/html.rs non ammette table/tr/td, le tabelle importate perdono la griglia
20|nnnnn|n|d.san|Editor tabella: righe e colonne|2|R-TXT-19
21|nnnnn|n|d.san|Editor tabella: unisci/dividi celle|3|R-TXT-19
22|nnnnn|n|d.san|Pannello tabella: intestazione, righe alternate, bordi|3|R-TXT-19
23|nnnnn|n|d.san|Pannello tabella: sfondo e allineamento cella|3|R-TXT-19
24|nnnnn|n|d.san|Pannello tabella: padding e larghezza|3|R-TXT-19
25|n-nnn|n||Nessuna: e un limite di Rise, non una funzione|0
26|ppppp|p|r.list,s.textp|Libreria testo: Elenco numerato (v2 gia; Studio solo HTML)|2
27|ppppp|p|r.list,s.textp|Libreria testo: Elenco puntato (v2 gia; Studio solo HTML)|2
28|nnnnn|n|r.list|Libreria: Checklist interattiva. Import: diventa elenco puntato senza nota|2|F-C
29|snsss|p|sc.text,r.item|Equivalente: blocco "Frase in evidenza"|3
30|ppsss|p|sc.cont,r.item|Libreria testo: Avviso/Nota con icona (v2 gia); import tiene solo il testo|2
31|spsss|p|sc.text,r.keys|Equivalente: blocco "Citazione" con autore (import: testo e autore come paragrafi)|2
32|spsss|p|sc.base,r.item|Modello: citazione sopra immagine|3
33|nppsp|p|r.tabs|Citazioni scorrevoli (stesso motore del carosello)|3|F-C
34|pppsp|p|d.san|Blocco "Codice" (tag pre/code ammessi)|3|F-D
"""

RIGHE["IMG"] = """
1|sssss|s|sc.image,s.upload,r.media|Libreria media: Immagine|2
2|spsss|p|sc.image|Pannello immagine: larghezza piena (import non riporta la larghezza)|3
3|spsss|p|sc.image,r.media|Variante "fascia" (ritaglio fisso)|3
4|spsss|p|sc.cont,r.item|Libreria media: Immagine e testo (v2 gia). Import impila testo e immagine|2
5|snsss|p|sc.base,sc.text|Libreria media: Testo su immagine con velatura|3
6|nnnnn|n|d.image|Pannello immagine: "Ingrandisci al clic" nel player (con Esc e fuoco)|2|F-G
7|sssss|s|sc.base,s.border,r.cover|Pannello immagine: angoli (da tema)|3
8|s-sss|s|s.upload,s.imgp|Pannello immagine: carica, sostituisci, rimuovi|2
9|nnnsp|p|sc.image,d.image|Pannello immagine: ritaglio (schema e player pronti, nessuna UI)|2
10|nnnnn|n||Caricamento: ottimizza o conserva originale|3
11|--ss-|p|srv.routes|Nessuna: usare i limiti propri (core/limits.rs, max upload server)|0
12|n-nnn|n||Equivalente: raccolta di immagini libere con licenza inclusa|3
13|snsss|s|s.imgp,r.alt,a.check|Pannello immagine: alt obbligatorio (v2 gia). Difetto: import Rise scrive alt vuoto
14|snsss|p|a.check,sc.base|Pannello immagine: casella "decorativa" (Studio: correzione in Accessibilita)|2
15|nppsp|p|r.tabs|Libreria media: Carosello (import: pulsanti e livelli, 2-8 voci)|2|F-C
16|ppppp|p|sc.cont|Libreria media: Galleria 2/3/4 colonne (import impila)|2
17|n-nnn|n||"Trasforma in" della galleria senza perdere immagini|3|R-IMG-16
18|nnpsp|p|r.tabs|Didascalia nelle voci di accordion e tab|3|R-INT-1
19|nnnnn|n||Libreria: Grafico a barre (dati → SVG con tabella alternativa)|3
20|nnnnn|n||Libreria: Grafico a linee|3|R-IMG-19
21|nnnnn|n||Libreria: Grafico a torta|3|R-IMG-19
22|nnnnn|n||Editor dati del grafico|3|R-IMG-19
23|nnnnn|n||Tabella dati sempre presente per lettori di schermo|3|R-IMG-19
"""

RIGHE["MED"] = """
1|sssss|s|sc.video,d.video,r.media,t.rise|Libreria media: Video con file proprio (v2 oggi solo indirizzo)
2|ppppp|p|sc.layer,r.media|Video dentro le voci dei blocchi interattivi|2|F-C
3|-----|n||Caricamento: avviso su formato e peso; conversione fuori perimetro|3
4|--sss|p|srv.routes|Il file e gia conservato com'e (nessuna ricompressione)|3
5|snsss|p|sc.base,s.border|Pannello video: larghezza e angoli|3
6|nnnnn|n|sc.video|Pannello video: immagine di anteprima (manca il campo poster)|2|F-G
7|pppsp|p|sc.guard,r.rules,t.rise|Impostazioni corso: protezione video (blocca Avanti, non il cursore)|2|F-E
8|sps-s|p|u.speed,sc.widget|Impostazioni player: comando velocita on/off|3
9|--s-s|p|d.video|Nessun lavoro: controlli nativi del browser|0
10|-----|n||Nessuna: non promettere protezione dal download|0
11|n-nnn|n|p.resume|Player: ricordare la posizione del media|3
12|nnnnn|n|srv.tts|Equivalente: immagine + voce sintetica Kokoro|3
13|nnnnn|n||Proprieta video: sottotitoli automatici da trascrizione locale|3|R-MED-14
14|npnsp|p|sc.video,d.video,r.media|Proprieta video: carica VTT per lingua. Import non riporta i sottotitoli, Studio non li carica
15|pnpsp|p|s.vo,s.subs|Editor sottotitoli (esiste per la voce di slide, non per i video)|2|R-MED-14
16|pnpsp|p|s.vo|Editor: tempi dei cue|3|R-MED-15
17|pnpsp|p|s.subs|Editor: esporta SRT/VTT, elimina|3|R-MED-15
18|--s-s|p|u.cc,d.video|Player: interruttore CC (presente)|2
19|-----|n||Audiodescrizione come traccia alternativa (superare il limite)|3
20|sssss|s|sc.audio,d.audio,r.media|Libreria media: Audio|2
21|n-nnn|n|s.subs|Proprieta audio: registra dal microfono|3
22|ppppp|p|sc.audio,sc.layer,r.media|Audio per voce nei blocchi interattivi e nelle domande|3|F-C
23|snsss|p|sc.base,s.visible|Pannello audio: posizione del lettore|3
24|nnnnn|n|sc.guard|Protezione anche per audio (regola media completato)|3|R-MED-7
25|--s-s|s|u.volume|Player: volume e muto (presente)|3
26|p-psp|p|u.transcript,s.vo|Trascrizione mostrabile (pannello Transcript del player)|2
27|snsss|p|srv.tts,s.vo|Equivalente: voce sintetica locale Kokoro (presente)|2
28|pnpsp|p|srv.tts|Equivalente: voce e velocita di Kokoro; pause nel copione|3
29|--s-s|p|u.speed|Player: velocita (presente)|3
30|nnnnn|n||Nessuna: effetti audio si caricano come file|0
31|snsss|p|sc.embed,d.embed,s.embedp|Libreria media: Incorpora (iframe sandbox). Import Rise non legge gli embed|2
32|--s-s|p|d.embed|Avviso nel pannello se l'indirizzo non e https|3
33|-----|?||Verificare nel player se l'iframe si ferma al cambio slide|3
34|ppppp|p|r.attach,s.res|Libreria: Allegato scaricabile (oggi pannello Risorse; import: PDF, immagini, audio, video)|2
35|sssss|p|r.attach,s.res|Proprieta allegato: nome visibile e nome file|3|R-MED-34
"""

RIGHE["INT"] = """
1|ppppp|p|r.tabs,sc.layer,b.types|Libreria interattivi: Fisarmonica (v2). Import: pulsanti e livelli, 2-8 voci
2|n-nnn|n|b.types|Pannello: prima voce aperta, piu voci aperte (v2 gia)|3|R-INT-1
3|ppppp|p|r.tabs,sc.layer,b.types|Libreria interattivi: Schede (v2), scambiabili con fisarmonica
4|ppppp|p|r.item,sc.layer|Voce: immagine con alt, video, audio|2|R-INT-1
5|ppppp|p|r.labeled,sc.marker,s.insert|Libreria interattivi: Immagine con punti
6|ppppp|p|r.labeled,sc.image|Pannello: sostituisci, alt, larghezza, angoli|2|R-INT-5
7|p-ppp|p|sc.marker,s.insert|Foglio: clic per aggiungere il punto, trascina, riordina|2|R-INT-5
8|pnpsp|p|sc.marker|Pannello: numero o icona, colore|3|R-INT-5
9|pppsp|p|r.labeled,sc.marker|Punto: titolo, testo, media, audio (import toglie i media del punto)|2|R-INT-5
10|ppppp|p|r.tabs,sc.layer|Libreria interattivi: Processo a passi
11|nppsp|p|r.tabs|Processo: introduzione e sintesi facoltative|3|R-INT-10
12|ppppp|p|r.tabs|Processo: aggiungi/riordina passi con rinumerazione|2|R-INT-10
13|nnppp|p|r.tabs|Processo: etichetta del passo|3|R-INT-10
14|pppsp|p|r.tabs,r.keys|Libreria interattivi: Linea del tempo. Import non legge il campo data|2|F-C
15|ppppp|p|r.tabs|Timeline: aggiungi, riordina, media|3|R-INT-14
16|pnpsp|p|sc.trig,sc.layer|Libreria: Scenario ramificato (scene, personaggio, risposte)|2|F-C
17|pnpsp|p|s.story,sc.trig|Editor scene dello scenario (vista a grafo come Story View)|3|R-INT-16
18|pnpsp|p|sc.trig|Scena: fino a tre risposte con feedback|3|R-INT-16
19|snsss|p|sc.trig|Risposta: destinazione (scena, fine, riprova)|3|R-INT-16
20|snsss|p|sc.layer|Scena di solo testo|3|R-INT-16
21|pnpsp|p|sc.image|Sfondo e personaggio (immagini proprie)|3|R-INT-16
22|pnpsp|p|sc.trig|Schermata finale e "ricomincia"|3|R-INT-16
23|snsss|p|sc.base|Descrizione di scena per lettori di schermo|3|R-INT-16
24|p-p--|p|s.preview|Anteprima dal punto corrente|3|R-INT-16
25|snsss|p|sc.qkind,p.grade,s.qinsert|Libreria verifica: Smistamento (slide "Drag and drop" di Studio). Contenuto Rise: import da verificare|2|F-F
26|-----|n||Nessuna: limiti di Rise; usare i limiti del prodotto|0
27|nnnnn|n||Editor voci: incolla un elenco|3|R-INT-25
28|pnpsp|p|p.grade,sc.qkind|Smistamento non valutato con conteggio al primo colpo|3|R-INT-25
29|--s-s|?|sc.qkind|Verificare tastiera e annunci del drag-drop nel player|2|R-INT-25
30|ppppp|p|r.card,b.types|Libreria interattivi: Flashcard (v2). Import: una scheda per carta, niente rotazione
31|nnnnn|n|r.card|Flashcard: variante a pila|3|R-INT-30
32|ppppp|p|r.card|Carta: fronte/retro con testo, immagine, alt, audio (import mostra un solo media)|2|R-INT-30
33|ppppp|p|r.card,b.types|Carte: aggiungi, elimina, riordina|2|R-INT-30
34|nnnnn|n||Pannello: dimensione e suggerimento "gira"|3|R-INT-30
35|s?sss|p|sc.button,s.buttonp|Libreria: Pulsante (presente in Studio)|2
36|s?sss|p|sc.button,sc.cont|Libreria: Gruppo di pulsanti|3
37|s?sss|s|s.btnact,sc.button|Pannello pulsante: apri pagina web|2
38|nnpsp|p|h.link|Pannello pulsante: email (link mailto nel testo)|3
39|snsss|p|s.btnact|Pannello pulsante: vai a lezione (import perde la destinazione interna)|2
40|sns-s|p|s.trig,u.exit|Pannello pulsante: esci dal corso (azione trigger ExitCourse)|3
41|snsss|p|sc.button,s.buttonp,s.styles|Pannello pulsante: colore, angoli, larghezza|3
42|nnnnn|n||Libreria verifica: Sondaggio a scala|3|F-G
43|nnnnn|n||Sondaggio a sentiment|3|R-INT-42
44|nnnnn|n||Sondaggio a scelta|3|R-INT-42
45|nnnnn|n||Risposta aperta|3|R-INT-42
46|nnnnn|n||Sondaggio obbligatorio|3|R-INT-42
47|nnnnn|n||Anonimato dichiarato in modo onesto|3|R-INT-42
"""

RIGHE["CUS"] = """
1|pnpsp|p|sc.embed,s.embedp,d.embed|Libreria avanzati: Codice HTML (campo "Embed", sandbox); anteprima dal vivo mancante|3
2|nnnnn|n||Libreria avanzati: pacchetto ZIP con index.html|3
3|nnnnn|n|d.embed|Messaggio di completamento dall'iframe verso il player|3|F-G
4|snsss|p|sc.base|Pannello blocco: sfondo, spazio, altezza|3
5|-----|n||Nessuna: limiti di Rise|0
6|s-sss|s|s.insert,sc.cont|Gia coperto: e l'editor di slide di Studio|3
7|snsss|p|sc.cont,sc.scroll|Slide libera o a flusso|3
8|snsss|p|sc.trig|Trigger: mostra/nascondi/alterna (presenti)|3
9|p-ppp|p|sc.a11y,sc.base,a.check|Accessibilita: ordine del focus e alt degli oggetti|2
10|p-sss|p|s.designs,s.template|Equivalente: galleria di design SCORMCraft (presente)|3
11|nnnnn|n|d.embed|Equivalente: pacchetto ZIP autonomo (R-CUS-2) o import del file .story|3
12|nnnnn|n|sc.base|Larghezza del blocco (vale R-CUS-4)|0
13|nnnnn|n|sc.slidedone|Equivalente: completamento da attivita incorporata (R-CUS-3)|3|R-CUS-3
14|-----|n||Nessuna: e un limite|0
"""

RIGHE["DIV"] = """
1|snsss|p|sc.button,r.block|Libreria struttura: Continua (rivela il seguito). Import: taglia la slide, non blocca
2|pnpsp|p|sc.trig,sc.slidedone,r.note|Proprieta Continua: "completa il blocco sopra" (import: blocca solo video, audio, quiz)
3|pnpsp|p|sc.slidedone,s.donerule|Proprieta Continua: "completa tutto sopra"|2|R-DIV-2
4|snsss|p|sc.button,s.buttonp|Proprieta Continua: etichetta e suggerimento|3|R-DIV-1
5|snsss|p|sc.button|Proprieta Continua: stile da tema|3|R-DIV-1
6|pnpsp|p|sc.slidedone,s.donerule|Regola "obbligatorio" su ogni blocco interattivo|2|R-DIV-2
7|s-s-s|s|u.nav|Player: Avanti a fine lezione (presente)|3
8|snsss|p|sc.shape,b.types,r.block|Libreria struttura: Separatore (v2). Import lo scarta|3
9|nnnnn|n|r.block|Separatore numerato|3|R-DIV-8
10|snsss|p|sc.shape,b.types|Separatore "spazio" (v2)|3
"""

RIGHE["KC"] = """
1|sssss|s|s.qinsert,r.kc,p.grade|Libreria verifica: Domanda (v2 "Quiz"); import → slide quiz|2|F-F
2|sssss|s|sc.qkind,r.kc,s.qset|Domanda a risposta multipla|2
3|spsss|p|sc.qkind,r.kc,s.qinsert|Completamento testo (import: solo testo)|2|F-F
4|spsss|p|sc.qkind,r.kc,s.qinsert|Abbinamento (import: solo testo)|2|F-F
5|snsss|p|sc.pool,s.pool,p.draw|Blocco "Domanda dalla banca"|3|F-F
6|spsss|s|sc.qbase,r.kc,s.qset|Proprieta domanda: feedback unico, giusto/errato, per scelta. Import tiene solo quello per scelta
7|snsss|p|sc.score|Verifica di allenamento non valutata (oggi modalita per tutto il corso)|2|F-G
8|nnpsp|p|sc.audio,s.vo|Audio sulla domanda (voce della slide)|3
9|nnnnn|n|p.xapi|Report per domanda (da dati LMS o xAPI)|3|R-TRK-9
"""

RIGHE["QZ"] = """
1|sssss|s|sc.qkind,r.kc,s.qset,p.grade|Blocco/slide Domanda (v2 ha gia la scelta singola)
2|sssss|s|sc.qkind,r.kc,s.qset|Stessa domanda con "piu risposte corrette" (v2 oggi ne ammette una)
3|s-sss|s|s.qset,sc.qkind|Proprieta domanda: interruttore singola/multipla|2
4|snsss|p|sc.qkind,p.grade|Completamento testo con risposte accettate|2
5|snsss|p|sc.qkind|Casella "maiuscole significative"|3
6|snsss|p|sc.qkind,p.grade|Abbinamento|2
7|--s-s|s|u.shuffle|Player: colonna mescolata (presente)|3
8|n-nnn|n|sc.qkind|Editor domanda: trascina le opzioni|2
9|n-nnn|p|s.qfile|Incolla un elenco di opzioni (oggi: domande da foglio di calcolo)|3
10|pnpsp|p|sc.base,s.upload|Domanda con immagine o video sulla slide|2
11|pnpsp|p|sc.qbase|Feedback unico (stesso testo nei due campi)|3
12|snsss|p|sc.qbase,s.qset,u.feedback|Due campi giusto/errato (v2 gia)|2
13|sssss|s|sc.qkind,r.kc,s.qset|Feedback per scelta|2
14|nnnnn|n|sc.qbase|Testo ricco in domanda e risposte (nel prodotto testo semplice)|3|F-D
15|p-ppp|p|s.dupslide,s.pool|Menu domanda: duplica, elimina, salva in banca|3
16|snsss|p|sc.qbase,p.grade|Punti per domanda: SCORMCraft li ha gia (vantaggio)|2
"""

RIGHE["QS"] = """
1|sppsp|p|sc.score,r.done,sc.results|Proprieta Verifica: punteggio minimo (oggi solo per corso; import usa 80%)
2|sppsp|p|sc.qbase,p.tries,s.qset|Proprieta Verifica: tentativi (oggi per domanda e per corso, non per lezione)
3|pnpsp|p|sc.trig,p.lock|Proprieta Verifica: "obbligatorio superarlo"|2|R-LEZ-2
4|nnnnn|n|sc.trig|Test d'ingresso: salta se superato|3|R-LEZ-2
5|nnnnn|n||Salto facoltativo|3|R-QS-4
6|nnnnn|n|p.draw|Ordine casuale delle domande (il prelievo dalla banca e gia casuale)|2|R-LEZ-2
7|nnnnn|n|u.shuffle|Risposte mescolate (v2 gia prototipato)|2|R-QZ-1
8|-nnnp|p|u.feedback,sc.score|Mostra soluzioni dopo l'invio (show_results in schema ma non letto dal player)|2|R-LEZ-2
9|nnnnn|n||Mostra solo le proprie scelte|3|R-QS-8
10|nnnnn|n|sc.score|Nascondi soluzioni|2|R-QS-8
11|nnnnn|n||Timer della verifica|3|F-G
12|nnnnn|n||Visualizzazione del timer|3|R-QS-11
13|nnnnn|n||Invio automatico a tempo scaduto|3|R-QS-11
14|snsss|p|u.nav,sc.results|Pulsante finale della verifica|3
15|snsss|p|s.slide|Escludi dal menu (showInMenu)|3
16|snsss|p|sc.colors|Colori giusto/errato dal tema|3
17|--s-s|s|p.resume,p.suspend|Ripresa del quiz (stato salvato)|2
18|--s-s|?|sc.coursedone|Nessuna marcatura manuale in SCORMCraft: da confermare|0
19|snpsp|p|sc.pool,s.pool|Banca domande del corso (manca gestione a cartelle)|2
20|p-ppp|p|s.pool,sc.pool|Modifica in banca: tornare alla slide, poi rifare il gruppo|3
21|n-nnn|n||Equivalente: banca esportabile/importabile fra corsi|3|R-QS-19
22|snsss|s|sc.pool,p.draw,s.pool|"Pesca N domande" (presente)|2
23|p-ppp|p|s.pool|Aggiungi domande specifiche dalla banca|3
24|n-nnn|n|sc.pool|Escludi dal prelievo|3|R-QS-19
25|--s--|?|sc.pool|Con banca nel corso il riallineamento non serve: da confermare|0
26|snsss|p|sc.pool,s.pool|Piu gruppi e domande fisse (una slide per estrazione)|3
"""

RIGHE["NAV"] = """
1|sns-s|s|u.menu,sc.preset|Impostazioni corso: menu laterale (preset Panels)|2|F-E
2|nnnnn|n|sc.preset|Equivalente: scelta fra preset del player|3
3|sns-s|p|sc.preset|Equivalente: preset Classic (menu a scorrimento)|3
4|snsss|p|sc.nav,sc.widget|Impostazioni player: togliere il menu|3|F-E
5|nnnnn|n|sc.preset|Menu aperto all'avvio|3
6|nnnnn|n|u.menu|Sezioni chiuse/aperte nel menu|3
7|spsss|s|s.navmode,r.rules,u.menu|Impostazioni corso: navigazione vincolata (Linear); import "restricted" → linear
8|nnnnn|n|u.menu|Ricerca nel player|3
9|nnnnn|n|u.menu|"Segna come completata"|3|F-G
10|snsss|p|u.nav,sc.widget|Impostazioni player: Avanti/Indietro, posizione, tema|3
11|snsss|p|u.counter,sc.widget|Contatore "N di M" on/off|3
12|pnpsp|p|u.title,sc.widget|Intestazione di lezione (titolo nel player; layout con immagine no)|3
13|pnpsp|p|r.cover,p.resume|Copertina con Inizia/Riprendi (ripresa automatica presente)|2|R-STR-5
14|snsss|p|sc.trig,s.story|Diramazioni con pulsanti e trigger (piu potenti di Rise)|2
15|s?sss|s|u.exit,s.trig|Pulsante Esci (presente)|2
"""

RIGHE["THM"] = """
1|pppsp|p|sc.theme,s.themes,r.look|Pannello tema: "Brand" (logo, colori, font) riusabile; oggi theme pack|2
2|snsss|p|sc.preset,s.themes|Pannello tema: stile complessivo|3
3|snsss|p|s.designs,s.layouts|Modelli di copertina|3
4|sssss|p|r.cover,s.upload|Copertina: immagine con velatura e alt (import senza alt)|2
5|npnsp|p|sc.theme,r.cover|Impostazioni corso: logo (campo theme.logo senza UI; import lo mette sulla copertina)|2|F-E
6|sssss|s|sc.colors,r.look,s.themes|Pannello tema v2: colore principale (gia)|2
7|--s-s|p|a.color,a.check|Controllo contrasto (presente in Accessibilita e v2)|2
8|snsss|p|sc.colors|Accento in copertina|3
9|spsss|p|sc.theme,r.look,s.themes|Pannello tema: coppia di font|2
10|npnss|p|sc.font,r.look|Carica font proprio (import e theme pack si, Studio no)|3
11|pnpsp|p|sc.widget|Testi dell'interfaccia: oggi solo pulsanti del player|3
12|snsss|s|i.langs,sc.meta|Impostazioni corso: lingua (catalogo player in 15 lingue)|2|F-E
13|--s-s|p|i.langs|Etichette screen reader tradotte col catalogo; non personalizzabili|3
14|nnnnn|n||Set di etichette per corso|3|R-THM-11
15|nnnnn|n||Export/import etichette|3|R-THM-14
"""

RIGHE["ACC"] = """
1|-----|?|a.check|Fare e pubblicare un proprio rapporto di conformita (nessuno nel codice)|2
2|--s-s|?|u.focus|Prove reali con NVDA e VoiceOver (mai fatte)|2
3|--s-s|p|u.focus,u.menu|Player: tastiera completa da collaudare per blocco|2
4|--s-s|?|u.focus|Verificare un salto al contenuto nel player|3
5|sps-s|p|sc.meta,i.langs|Lingua del corso (import: da etichette/manifest)|2
6|nnnnn|n|d.san|Attributo lang su un passaggio (superare il limite)|3|F-D
7|--s-s|?|u.menu|Testi guida integrati nelle interazioni|3|F-C
8|pnpsp|p|d.san,a.check|Struttura a titoli in tutti i blocchi|2|R-TXT-18
9|--s-s|s|u.motion,sc.a11y|Riduzione movimento rispettata (presente)|3
10|--s-s|p|d.image,a.check|Immagini senza zoom; alt vuoto = decorativa|3
11|--s-s|p|u.phone|Reflow su telefono per slide a flusso|2
12|nnnnn|n|d.san|Didascalia tabella (caption/th)|3|R-TXT-19
13|-----|n||Nessun export PDF: quando ci sara, taggarlo|3|R-PUB-15
14|p-p--|p|a.check,a.color|Pannello "Problemi" nel builder: alt, contrasto, sottotitoli (presente in Studio)|2|F-A
"""

RIGHE["PRE"] = """
1|s-s--|s|s.preview,b.types|Intestazione: Anteprima corso o lezione (v2 gia)
2|p-p--|p|s.phone,s.preview|Anteprima computer e telefono; tablet mancante|2
3|s-s-s|p|u.phone|Flusso responsive: vale solo per slide a flusso|2|F-B
4|p-ppp|p|x.review,srv.review|Condividi per revisione (link con token o zip)|3
5|s-s--|p|srv.rev,s.history|Cronologia versioni (automatica a ogni salvataggio; senza nomi)|2
6|--s--|p|srv.rev|Versione fissata a ogni esportazione|3
"""

RIGHE["PUB"] = """
1|s--ss|s|x.export,x.ver,x.ui|Intestazione builder: Esporta → SCORM 1.2 (riusa crates/export)
2|s--ss|p|x.ver,x.ui|Esporta → SCORM 2004 (solo 4a edizione)|2|F-A
3|s--ss|s|x.ver,x.ui|Esporta → xAPI|3|F-A
4|n--nn|n|x.ver|AICC: solo su richiesta di un cliente|3
5|n--nn|n|x.ver|cmi5|3
6|s--ss|s|x.export|Pacchetto standard (e l'unico)|2
7|n--nn|n||Equivalente: ricaricare il pacchetto conservando i progressi|3|R-TRK-7
8|n--nn|n||Nessuna|0
9|n--nn|n|x.ver|Schermata LMS nascosta (SCORM 2004)|3
10|s-sss|s|r.cover|La copertina e una slide: si toglie|3
11|s-sss|s|sc.player,u.exit|Impostazioni player: mostra Esci|3
12|-----|?||Verificare che il pacchetto non invii dati d'uso|0
13|s--ss|s|x.ver,x.ui|Esporta → sito web (presente)|2|F-A
14|s--ss|p|x.ver|Istruzioni per l'iframe sul pacchetto web|3
15|n--nn|n||Esporta → PDF di archivio|3
16|s--ss|p|x.review,srv.review|Equivalente: revisione propria con commenti (presente)|3
17|p--ss|p|x.ver,x.review|Equivalente: pacchetto web su hosting proprio|3
18|p--p-|p|srv.review|Equivalente: accesso protetto (oggi solo link di revisione)|3
19|n--nn|n||Equivalente: l'LMS del cliente|0
20|sps-s|p|sc.coursedone,r.done|Vale R-TRK-1/2 (regole di completamento nel pacchetto)|3
21|n--nn|n||Equivalente: attestato e scadenze lato LMS; attestato semplice come estensione|3
22|n--nn|n||Nessuna: caricare il pacchetto sulla piattaforma|0
23|-----|n||Nessuna|0
"""

RIGHE["TRK"] = """
1|sssss|s|sc.coursedone,r.done,p.outlook|Impostazioni corso: completa al N% visto (presente in Studio)
2|pnpsp|p|sc.coursedone,sc.results,p.cmi|Impostazioni corso: quale verifica decide l'esito (oggi punteggio dell'intero corso)
3|nnnnn|n|sc.slidedone|Equivalente: completamento da attivita incorporata (R-CUS-3)|3|R-CUS-3
4|pnpsp|p|p.cmi|Stati calcolati dal player; la coppia non si sceglie|3
5|--s-s|?|p.cmi|Collaudare soglia 0% con ripresa|3
6|--s-s|s|p.resume,p.suspend|Ripresa (presente)|2
7|nnnnn|n|p.suspend|Opzione di export "azzera i progressi"|3
8|--s-s|s|p.suspend,t.suspend|Compressione e riduzione per SCORM 1.2 (presente, con test)|2
9|--p-p|p|p.xapi,p.cmi|Player: scrivere cmi.interactions in SCORM 1.2/2004 (oggi solo xAPI)
10|nnnnn|n||Risposte dei sondaggi all'LMS|3|R-INT-42
11|--n-n|n|i.langs|Registrare la lingua scelta (non c'e scelta lingua)|3|R-TRA-8
12|-----|n||Modalita diagnostica LMS nel player|2
13|n--nn|n|sc.player|Equivalente: opzioni avanzate di export (frequenza salvataggio, endpoint xAPI)|3
14|-----|n||Equivalente: statistiche dall'LMS o da un LRS|0
15|-----|n|p.xapi|Equivalente: statistiche quiz da xAPI/SCORM interactions|3|R-TRK-9
16|-----|n||Equivalente: report per persona dell'LMS|0
17|-----|n||Nessuna|0
"""

RIGHE["AI"] = """
1|pn-sp|p|cli.mcp|Equivalente esistente: assistente esterno via MCP che scrive il corso|3
2|p--sp|p|cli.mcp|Durata richiesta nel prompt all'assistente|3
3|p-psp|p|cli.mcp|Scheda obiettivi e pubblico nel builder, leggibile via MCP|3
4|p-psp|p|cli.mcp,s.thumbs|Indice modificabile prima di generare|3
5|p--sp|p|cli.mcp|Opzioni di generazione nel prompt|3
6|n--nn|n||Esporta scheda e indice per approvazione|3
7|p-psp|p|cli.mcp|Genera lezione via MCP|3
8|p-psp|p|cli.mcp|Genera blocco via MCP|3
9|p-psp|p|cli.mcp|Modifica blocco via MCP (annullabile)|3
10|p--sp|p|cli.mcp|"Impagina il mio testo" senza riscrivere|3|F-C
11|p--sp|p|cli.mcp,srv.import|Importa documento (PPTX nativo presente; PDF/Word da assistente)|2
12|s--ss|p|s.qfile|Domande da foglio di calcolo senza AI (presente)|2
13|p--sp|p|cli.mcp|Genera quiz via MCP|3
14|p-psp|p|cli.mcp|Genera verifica via MCP|3
15|p--sp|p|cli.mcp|Riassunto via MCP|3
16|p-psp|p|cli.mcp|Riscrittura del testo selezionato|3
17|p-psp|p|cli.mcp|Testo nuovo da prompt|3
18|p--nn|p|cli.mcp|Fonti lette dall'assistente|3
19|n-nnn|n||Fuori: immagini si caricano|3
20|p--sp|p|srv.import|Import PPTX/pacchetti conserva i media|3
21|p-psp|p|cli.mcp,s.find|Modifiche massive con anteprima (Trova e sostituisci presente)|3
22|n--nn|n||Fuori: richiede un servizio a pagamento|0
23|n--nn|n||Nessuna senza R-AI-22|0
24|-----|n||Equivalente: domande piu sbagliate dai dati quiz|3|R-TRK-9
25|-----|?||Verificare come si disattiva MCP|3
26|n--nn|n||Carica file dal computer (gia possibile)|0
27|s-sss|p|cli.mcp|Equivalente proprio: server MCP di SCORMCraft (presente)|3
"""

RIGHE["COL"] = """
1|p-ppp|p|srv.rev|Oggi salvataggio con rilevamento conflitti; niente editing simultaneo|3
2|p-ppp|p|srv.roles|Ruoli owner/admin/author/reviewer/viewer (presenti)|3
3|n-nnn|n||Segnale "lezione in modifica da"|3
4|n-nnn|n||Cartelle di team|3|R-STR-18
5|s-ssp|p|s.review,x.review|Commenti su slide con punto indicato (niente schermata)|2
6|s-sss|p|srv.review|Risposte ai commenti|3
7|s-sss|s|srv.review|Risolvi/riapri (presente)|3
8|s-sss|p|s.review|Commenti per slide|3
9|p-ppp|p|srv.rev,srv.review|Versioni della revisione|3
10|n-nnn|n||Allegato immagine nel commento|3
11|s-sss|s|s.review,srv.review|Commenti dentro l'editor (presente)|3
12|s-sss|p|srv.review|Revisore senza account via link; password non verificata|3
"""

RIGHE["TRA"] = """
1|nnnnn|n|sc.meta|Schema pronto ai testi per lingua; nessuna traduzione|3
2|-----|n|i.langs|Destra-sinistra in player ed editor|3
3|n-nnn|n|s.spell|Glossario di traduzione|3|R-TRA-1
4|n-nnn|n||Registro formale/informale|3|R-TRA-1
5|pnpsp|p|srv.tts,s.vo|Voce e sottotitoli per lingua (mappe per lingua in schema)|3|R-TRA-1
6|n-nnn|n||Revisione linguistica a segmenti|3|R-TRA-1
7|n-nnn|n||Ritradurre solo il modificato|3|R-TRA-9
8|nnnpn|p|sc.meta|Scelta lingua all'avvio nel player|3|R-TRA-1
9|n-nnn|n|sc.meta|Esporta XLIFF (testi via crates/edit find)|3|F-A
10|n-nnn|n||Importa XLIFF|3|R-TRA-9
11|-----|n||Nessuna: limiti di Rise|0
"""

TESTA = """
# Matrice Rise 360 → SCORMCraft

Generata da `genera_matrice.py` (giudizi in `matrice_dati.py`) su `RISE.md`. Stato del ramo `spike/builder-import-20261216`.

## Metodo

- Voci e ID da `RISE.md`; "Funzione" e il titolo della voce. Categoria dal campo "Tipo": "specifica Articulate" = ESCLUDERE (si tiene il bisogno e l'equivalente indipendente), il resto RIPROPORRE.
- **Stato** = cosa fa oggi il prodotto (Studio, player, export). Per le voci escluse e lo stato dell'equivalente. Il builder v2 e un prototipo non collegato al prodotto: e citato ma non vale da solo come "si".
- **Crea** = un autore la ottiene da zero in Studio oggi. **Recupera** = l'import Rise la porta. **Modifica** = si cambia in Studio. **Salva** = il formato del corso la conserva. **Riesporta** = arriva nel pacchetto e funziona nel player. n.a. = la capacita non ha senso per quella voce.
- "parziale" = esiste un equivalente piu povero, manuale (es. pulsanti + livelli + trigger al posto di un blocco) o solo in un livello (schema o player senza UI).
- Evidenza = prima riga del file che corrisponde a un'ancora cercata dallo script. Indica dove guardare, non dimostra da sola il giudizio. Per i "no" l'assenza viene da ricerche testuali nel codice, non da prove nell'app.
- Nessuna prova nell'interfaccia, nessun LMS, nessun corso Rise nuovo importato per questa matrice. I giudizi vengono dalla lettura del codice.
- Un solo controllo eseguito: `scormcraft_render::html::sanitize` su una tabella e un link http restituisce `ab` (griglia persa) e il link senza `href`.
- Priorita: P1 = 30 voci che servono alla fedelta dei corsi importati o sono la base del builder; P2 = utile al formatore; P3 = di nicchia; "-" = niente da fare.
- "Dove e come": posizioni nella struttura di `experiments/ux-builder-v2` (libreria blocchi, barra blocco, pannello proprieta, indice, intestazione) piu "Impostazioni corso", che in v2 non esiste ancora.
- Nei corsi campione (`locale/censimento.jsonl`, 8 cartelle) i blocchi piu usati sono continua, titoli, video e domande a scelta; le lezioni sono tutte a blocchi.
"""

CODA = """
## Estensioni originali proposte per SCORMCraft

Nate dal codice o dai bisogni emersi, non copiate da Rise.

1. **Rapporto di fedelta dell'import**: le note di `rise.rs` diventano un elenco cliccabile "perso / semplificato" per slide, con correzione guidata (oggi alcune perdite sono mute: sezioni, alt, checklist).
2. **"Ricostruisci come blocco"**: l'import genera gia pulsanti e livelli riconoscibili (`model::tabs_slide`); riconoscerli e riaprirli come Fisarmonica/Schede/Flashcard con le voci.
3. **Controllo "il corso si puo completare?"** nel builder: `crates/player/src/completion.rs` lo calcola gia, va mostrato accanto alle impostazioni.
4. **Controllo accessibilita continuo** nel foglio, con correzione in un clic (`crates/a11y`).
5. **Glossario e Risorse come blocchi**: esistono nel player, Rise non ha il glossario.
6. **Punti e penalita per domanda** (gia in schema) e **ripasso della slide dopo risposta errata** (`remediation`), esposti nel pannello domanda.
7. **Variabili e diramazioni semplificate**: "se sbaglia, mostra questo blocco", sopra i trigger esistenti.
8. **Voce locale senza servizi esterni** (Kokoro) applicata a tutta la lezione dal testo dei blocchi.
9. **Revisione senza account e senza cloud**: zip di revisione con commenti reimportabili (`crates/export/src/review.rs`).
10. **Prova di riapertura**: dopo l'export, reimportare il pacchetto e confrontare (il `course.json` incluso lo rende un controllo automatico).
11. **Attestato di completamento** generato dal player, per chi non ha un LMS che lo faccia.
"""
