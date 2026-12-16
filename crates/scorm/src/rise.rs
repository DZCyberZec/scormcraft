//! Articulate Rise 360 packages.
//!
//! Rise draws its pages with its own scripts, so the published HTML holds
//! nothing to convert. The content itself ships as `runtime-data.js`:
//! `__jsonp("runtime-data.js","<base64 of JSON>")`. This reads that JSON.
//!
//! Each lesson becomes a scene; its blocks become slides, a "continue"
//! divider closing the slide. Text, lists, images and video become the same
//! text and media blocks as an HTML page; a multiple-choice or multiple-
//! response knowledge check becomes a quiz slide. Any other block (accordion,
//! tabs, ...) keeps its text and media as plain content, and is named in the
//! notes; a block with nothing to keep is named as left out.

use std::collections::{BTreeMap, HashMap};

use base64::{engine::general_purpose::STANDARD, Engine};
use regex::Regex;
use scraper::{ElementRef, Html, Node};
use serde_json::{json, Value};

use crate::archive::Package;
use crate::assets::AssetSink;
use crate::build::{self, Built, Ctx, Kind};
use crate::error::ImportError;
use crate::html::{self, Piece};
use crate::manifest::{Manifest, ScormVersion};
use crate::model::{self, Choice, MediaKind, Stem};

/// The most characters one split paragraph holds: what fits the slide's body area.
const MAX_PARA_CHARS: usize = html::MAX_TEXT_LINES * html::CHARS_PER_LINE;

/// The most bytes of `runtime-data.js` read (it holds the course JSON as base64).
const MAX_RUNTIME_BYTES: u64 = 16 * 1024 * 1024;

/// Titles longer than this stay in the body of the slide.
const MAX_TITLE_CHARS: usize = 80;

/// The Rise course data in the package, if it has any: its path and JSON.
pub(crate) fn detect(pkg: &Package, notes: &mut Vec<String>) -> Option<(String, Value)> {
    let rx = Regex::new(r#"(?s)^\s*__jsonp\(\s*"[^"]*"\s*,\s*"([^"]*)""#).expect("static regex");
    for p in pkg.paths().filter(|p| p.rsplit('/').next().is_some_and(|n| n.eq_ignore_ascii_case("runtime-data.js"))) {
        let Some(bytes) = pkg.get(p) else { continue };
        if bytes.len() as u64 > MAX_RUNTIME_BYTES {
            notes.push(format!("{p} is too large to read and was skipped."));
            continue;
        }
        let text = String::from_utf8_lossy(bytes);
        let Some(c) = rx.captures(&text) else {
            continue;
        };
        let b64: String = c[1].chars().filter(|c| !c.is_whitespace()).collect();
        let data = STANDARD.decode(b64).ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()).filter(|d| d["course"]["lessons"].is_array());
        match data {
            Some(d) => return Some((p.to_owned(), d)),
            None => notes.push(format!("{p} looks like Rise 360 course data but could not be read.")),
        }
    }
    None
}

/// The file name of a Rise image inside `assets/`.
fn image_key(img: &Value) -> &str {
    ["src", "key"].iter().map(|k| s(img, k)).find(|k| !k.is_empty() && !k.starts_with("rise/")).unwrap_or_else(|| s(img, "crushedKey"))
}

fn s<'v>(v: &'v Value, key: &str) -> &'v str {
    v[key].as_str().unwrap_or("")
}

fn arr<'v>(v: &'v Value, key: &str) -> &'v [Value] {
    v[key].as_array().map_or(&[], Vec::as_slice)
}

/// Elements whose end starts a new line of text, so neighbouring words do not run together.
const BLOCK_TAGS: [&str; 22] =
    ["p", "div", "li", "ul", "ol", "br", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "td", "th", "table", "blockquote", "section", "article", "pre", "dt", "dd"];

fn text_of(el: ElementRef, out: &mut String) {
    for child in el.children() {
        match child.value() {
            Node::Text(t) => out.push_str(t),
            Node::Element(e) if !matches!(e.name(), "script" | "style") => {
                let block = BLOCK_TAGS.contains(&e.name());
                if block {
                    out.push('\n');
                }
                if let Some(c) = ElementRef::wrap(child) {
                    text_of(c, out);
                }
                if block {
                    out.push('\n');
                }
            }
            _ => {}
        }
    }
}

/// The text of some HTML, a line per block.
fn lines_of(html: &str) -> Vec<String> {
    if scormcraft_core::html_nests_too_deeply(html) {
        return Vec::new();
    }
    let mut text = String::new();
    text_of(Html::parse_fragment(html).root_element(), &mut text);
    text.lines().map(|l| l.split_whitespace().collect::<Vec<_>>().join(" ")).filter(|l| !l.is_empty()).collect()
}

/// The text of some HTML, on one line.
fn plain(html: &str) -> String {
    lines_of(html).join(" ")
}

/// Wording of a note in the course language: Italian for `it`, English otherwise.
fn say(locale: &str, it: String, en: String) -> String {
    if model::is_italian(locale) { it } else { en }
}

/// `1 slide`, `3 slides`: the count with its word, `it` and `en` giving (one, many).
fn count(locale: &str, n: usize, it: (&str, &str), en: (&str, &str)) -> String {
    let (one, many) = if model::is_italian(locale) { it } else { en };
    format!("{n} {}", if n == 1 { one } else { many })
}

const SLIDES: ((&str, &str), (&str, &str)) = (("slide", "slide"), ("slide", "slides"));
const SCENES: ((&str, &str), (&str, &str)) = (("scena", "scene"), ("scene", "scenes"));
const TEXT_BLOCKS: ((&str, &str), (&str, &str)) = (("blocco di testo", "blocchi di testo"), ("text block", "text blocks"));

/// Keys that hold visible text in the items of blocks `item` does not know, in reading order.
const TEXT_KEYS: [&str; 20] = [
    "heading", "title", "label", "front", "text", "content", "subtitle", "paragraph", "quote", "description", "caption", "author", "answer", "back", "rows", "cells", "columns", "steps", "cards", "sections",
];
/// What `item` reads itself; the rest of [`TEXT_KEYS`] is read generically.
const ITEM_KEYS: [&str; 7] = ["heading", "title", "paragraph", "quote", "description", "caption", "author"];

/// HTML of all the visible text under `v`, in reading order: strings, table rows (cells joined by " | ")
/// and links. Only the keys of [`TEXT_KEYS`] are followed, so ids, styles and media keys stay out.
fn gather(v: &Value, keys: &[&str], depth: usize, out: &mut String) {
    if depth > 6 {
        return;
    }
    match v {
        Value::String(t) if !plain(t).is_empty() => out.push_str(&if t.contains('<') { t.clone() } else { format!("<p>{t}</p>") }),
        Value::Array(a) => {
            let cells: Vec<String> = a.iter().filter_map(Value::as_str).map(plain).filter(|c| !c.is_empty()).collect();
            if a.len() > 1 && cells.len() == a.len() {
                out.push_str(&format!("<p>{}</p>", model::escape(&cells.join(" | "))));
            } else {
                a.iter().for_each(|x| gather(x, &TEXT_KEYS, depth + 1, out));
            }
        }
        Value::Object(o) => {
            let url = ["url", "href", "link"].iter().filter_map(|k| o.get(*k)).filter_map(Value::as_str).map(str::trim).find(|u| html::is_safe_link(u));
            // The link's words are the object's own label, read once.
            let label = url.and_then(|_| ["label", "title", "text", "heading"].into_iter().filter(|k| keys.contains(k)).find(|k| o.get(*k).and_then(Value::as_str).is_some_and(|t| !plain(t).is_empty())));
            for k in keys.iter().filter(|k| Some(**k) != label) {
                if let Some(x) = o.get(*k) {
                    gather(x, &TEXT_KEYS, depth + 1, out);
                }
            }
            if let Some(u) = url {
                let words = label.map_or_else(|| u.to_owned(), |k| plain(s(v, k)));
                out.push_str(&format!("<p><a href=\"{}\">{}</a></p>", model::escape(u).replace('"', "&quot;"), model::escape(&words)));
            }
        }
        _ => {}
    }
}


/// Sentences of `text`, escaped, grouped into `<p>` blocks of at most [`MAX_PARA_CHARS`] characters.
fn paragraphs(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut n = 0;
    for sentence in text.split_inclusive(['.', '!', '?']) {
        let chars: Vec<char> = sentence.chars().collect();
        for part in chars.chunks(600) {
            let esc = model::escape(&part.iter().collect::<String>());
            // The second test keeps the escaped HTML under what a text block takes.
            if (n + part.len() > MAX_PARA_CHARS || cur.len() + esc.len() > 4000) && !cur.is_empty() {
                out.push(format!("<p>{}</p>", std::mem::take(&mut cur)));
                n = 0;
            }
            cur.push_str(&esc);
            n += part.len();
        }
    }
    if !cur.trim().is_empty() {
        out.push(format!("<p>{}</p>", cur.trim()));
    }
    out
}

pub(crate) fn build(pkg: &Package, path: &str, data: &Value, manifest: Option<Manifest>, language: Option<&str>) -> Result<Built, ImportError> {
    let course = &data["course"];
    let mut manifest = manifest.unwrap_or(Manifest {
        version: ScormVersion::V12,
        schema_version: None,
        title: None,
        description: None,
        language: None,
        items: Vec::new(),
        resources: HashMap::new(),
        resource_order: Vec::new(),
        mastery: None,
        notes: Vec::new(),
    });
    if let Some(l) = language {
        manifest.language = Some(l.into());
    }
    let mut cx = Ctx {
        pkg,
        manifest: &manifest,
        locale: manifest.language.as_deref().map_or_else(|| "en".into(), model::locale_or_en),
        assets: AssetSink::default(),
        notes: manifest.notes.clone(),
        pools: Vec::new(),
        has_quiz: false,
        parsed: Vec::new(),
        parses: 0,
        work: 0,
        work_said: false,
    };
    if manifest.language.is_none() {
        cx.notes.push(say(&cx.locale, "Lingua non rilevata: impostala nelle impostazioni del corso.".into(), "Language not detected: set it in the course settings.".into()));
    }
    let course_title = plain(s(course, "title"));
    let loc = cx.locale.clone();
    let mut scenes = Vec::new();
    let mut total = 0;
    for lesson in arr(course, "lessons") {
        if scenes.len() >= build::MAX_SCENES || total >= build::MAX_IMPORT_SLIDES {
            let (sc, sl) = (count(&loc, scenes.len(), SCENES.0, SCENES.1), count(&loc, total, SLIDES.0, SLIDES.1));
            cx.notes.push(say(&loc, format!("Import interrotto a {sc} e {sl}: le lezioni restanti sono state escluse."), format!("Import stopped at {sc} and {sl}; the remaining lessons were left out.")));
            break;
        }
        let lesson_title = plain(s(lesson, "title"));
        if s(lesson, "type") != "blocks" {
            if !arr(lesson, "items").is_empty() {
                let (name, ty) = (model::clip(&lesson_title, 60), s(lesson, "type"));
                cx.notes.push(say(&loc, format!("La lezione Rise \"{name}\" è di tipo {ty}, non supportato, ed è stata esclusa."), format!("Rise lesson \"{name}\" is a {ty} lesson, which is not supported, and was left out.")));
            }
            continue;
        }
        let mut b = Lesson { cx: &mut cx, from: path, title: lesson_title.clone(), slides: Vec::new(), cur: Vec::new(), cur_title: None, title_center: false, extra: false, unmapped: BTreeMap::new(), n: 0, block_no: 0 };
        for block in arr(lesson, "items") {
            if total + b.slides.len() >= build::MAX_IMPORT_SLIDES {
                break;
            }
            b.block_no += 1;
            b.block(block);
        }
        b.flush();
        let Lesson { mut slides, unmapped, .. } = b;
        slides.truncate(build::MAX_IMPORT_SLIDES - total);
        total += slides.len();
        for (kind, (count, kept)) in unmapped {
            let lesson = model::clip(&lesson_title, 60);
            cx.notes.push(match kept {
                true if kind.starts_with("interactive/") => say(
                    &loc,
                    format!("Il blocco Rise \"{kind}\" (x{count}) in \"{lesson}\" è stato mantenuto come sezioni con titolo: c'è tutto il testo, senza l'interazione."),
                    format!("Rise block \"{kind}\" (x{count}) in \"{lesson}\" was kept as titled sections: all its text is there, without the interaction."),
                ),
                true => say(
                    &loc,
                    format!("Il blocco Rise \"{kind}\" (x{count}) in \"{lesson}\" non ha un equivalente nativo: testo e contenuti multimediali sono stati mantenuti come contenuto semplice (l'aspetto è semplificato)."),
                    format!("Rise block \"{kind}\" (x{count}) in \"{lesson}\" has no native equivalent; its text and media were kept as plain content (the layout is simplified)."),
                ),
                false => say(
                    &loc,
                    format!("Il blocco Rise \"{kind}\" (x{count}) in \"{lesson}\" non ha un equivalente nativo ed è stato escluso."),
                    format!("Rise block \"{kind}\" (x{count}) in \"{lesson}\" has no native equivalent; it was left out."),
                ),
            });
        }
        build::push_scene(&mut cx.notes, &mut scenes, &lesson_title, slides);
    }
    if scenes.is_empty() {
        return Err(ImportError::Empty);
    }
    name_repeated_slides(&loc, &mut scenes);
    let look = Look::read(&mut cx, path, data);
    cx.notes.push(say(
        &loc,
        "Le lezioni Rise scorrono in verticale; qui ogni lezione è un insieme di slide fisse tagliate ai divisori \"continua\", quindi il ritmo della pagina cambia. Animazioni e sfondi dei blocchi non sono riprodotti.".into(),
        "Rise lessons scroll vertically; here each lesson is a set of fixed slides cut at the \"continue\" dividers, so the page rhythm differs. Block animations and per-block backgrounds are not reproduced.".into(),
    ));
    let description = Some(lines_of(s(course, "description")).join("\n"));
    let mut course = model::course(model::Draft { title: course_title.clone(), description, locale: cx.locale.clone(), scenes, pools: Vec::new(), pass_percent: None, has_quiz: cx.has_quiz });
    look.apply(&mut cx, &mut course, &course_title);
    rules(data, &cx.locale, &mut course, &mut cx.notes);
    Ok(Built { course, assets: cx.assets.into_assets(), notes: cx.notes })
}

/// Rise titles every video "Watch the following video" and every question "Answer the following
/// question", which makes the course menu a list of twins. A slide whose name another slide has
/// takes a number and its question or caption; any other twin takes a number.
fn name_repeated_slides(locale: &str, scenes: &mut [Value]) {
    let slides = || scenes.iter().flat_map(|sc| sc["slides"].as_array().into_iter().flatten());
    let mut seen: HashMap<String, usize> = HashMap::new();
    slides().for_each(|sl| *seen.entry(s(sl, "name").to_owned()).or_default() += 1);
    let (mut question, mut video, mut twin) = (0, 0, HashMap::<String, usize>::new());
    for sl in scenes.iter_mut().flat_map(|sc| sc["slides"].as_array_mut().into_iter().flatten()) {
        let name = s(sl, "name").to_owned();
        let has_video = sl["blocks"].as_array().is_some_and(|b| b.iter().any(|b| b["type"] == "video"));
        let is_quiz = sl["type"] == "quiz";
        // Numbered in course order, whether or not this one is a twin.
        let (kind, n) = if is_quiz {
            question += 1;
            (model::tr(locale, "Domanda", "Question"), question)
        } else if has_video {
            video += 1;
            (model::tr(locale, "Video", "Video"), video)
        } else {
            let k = twin.entry(name.clone()).or_default();
            *k += 1;
            ("", *k)
        };
        if seen[&name] < 2 {
            continue;
        }
        // The question's words, or the first text after the title: what tells the slide apart.
        let first = |v: &Value| v.as_object().and_then(|m| m.values().next()).and_then(Value::as_str).map(plain).unwrap_or_default();
        let detail = if is_quiz {
            first(&sl["question"]["prompt"])
        } else {
            sl["blocks"].as_array().into_iter().flatten().filter(|b| b["type"] == "text").skip(1).map(|b| first(&b["content"])).find(|t| !t.is_empty()).unwrap_or_default()
        };
        let new = match (kind.is_empty(), detail.is_empty()) {
            (true, _) => format!("{name} ({n})"),
            (false, true) => format!("{kind} {n}"),
            (false, false) => format!("{kind} {n}: {}", model::clip(&detail, 40)),
        };
        sl["name"] = model::slide_name(&new).into();
    }
}

/// Navigation, completion and the "finish this before going on" gates of the Rise course.
fn rules(data: &Value, locale: &str, course: &mut Value, notes: &mut Vec<String>) {
    let rise = &data["course"];
    let mode = Some(s(rise, "navigationMode")).filter(|m| !m.is_empty()).unwrap_or_else(|| s(&rise["navigation"], "mode"));
    let gated = match mode {
        "restricted" => true,
        "free" => false,
        other => {
            notes.push(say(
                locale,
                format!("La modalità di navigazione Rise \"{other}\" non è nota: il corso resta lineare, una slide dopo l'altra, senza blocchi su video o quiz."),
                format!("Rise navigation mode \"{other}\" is not known: the course stays linear, one slide after the other, without gates on video or quizzes."),
            ));
            course["navigation"] = json!({ "mode": "linear", "allowSkip": false });
            return completion(data, locale, course, notes);
        }
    };
    course["navigation"] = json!({ "mode": if gated { "linear" } else { "free" }, "allowSkip": !gated });
    if gated {
        let mut vars = Vec::new();
        let mut has_video = false;
        let tr = |it, en| model::tr(locale, it, en);
        for (no, slide) in course["scenes"].as_array_mut().into_iter().flatten().flat_map(|sc| sc["slides"].as_array_mut()).flatten().enumerate() {
            let media: Vec<Value> = arr(slide, "blocks").iter().filter(|b| matches!(s(b, "type"), "video" | "audio")).map(|b| b["id"].clone()).collect();
            has_video |= arr(slide, "blocks").iter().any(|b| s(b, "type") == "video");
            let quiz = s(slide, "type") == "quiz";
            if media.is_empty() && !quiz {
                continue;
            }
            // The lock is raised on every visit, so a flag remembers that the slide was done once.
            let var = model::new_id("var");
            let has_video = arr(slide, "blocks").iter().any(|b| s(b, "type") == "video");
            // (done, lock, unlock) names, Italian or English.
            let (done, lock, open) = match (quiz, has_video) {
                (true, _) => (tr("domanda superata", "question passed"), tr("Blocca Avanti finché la domanda non è superata", "Lock Next until the question is passed"), tr("Sblocca Avanti con risposta corretta", "Unlock Next on a correct answer")),
                (_, true) => (tr("video guardato", "video watched"), tr("Blocca Avanti finché il video non finisce", "Lock Next until the video ends"), tr("Sblocca Avanti a fine video", "Unlock Next at the end of the video")),
                _ => (tr("audio ascoltato", "audio played"), tr("Blocca Avanti finché l'audio non finisce", "Lock Next until the audio ends"), tr("Sblocca Avanti a fine audio", "Unlock Next at the end of the audio")),
            };
            let name = format!("Slide {} {} ({done})", no + 1, tr("completata", "completed"));
            vars.push(json!({ "id": var, "name": name, "type": "boolean", "defaultValue": false }));
            let unlock = json!([{ "type": "unlockNavigation", "direction": "next" }, { "type": "setVariable", "variableId": var, "value": true }]);
            let mut triggers = vec![json!({ "id": model::new_id("trigger"), "name": lock, "event": { "type": "slideStart" },
                "conditions": [{ "variableId": var, "operator": "==", "value": false }], "actions": [{ "type": "lockNavigation", "direction": "next" }] })];
            // shortcut: with several media on one slide the first to end unlocks it; upgrade with a counter if that matters.
            let events = if quiz { vec![json!({ "type": "quizPass" })] } else { media.into_iter().map(|id| json!({ "type": "mediaComplete", "objectId": id })).collect() };
            triggers.extend(events.into_iter().map(|event| json!({ "id": model::new_id("trigger"), "name": open, "event": event, "actions": unlock })));
            match slide["triggers"].as_array_mut() {
                Some(t) => t.extend(triggers),
                None => slide["triggers"] = json!(triggers),
            }
            if quiz {
                slide["question"]["maxAttempts"] = json!(0); // Rise lets the learner retry until correct
            }
        }
        let gates = vars.len();
        if has_video {
            course["navigation"]["videoGuard"] = json!("always");
            notes.push(say(
                locale,
                "Protezione video: Avanti attende la durata completa del video su ogni dispositivo, anche se accelerato.".into(),
                "Video guard: Next waits for the full video length on every device, even if the video is sped up.".into(),
            ));
        }
        course["variables"] = json!(vars);
        let n = count(locale, gates, SLIDES.0, SLIDES.1);
        notes.push(say(
            locale,
            format!("La navigazione Rise \"restricted\" è diventata lineare senza salti. Su {n} con video, audio o quiz, Avanti resta bloccato finché il contenuto non è finito o la domanda non ha risposta corretta (tentativi illimitati), come in Rise; una volta fatto, restano aperte. I divisori \"continua\" tagliano soltanto le slide, non bloccano."),
            format!("Rise \"restricted\" navigation became linear navigation without skipping. Next is locked on {n} with a video, audio or quiz until the media has ended or the question is answered correctly (unlimited attempts), as Rise does; once done, a slide stays open. The \"continue\" dividers only cut slides, they do not block."),
        ));
    } else {
        notes.push(say(locale, "La navigazione Rise è libera: l'utente può andare a qualsiasi slide.".into(), "Rise navigation is free: the learner can go to any slide.".into()));
    }
    completion(data, locale, course, notes);
}

/// The Rise completion percentage and scoring, as far as SCORMCraft has an equivalent.
fn completion(data: &Value, locale: &str, course: &mut Value, notes: &mut Vec<String>) {
    match data["course"]["exportSettings"]["completionPercentage"].as_f64() {
        Some(p) if p >= 100.0 => course["completion"] = json!({ "courseRules": [{ "type": "allSlides" }], "logicOperator": "all" }),
        Some(p) => {
            course["completion"] = json!({ "courseRules": [{ "type": "percentViewed", "minimum": p.max(0.0) }], "logicOperator": "all" });
            notes.push(say(
                locale,
                format!("Rise completa il corso al {p}%: il corso si completa quando è stato visto il {p}% delle slide."),
                format!("Rise completes the course at {p}%: the course completes when {p}% of the slides were viewed."),
            ));
        }
        None => notes.push(say(
            locale,
            "Percentuale di completamento Rise non trovata: il corso si completa quando tutte le slide sono state viste.".into(),
            "Rise completion percentage not found: the course completes when all slides were viewed.".into(),
        )),
    }
    // shortcut: Rise knowledge checks carry no pass mark in the export, so the default passing score stays.
    notes.push(say(
        locale,
        "L'esportazione Rise non ha un punteggio minimo: vale quello predefinito di SCORMCraft (80%) e l'opzione di tracciamento di Rise non è riprodotta.".into(),
        "Rise has no pass mark in its export: SCORMCraft's default passing score (80%) applies, and the Rise reporting option is not reproduced.".into(),
    ));
}

/// The Rise course's look: colour, fonts, cover and logo.
struct Look {
    /// `#rrggbb`.
    color: String,
    rounded: bool,
    hide_cover: bool,
    /// Percent of the cover picture covered by the colour veil.
    alpha: f64,
    heading: String,
    body: String,
    /// Font registry entries of the two typefaces.
    fonts: serde_json::Map<String, Value>,
    cover: Option<String>,
    logo: Option<(String, f64, f64)>,
}

impl Look {
    fn read(cx: &mut Ctx, from: &str, data: &Value) -> Self {
        let course = &data["course"];
        let theme = &course["theme"];
        let hex = |c: &str| Some(c.trim()).filter(|c| c.len() == 7 && c.starts_with('#') && c[1..].chars().all(|d| d.is_ascii_hexdigit())).map(str::to_ascii_lowercase);
        let color = hex(s(theme, "colorAccent")).or_else(|| hex(s(course, "color"))).unwrap_or_else(|| "#0066cc".into());
        let mut fonts = serde_json::Map::new();
        let dir = from.rsplit_once('/').map_or(String::new(), |(d, _)| format!("{d}/"));
        let mut face = |cx: &mut Ctx, name: &str| -> String {
            if name.is_empty() || name.chars().count() > 255 {
                return "Inter".to_owned();
            }
            let mut got = false;
            for f in arr(data, "fonts").iter().filter(|f| s(f, "name") == name) {
                let font_file = |p: &String| p.starts_with(&format!("{dir}lib/fonts/")) && p.rsplit_once('.').is_some_and(|(_, e)| ["woff", "woff2", "ttf", "otf"].iter().any(|x| e.eq_ignore_ascii_case(x)));
                let Some(url) = Package::resolve_ref(from, &format!("lib/fonts/{}", s(f, "key"))).filter(font_file).and_then(|p| cx.assets.intern(cx.pkg, &p)) else { continue };
                let weight = s(f, "weight").parse::<u16>().ok().filter(|w| (100..=900).contains(w) && w % 100 == 0).unwrap_or(400);
                let italic = s(f, "style") == "italic";
                let key: String = format!("{name}-{weight}{}", if italic { "-italic" } else { "" }).chars().map(|c| if c.is_ascii_alphanumeric() { c.to_ascii_lowercase() } else { '-' }).take(80).collect();
                let entry = serde_json::json!({ "id": model::new_id("font"), "family": name, "source": "uploaded", "weights": [weight.to_string()], "italic": italic, "url": url, "fallback": "sans-serif" });
                fonts.insert(key, entry);
                got = true;
            }
            if !got {
                cx.notes.push(say(&cx.locale, format!("Il font {name} non è nel pacchetto: usato Inter."), format!("Font {name} not available in the package, used Inter.")));
            }
            if got { name.to_owned() } else { "Inter".to_owned() }
        };
        let heading = face(cx, s(course, "headingTypeface"));
        let body = if s(course, "bodyTypeface") == s(course, "headingTypeface") { heading.clone() } else { face(cx, s(course, "bodyTypeface")) };
        let mut lesson = Lesson { cx, from, title: String::new(), slides: Vec::new(), cur: Vec::new(), cur_title: None, title_center: false, extra: false, unmapped: BTreeMap::new(), n: 0, block_no: 0 };
        let hide_cover = theme["hideCoverPage"].as_bool().unwrap_or(false);
        let cover_img = &course["coverImage"]["media"]["image"];
        let cover = (!hide_cover && cover_img.is_object()).then(|| lesson.asset(image_key(cover_img), "Cover image", Kind::Image)).flatten();
        let logo_img = &course["media"]["image"];
        let logo = (!hide_cover && logo_img.is_object()).then(|| lesson.asset(image_key(logo_img), "Logo", Kind::Image)).flatten().map(|src| {
            let (w, h) = (logo_img["width"].as_f64().unwrap_or(140.0), logo_img["height"].as_f64().unwrap_or(105.0));
            let scale = (140.0 / w.max(1.0)).min(90.0 / h.max(1.0));
            (src, (w * scale).round().max(1.0), (h * scale).round().max(1.0))
        });
        let alpha = theme["coverImageAlpha"].as_f64().or_else(|| course["coverImage"]["alpha"].as_f64()).unwrap_or(50.0).clamp(0.0, 100.0);
        Look { color, rounded: s(theme, "blockCorners") != "SQUARE", hide_cover, alpha, heading, body, fonts, cover, logo }
    }

    /// Fonts, title colour, picture corners and button colours of blocks.
    fn style(&self, locale: &str, blocks: &mut [Value]) {
        for b in blocks {
            match b["type"].as_str() {
                Some("text") => {
                    let is_title = b["style"]["fontSize"].as_f64() == Some(model::TITLE_FONT);
                    b["style"]["fontFamily"] = if is_title { "var(--pd-font-heading)" } else { "var(--pd-font-body)" }.into();
                    if is_title {
                        b["style"]["color"] = self.color.clone().into();
                    }
                }
                // A tab not shown is pale with the accent as its text; the shown tab and Submit are solid.
                // Tabs and Close are boxes with a thin accent border, rounded and lightly shadowed;
                // a point's marker is a round white-rimmed dot.
                Some("button") => {
                    let name = b["name"].as_str().unwrap_or("").to_owned();
                    let tab = model::is_tab_name(locale, &name);
                    let pale = tab && name.starts_with(model::idle_tab_prefix(locale));
                    b["fill"] = if pale { mix(&self.color, "#ffffff", 0.88) } else { self.color.clone() }.into();
                    if pale {
                        b["style"]["color"] = self.color.clone().into();
                    }
                    let shadow = serde_json::json!({ "offsetX": 0, "offsetY": 2, "blur": 8, "spread": 0, "color": "rgba(0,0,0,0.18)", "inset": false });
                    if tab || name.starts_with(model::close_prefix(locale)) {
                        b["border"] = serde_json::json!({ "width": 2, "color": self.color, "style": "solid", "radius": if self.rounded { 12 } else { 0 } });
                        b["shadow"] = shadow;
                    } else if name.starts_with(model::marker_prefix(locale)) {
                        b["border"] = serde_json::json!({ "width": 3, "color": "#ffffff", "style": "solid", "radius": 999 });
                        b["shadow"] = shadow;
                    }
                }
                // A text block that scrolls holds blocks of its own.
                Some("scroll-panel") => {
                    if let Some(children) = b.get_mut("innerBlocks").and_then(Value::as_array_mut) {
                        self.style(locale, children);
                    }
                }
                // The tab buttons and their title sit in flow containers.
                Some("container") => {
                    if let Some(children) = b.get_mut("children").and_then(Value::as_array_mut) {
                        self.style(locale, children);
                    }
                }
                Some("image" | "video") if self.rounded => b["border"] = serde_json::json!({ "width": 0, "color": "#000000", "style": "solid", "radius": 12 }),
                _ => {}
            }
        }
    }

    /// Theme, fonts, cover slide and title/media styling on the built course.
    fn apply(self, cx: &mut Ctx, course: &mut Value, title: &str) {
        let (white, locale) = ("#ffffff", cx.locale.clone());
        course["theme"] = serde_json::json!({
            "id": "rise-import", "name": "Rise",
            "colors": { "primary": self.color, "accent": self.color, "secondary": mix(&self.color, "#000000", 0.35), "background": white, "surface": mix(&self.color, white, 0.93), "text": "#333333", "textLight": "#666666" },
            "fonts": { "heading": self.heading, "body": self.body },
        });
        course["fonts"] = Value::Object(self.fonts.clone());
        for scene in course["scenes"].as_array_mut().into_iter().flatten() {
            for slide in scene["slides"].as_array_mut().into_iter().flatten() {
                if let Some(blocks) = slide.get_mut("blocks").and_then(Value::as_array_mut) {
                    self.style(&locale, blocks);
                }
                for layer in slide.get_mut("layers").and_then(Value::as_array_mut).into_iter().flatten() {
                    if let Some(blocks) = layer.get_mut("blocks").and_then(Value::as_array_mut) {
                        self.style(&locale, blocks);
                    }
                }
            }
        }
        if self.hide_cover {
            return;
        }
        let mut blocks = Vec::new();
        let mut t = model::centered(model::title_block(&locale, title));
        t.base.position = scormcraft_core::schema::Position { x: model::MARGIN, y: 200.0 };
        t.base.size = scormcraft_core::schema::Size { width: model::CONTENT_W, height: 320.0 };
        if let scormcraft_core::schema::BlockKind::Text { style, .. } = &mut t.kind {
            style.font_size = 56.0;
            style.color = scormcraft_core::Color::hex(white);
            style.vertical_align = scormcraft_core::schema::VerticalAlign::Center;
            style.font_family = "var(--pd-font-heading)".into();
        }
        blocks.push(t);
        if let Some(b) = self.logo.as_ref().and_then(|(src, w, h)| model::image_block(&locale, src, "Logo", 40.0, *w, *h)) {
            let mut b = b;
            b.base.position.x = model::MARGIN / 2.0;
            b.base.fill = Some(scormcraft_core::Color::hex(white));
            blocks.push(b);
        }
        let mut layers = Vec::new();
        if let Some(src) = &self.cover {
            layers.push(serde_json::json!({ "kind": "image", "src": src, "fit": "cover" }));
        }
        layers.push(serde_json::json!({ "kind": "color", "value": self.color, "opacity": if self.cover.is_some() { self.alpha / 100.0 } else { 1.0 } }));
        let mut slide = model::content_slide(title, &blocks, None);
        slide["backgroundStack"] = serde_json::json!({ "layers": layers, "mode": "replace" });
        if let Some(first) = course["scenes"][0]["slides"].as_array_mut() {
            if first.len() >= scormcraft_core::limits::MAX_ITEMS {
                first.pop();
                let max = scormcraft_core::limits::MAX_ITEMS;
                cx.notes.push(say(
                    &locale,
                    format!("L'ultima slide della prima scena è stata esclusa per far posto alla slide di copertina (al massimo {max} slide per scena)."),
                    format!("The first scene's last slide was left out to make room for the cover slide (at most {max} slides a scene)."),
                ));
            }
            first.insert(0, slide);
        }
        if self.cover.is_none() {
            cx.notes.push(say(&locale, "Il corso non ha un'immagine di copertina: la slide di copertina è a tinta unita.".into(), "The course has no cover picture: the cover slide is the plain main colour.".into()));
        }
    }
}

/// `a` moved `t` of the way towards `b`, as `#rrggbb`.
fn mix(a: &str, b: &str, t: f64) -> String {
    let ch = |h: &str, i: usize| f64::from(u8::from_str_radix(&h[1 + 2 * i..3 + 2 * i], 16).unwrap_or(0));
    format!("#{}", (0..3).map(|i| format!("{:02x}", (ch(a, i) + (ch(b, i) - ch(a, i)) * t).round() as u8)).collect::<String>())
}

/// Blocks of one lesson, gathered into slides.
struct Lesson<'c, 'a> {
    cx: &'c mut Ctx<'a>,
    /// The data file, which media paths are relative to.
    from: &'c str,
    title: String,
    slides: Vec<Value>,
    cur: Vec<Piece>,
    cur_title: Option<String>,
    /// The pending title was centred in Rise.
    title_center: bool,
    /// Text was read from keys `item` does not know, for the block being read.
    extra: bool,
    /// Rise block kind to how many were seen and whether anything was kept.
    unmapped: BTreeMap<String, (usize, bool)>,
    /// Content slides closed so far, for their names.
    n: usize,
    /// The block being read, counted from 1, for notes.
    block_no: usize,
}

impl Lesson<'_, '_> {
    /// Close the slide being built.
    fn flush(&mut self) {
        if self.cur.is_empty() && self.cur_title.is_none() {
            return;
        }
        self.n += 1;
        let name = self.cur_title.take().unwrap_or_else(|| if self.n == 1 { self.title.clone() } else { format!("{} {}", self.title, self.n) });
        let pieces = std::mem::take(&mut self.cur);
        // A slide that is only a title (a closing heading) is centred too.
        let center = std::mem::take(&mut self.title_center) || pieces.is_empty();
        let mut slides = html::layout(&self.cx.locale, &name, pieces);
        if center {
            slides.iter_mut().for_each(|s| s["blocks"][0]["style"]["textAlign"] = "center".into());
        }
        self.slides.extend(slides);
    }

    fn text(&mut self, html: &str) -> bool {
        let (mut pieces, too_long) = html::fragment(self.cx, self.from, html);
        if too_long {
            // shortcut: a text too long for one block is rebuilt from its plain text (links and inline formatting are lost); its pictures stay.
            let parts = paragraphs(&plain(html));
            self.note_split(parts.len());
            pieces.retain(|p| !matches!(p, Piece::Text { .. }));
            pieces.extend(parts.iter().flat_map(|p| html::fragment(self.cx, self.from, p).0));
        }
        let got = !pieces.is_empty();
        self.cur.extend(pieces);
        got
    }

    fn note_split(&mut self, parts: usize) {
        let (lesson, no, loc) = (model::clip(&self.title, 60), self.block_no, self.cx.locale.clone());
        let n = count(&loc, parts, TEXT_BLOCKS.0, TEXT_BLOCKS.1);
        self.cx.notes.push(say(
            &loc,
            format!("Lezione Rise \"{lesson}\", blocco {no}: un testo lungo è stato diviso in {n}."),
            format!("Rise lesson \"{lesson}\", block {no}: a long text was split into {n}."),
        ));
    }

    /// Keep a file of the lesson's `assets/` folder, of the `want` kind; its placeholder.
    fn asset(&mut self, key: &str, what: &str, want: Kind) -> Option<String> {
        if key.trim().is_empty() {
            return None;
        }
        let dir = self.from.rsplit_once('/').map_or(String::new(), |(d, _)| format!("{d}/"));
        let found = Package::resolve_ref(self.from, &format!("assets/{key}"))
            .filter(|p| p.starts_with(&format!("{dir}assets/")) && build::classify_path(p) == want)
            .and_then(|p| self.cx.assets.intern(self.cx.pkg, &p));
        if found.is_none() {
            let (key, loc) = (model::clip(key, 80), self.cx.locale.clone());
            let noun = match what {
                "Cover image" => "immagine di copertina",
                "Image" => "immagine",
                "Media file" => "file multimediale",
                "Attachment" => "allegato",
                other => other,
            };
            self.cx.notes.push(say(&loc, format!("Manca nel pacchetto ed è escluso: {noun} \"{key}\"."), format!("{what} \"{key}\" is not in the package and was left out.")));
        }
        found
    }

    /// An item's picture, video or audio.
    fn media(&mut self, media: &Value) -> bool {
        let mut got = false;
        if let Some(img) = media.get("image") {
            let key = image_key(img);
            // Rise's stock picture (sourcedFrom DEFAULT) is a placeholder: nothing to carry over, no note.
            let src = (!key.is_empty() && s(img, "sourcedFrom") != "DEFAULT").then(|| self.asset(key, "Image", Kind::Image)).flatten();
            if let Some(src) = src {
                self.cur.push(Piece::Image { src, alt: String::new() });
                got = true;
            }
        }
        if let Some(a) = media.get("attachment") {
            got |= self.attachment(a);
        }
        for (field, kind, want) in [("video", MediaKind::Video, Kind::Video), ("audio", MediaKind::Audio, Kind::Audio)] {
            let Some(m) = media.get(field) else { continue };
            if let Some(src) = self.asset(s(m, "key"), "Media file", want) {
                self.cur.push(Piece::Media { kind, src });
                got = true;
            }
        }
        got
    }

    /// A file attached to the lesson (a PDF...): kept as a course file with a "Download" button.
    /// Only the kinds the asset store takes (PDF, pictures, video, audio) are kept; any other is named in the notes.
    fn attachment(&mut self, a: &Value) -> bool {
        let key = s(a, "key");
        let name = [s(a, "originalUrl"), key].into_iter().map(|n| n.rsplit('/').next().unwrap_or("")).find(|n| !n.is_empty()).unwrap_or("file").to_owned();
        let mime = crate::assets::mime_for(key);
        let (loc, lesson) = (self.cx.locale.clone(), model::clip(&self.title, 60));
        let shown = model::clip(&name, 80);
        if mime != "application/pdf" && !["image/", "video/", "audio/"].iter().any(|p| mime.starts_with(p)) {
            self.cx.notes.push(say(&loc, format!("Allegato \"{shown}\" in \"{lesson}\" non importato: aggiungilo di nuovo come file."), format!("Attachment \"{shown}\" in \"{lesson}\" was not imported: add it again as a file.")));
            return false;
        }
        let Some(src) = self.asset(key, "Attachment", build::classify_path(key)) else { return false };
        self.cur.push(Piece::Download { name, src });
        self.cx.notes.push(say(&loc, format!("Allegato \"{shown}\" in \"{lesson}\": importato come file del corso, con il pulsante \"Scarica\"."), format!("Attachment \"{shown}\" in \"{lesson}\" was imported as a course file with a \"Download\" button.")));
        true
    }

    /// One entry of a block. `promote`: its heading may become the slide's title.
    fn item(&mut self, it: &Value, promote: bool) -> bool {
        // Interactive items (accordion, tabs...) read title, text, then picture.
        let media_last = !promote && it["description"].is_string();
        let mut got = false;
        if let Some(h) = ["heading", "title"].iter().map(|k| (*k, s(it, k))).find(|(_, h)| !plain(h).is_empty()) {
            let text = plain(h.1);
            if promote && text.chars().count() <= MAX_TITLE_CHARS && (self.cur_title.is_none() || !self.cur.is_empty()) {
                // A new title closes the slide before it, so it does not end up in that slide's body.
                self.flush();
                self.cur_title = Some(text);
                self.title_center = html::centered(h.1);
                got = true;
            } else if h.0 == "title" {
                got |= self.text(&format!("<p><strong>{}</strong></p>", model::escape(&text)));
            } else {
                got |= self.text(h.1);
            }
        }
        if it["media"].is_object() && !media_last {
            got |= self.media(&it["media"]);
        }
        for key in ["paragraph", "quote", "description", "caption", "author"] {
            got |= self.text(s(it, key));
        }
        // Whatever else the item shows (labels, flashcard sides, table rows, button links, steps) is kept as text.
        let mut extra = String::new();
        let keys: Vec<&str> = TEXT_KEYS.into_iter().filter(|k| !ITEM_KEYS.contains(k)).collect();
        gather(it, &keys, 0, &mut extra);
        if !extra.is_empty() && self.text(&extra) {
            self.extra = true;
            got = true;
        }
        if it["media"].is_object() && media_last {
            got |= self.media(&it["media"]);
        }
        got
    }

    fn block(&mut self, b: &Value) {
        let (ty, variant) = (s(b, "type"), s(b, "variant"));
        let items = arr(b, "items");
        self.extra = false;
        match (ty, variant) {
            ("divider", "continue") => return self.flush(),
            ("divider", _) => return,
            ("knowledgeCheck", _) => return items.iter().for_each(|it| self.knowledge(it)),
            _ => {}
        }
        let got = if ty == "list" {
            let tag = if variant.contains("number") { "ol" } else { "ul" };
            // Each group holds as many lines as one text block fits.
            let mut groups: Vec<(String, usize)> = Vec::new();
            let mut cut = false;
            for (li, lines) in items.iter().flat_map(|it| self.list_item(s(it, "paragraph"), &mut cut)) {
                match groups.last_mut() {
                    Some((g, l)) if *l + lines <= html::MAX_TEXT_LINES => {
                        g.push_str(&li);
                        *l += lines;
                    }
                    _ => groups.push((li, lines)),
                }
            }
            if cut {
                let (lesson, no, loc) = (model::clip(&self.title, 60), self.block_no, self.cx.locale.clone());
                self.cx.notes.push(say(
                    &loc,
                    format!("Lezione Rise \"{lesson}\", blocco {no}: una voce di elenco molto lunga è stata divisa in più voci (la formattazione di quella voce è semplificata)."),
                    format!("Rise lesson \"{lesson}\", block {no}: a very long list item was split into several items (its formatting is simplified)."),
                ));
            }
            if groups.len() > 1 {
                self.note_split(groups.len());
            }
            groups.iter().fold(false, |got, (g, _)| self.text(&format!("<{tag}>{g}</{tag}>")) | got)
        } else if self.labeled(b) || self.tabs(b) {
            return;
        } else {
            let promote = ty == "text" && matches!(variant, "heading" | "subheading" | "heading paragraph");
            items.iter().enumerate().fold(false, |got, (i, it)| self.item(it, promote && i == 0) | got)
        };
        if !got || self.extra || !matches!(ty, "text" | "multimedia" | "list" | "quote" | "image") {
            let e = self.unmapped.entry(format!("{ty}/{variant}")).or_default();
            e.0 += 1;
            e.1 |= got;
        }
    }

    /// One entry of a list, as `<li>` HTML with its lines: formatting and links stay, unless the
    /// entry is too long for one block; then its text alone is cut at sentences into several entries.
    fn list_item(&mut self, html: &str, cut: &mut bool) -> Vec<(String, usize)> {
        let text = plain(html);
        if text.is_empty() {
            return Vec::new();
        }
        let lines = |t: &str| t.chars().count().div_ceil(html::CHARS_PER_LINE);
        let (pieces, too_long) = html::fragment(self.cx, self.from, html);
        let inner: String = pieces.iter().filter_map(|p| if let Piece::Text { html, .. } = p { Some(html.as_str()) } else { None }).collect::<Vec<_>>().join("<br>");
        let inner = inner.replace("</p><p>", "<br>").replace("<p>", "").replace("</p>", "");
        if !too_long && !inner.is_empty() && text.chars().count() <= MAX_PARA_CHARS && inner.len() <= 3000 {
            return vec![(format!("<li>{inner}</li>"), lines(&text))];
        }
        *cut = true;
        paragraphs(&text).iter().map(|p| p.trim_start_matches("<p>").trim_end_matches("</p>")).map(|p| (format!("<li>{p}</li>"), lines(p))).collect()
    }

    /// A card as a tab entry: the front's text is the button's label (and the layer's heading),
    /// the back's text and picture are the layer's content; a card whose front is only a picture
    /// is "Card N", its picture shown in the layer when the back has none.
    fn card(&self, it: &Value, n: usize) -> (String, Value) {
        let side = |v: &Value| if v.is_string() { json!({ "description": v }) } else { v.clone() };
        let (front, back) = (side(&it["front"]), side(&it["back"]));
        let text = |v: &Value| ["title", "heading", "description", "paragraph"].iter().map(|k| plain(s(v, k))).find(|t| !t.is_empty() && !is_card_placeholder(t)).unwrap_or_default();
        let has_media = |v: &Value| v["media"].as_object().is_some_and(|m| m.contains_key("video") || m.contains_key("audio") || m.get("image").is_some_and(|i| s(i, "sourcedFrom") != "DEFAULT"));
        let media = if has_media(&back) { &back["media"] } else { &front["media"] };
        let label = text(&front);
        let body = if s(&back, "description").is_empty() { format!("<p>{}</p>", model::escape(&text(&back))) } else { s(&back, "description").to_owned() };
        let shown = if label.is_empty() { format!("{} {n}", model::tr(&self.cx.locale, "Carta", "Card")) } else { label.clone() };
        (shown, json!({ "title": label, "description": body, "media": media }))
    }

    /// An accordion, tabs or flashcards block of 2 to 8 items becomes one slide: a button per item
    /// and a layer per item that its button shows. `false` (nothing changed) when it does not fit
    /// that shape; the caller then keeps the items as titled text.
    fn tabs(&mut self, b: &Value) -> bool {
        let (ty, variant) = (s(b, "type"), s(b, "variant"));
        let items: Vec<&Value> = arr(b, "items").iter().filter(|it| it["isHidden"].as_bool() != Some(true)).collect();
        let cards = !items.is_empty() && items.iter().all(|it| it.get("front").is_some() && it.get("back").is_some());
        let (process, gallery) = (variant == "process", ty == "gallery" && variant == "carousel");
        let known = ty == "interactive" && (cards || matches!(variant, "accordion" | "tabs" | "labeledgraphic" | "timeline" | "process"));
        if !(known || gallery) || !(2..=8).contains(&items.len()) {
            return false;
        }
        let (loc, mut step) = (self.cx.locale.clone(), 0);
        let mut entries: Vec<(String, Value)> = Vec::new();
        for (i, it) in items.iter().enumerate() {
            entries.push(if cards {
                self.card(it, i + 1)
            } else if gallery {
                (format!("{} {}", model::tr(&loc, "Immagine", "Image"), i + 1), (*it).clone())
            } else if process && s(it, "type") == "step" {
                step += 1;
                (format!("{} {step}", model::tr(&loc, "Passo", "Step")), (*it).clone())
            } else if process {
                // A process opens with an introduction and may close with a summary.
                let title = plain(s(it, "title")).trim_end_matches(':').trim().to_owned();
                let fallback = if s(it, "type") == "summary" { model::tr(&loc, "Conclusioni", "Summary") } else { model::tr(&loc, "Introduzione", "Introduction") };
                (if title.is_empty() { fallback.to_owned() } else { title }, (*it).clone())
            } else {
                (plain(s(it, "title")), (*it).clone())
            });
        }
        let labels: Vec<String> = entries.iter().map(|(l, _)| l.clone()).collect();
        let content_y = model::tab_content_y(&labels);
        let (prior, notes) = (std::mem::take(&mut self.cur), self.cx.notes.len());
        let mut tabs = Vec::new();
        for (label, it) in entries {
            self.item(&it, false);
            let pieces = std::mem::take(&mut self.cur);
            // Text past the room scrolls inside its layer; only a huge one is given up.
            let blocks = (!label.is_empty()).then(|| html::place_or_scroll(&self.cx.locale, pieces, content_y, model::BODY_END)).flatten();
            match blocks {
                Some(blocks) => tabs.push(model::Tab { label, blocks }),
                None => break,
            }
        }
        // The slide's title: the heading just before the block, when nothing else is waiting.
        let name = if prior.is_empty() { self.cur_title.clone() } else { None };
        let title = name.clone().unwrap_or_else(|| self.title.clone());
        let built = (tabs.len() == items.len()).then(|| model::tabs_slide(&self.cx.locale, &title, &title, tabs));
        self.cur = prior;
        let lesson = model::clip(&self.title, 60);
        let variant = format!("{ty}/{variant}");
        let Some(slide) = built else {
            self.cx.notes.truncate(notes);
            self.cx.notes.push(say(
                &loc,
                format!("Il blocco Rise \"{variant}\" in \"{lesson}\" ha troppo testo o voci senza etichetta per pulsanti e livelli: è stato mantenuto come sezioni con titolo."),
                format!("Rise block \"{variant}\" in \"{lesson}\" has too much text or items without a label for buttons and layers; it was kept as titled sections."),
            ));
            return false;
        };
        self.push_interactive(slide, name.is_some());
        let (it, en) = if cards {
            ("una scheda per carta: il fronte è sul pulsante, il retro nel livello", "a tab per card: the front is on the button, the back in the layer")
        } else if process {
            ("un pulsante per passo (\"Passo N\", più introduzione e conclusioni) e un livello con il contenuto del passo", "a button per step (\"Step N\", plus the introduction and summary) and a layer with the step's content")
        } else {
            ("un pulsante e un livello per voce", "a button and a layer per item")
        };
        self.cx.notes.push(say(
            &loc,
            format!("Il blocco Rise \"{variant}\" in \"{lesson}\" è diventato una slide con {it}."),
            format!("Rise block \"{variant}\" in \"{lesson}\" became a slide with {en}."),
        ));
        true
    }

    /// Close the slide being gathered and add the slide of an interactive block after it.
    fn push_interactive(&mut self, slide: Value, title_used: bool) {
        if title_used {
            self.cur_title = None;
        }
        self.flush();
        self.slides.push(slide);
    }

    /// A picture with labelled points becomes one slide: the picture, a round numbered marker on
    /// each point, and a layer per point with its text and a Close button. `false` (nothing changed)
    /// when a point has no position or its text does not fit; `tabs` then takes the block.
    fn labeled(&mut self, b: &Value) -> bool {
        let (items, image) = (arr(b, "items"), &b["media"]["image"]);
        let percent = |v: &Value| v.as_f64().or_else(|| v.as_str().and_then(|t| t.trim().parse().ok())).filter(|p| (0.0..=100.0).contains(p));
        let spots: Vec<_> = items.iter().filter_map(|it| Some((percent(&it["x"])?, percent(&it["y"])?))).collect();
        if s(b, "type") != "interactive" || s(b, "variant") != "labeledgraphic" || !(1..=16).contains(&items.len()) || spots.len() != items.len() || !image.is_object() {
            return false;
        }
        let (prior, notes) = (std::mem::take(&mut self.cur), self.cx.notes.len());
        let (loc, lesson) = (self.cx.locale.clone(), model::clip(&self.title, 60));
        let mut points = Vec::new();
        for (it, (x, y)) in items.iter().zip(spots) {
            let mut item = it.clone();
            item["media"] = Value::Null;
            self.item(&item, false);
            let pieces = std::mem::take(&mut self.cur);
            let Some(blocks) = html::place_or_scroll(&loc, pieces, model::BODY_Y, model::POINT_CONTENT_END) else { break };
            points.push(model::Point { x, y, label: plain(s(it, "title")), blocks });
        }
        let name = if prior.is_empty() { self.cur_title.clone() } else { None };
        let title = name.clone().unwrap_or_else(|| self.title.clone());
        let dims = &image["dimensions"];
        let aspect = dims["originalWidth"].as_f64().zip(dims["originalHeight"].as_f64()).filter(|(w, h)| *w > 0.0 && *h > 0.0).map_or(16.0 / 9.0, |(w, h)| w / h);
        let src = (points.len() == items.len() && s(image, "sourcedFrom") != "DEFAULT").then(|| self.asset(image_key(image), "Image", Kind::Image)).flatten();
        let built = src.and_then(|src| model::labeled_graphic_slide(&loc, &title, &title, (&src, aspect), points));
        self.cur = prior;
        let Some(slide) = built else {
            self.cx.notes.truncate(notes);
            return false;
        };
        self.push_interactive(slide, name.is_some());
        self.cx.notes.push(say(
            &loc,
            format!("Il blocco Rise \"interactive/labeledgraphic\" in \"{lesson}\" è diventato una slide con l'immagine e un pulsante numerato per punto, che apre un livello con il testo e il pulsante Chiudi."),
            format!("Rise block \"interactive/labeledgraphic\" in \"{lesson}\" became a slide with the picture and a numbered button per point, which opens a layer with the text and a Close button."),
        ));
        true
    }

    /// A multiple-choice or multiple-response question becomes a quiz slide;
    /// any other kind keeps its prompt and answers as text.
    fn knowledge(&mut self, it: &Value) {
        let prompt = plain(s(it, "title"));
        let answers = arr(it, "answers");
        let choices: Vec<Choice> = answers
            .iter()
            .map(|a| Choice { text: plain(s(a, "title")), correct: a["correct"].as_bool().unwrap_or(false), feedback: Some(plain(s(a, "feedback"))).filter(|f| !f.is_empty()) })
            .collect();
        let correct = choices.iter().filter(|c| c.correct).count();
        if matches!(s(it, "type"), "MULTIPLE_CHOICE" | "MULTIPLE_RESPONSE") && (2..=50).contains(&choices.len()) && choices.iter().all(|c| !c.text.is_empty()) && correct >= 1 && !prompt.is_empty() {
            let locale = self.cx.locale.clone();
            let texts: Vec<String> = choices.iter().map(|c| c.text.clone()).collect();
            let q = model::multiple_choice(&Stem { locale: &locale, prompt: &prompt, correct_feedback: None, incorrect_feedback: None }, choices, correct > 1 || s(it, "type") == "MULTIPLE_RESPONSE");
            let name = if self.cur.is_empty() { self.cur_title.take() } else { None };
            self.flush();
            let slide_name = name.clone().unwrap_or_else(|| model::clip(&prompt, 80));
            let slide = model::placed_quiz_slide(&locale, &slide_name, name.as_deref(), &prompt, &texts, &q).unwrap_or_else(|| {
                let (lesson, ask) = (model::clip(&self.title, 60), model::clip(&prompt, 60));
                self.cx.notes.push(say(
                    &locale,
                    format!("Lezione Rise \"{lesson}\": la domanda \"{ask}\" è troppo lunga per essere posta sulla slide; è nel pannello della domanda."),
                    format!("Rise lesson \"{lesson}\": the question \"{ask}\" is too long to be asked on the slide; it is in the question panel."),
                ));
                model::quiz_slide(&slide_name, &q)
            });
            self.slides.push(slide);
            self.cx.has_quiz = true;
            return;
        }
        let list: String = choices.iter().map(|c| format!("<li>{}</li>", model::escape(&c.text))).collect();
        let kept = self.text(&format!("<p>{}</p><ul>{list}</ul>", model::escape(&prompt)));
        let e = self.unmapped.entry(format!("knowledgeCheck/{}", s(it, "type"))).or_default();
        e.0 += 1;
        e.1 |= kept;
    }
}

/// Rise's untouched default texts ("Front of card 2", "Back of card"): not worth showing to learners.
fn is_card_placeholder(t: &str) -> bool {
    let t = t.trim().to_lowercase();
    let rest = t.strip_prefix("front of card").or_else(|| t.strip_prefix("back of card"));
    rest.is_some_and(|r| r.trim().chars().all(|c| c.is_ascii_digit()))
}

#[cfg(test)]
mod tests {
    use scormcraft_core::schema::{BlockKind, SlideKind, TriggerAction, TriggerEvent};
    use super::*;
    use crate::archive::testing::zip_of;

    fn runtime(data: &Value) -> Vec<u8> {
        format!("__jsonp(\"runtime-data.js\",\"{}\")", STANDARD.encode(serde_json::to_vec(data).unwrap())).into_bytes()
    }

    fn block(ty: &str, variant: &str, items: Value) -> Value {
        json!({ "id": "b", "type": ty, "family": ty, "variant": variant, "items": items })
    }

    #[test]
    fn a_rise_package_becomes_slides_a_quiz_and_media() {
        let blocks = vec![
            block(
                "text",
                "heading paragraph",
                json!([{ "heading": "<div><p><strong>Intro</strong></p></div>", "paragraph": "<div><p style=\"color:red\">Hello <em>there</em></p><script>x()</script></div>" }]),
            ),
            block("multimedia", "video", json!([{ "media": { "video": { "key": "my%20clip.mp4" } }, "caption": "<p>Watch</p>" }])),
            block("list", "numbered", json!([{ "paragraph": "<p>one</p>" }, { "paragraph": "<p>two</p>" }])),
            block("divider", "continue", json!([{ "type": "completeBlock" }])),
            block("interactive", "accordion", json!([{ "title": "Open", "description": "<p>Inside</p>" }])),
            block(
                "knowledgeCheck",
                "multiple choice",
                json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which?</p>", "answers": [
                { "title": "A", "correct": false, "feedback": "no" }, { "title": "B", "correct": true, "feedback": "" }] }]),
            ),
            block("gallery", "carousel", json!([{ "nothing": 1 }])),
        ];
        let data = json!({ "labelSet": { "iso639Code": "it" }, "course": { "title": "Corso", "description": "<p>Desc</p>",
            "lessons": [{ "type": "blocks", "title": "Lezione", "items": blocks }, { "type": "section", "title": "Sec", "items": [] }] } });
        let z = zip_of(&[
            ("scormcontent/runtime-data.js", &runtime(&data)),
            ("scormcontent/assets/my clip.mp4", b"video"),
            ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>"),
        ]);
        let got = crate::import(&z).unwrap();
        assert_eq!(got.course.metadata.language.as_str(), "en");
        assert!(got.notes.iter().any(|n| n.contains("Language not detected")));
        assert_eq!(got.assets.len(), 1);
        assert_eq!(got.assets[0].mime_type, "video/mp4");
        let slides: Vec<_> = got.course.slides().collect();
        assert_eq!(slides.iter().filter(|s| s.kind != SlideKind::Content).count(), 1, "one quiz slide");
        assert_eq!(slides[1].base.name, "Intro");
        assert!(slides[1].base.blocks.iter().any(|b| matches!(b.kind, BlockKind::Video { .. })));
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("<li>two</li>") && json.contains("Inside") && !json.contains("<script") && !json.contains("color:red"), "{json}");
        let notes = got.notes.join("\n");
        assert!(notes.contains("interactive/accordion") && notes.contains("gallery/carousel") && notes.contains("it was left out"), "{notes}");
    }

    #[test]
    fn the_rise_look_becomes_theme_fonts_and_a_cover() {
        let data = json!({ "fonts": [{ "name": "Oswald", "key": "Oswald-Bold.woff", "style": "normal", "weight": "700" }], "course": { "title": "Corso", "color": "#285f9f", "headingTypeface": "Oswald", "bodyTypeface": "Comic",
            "theme": { "colorAccent": "#285f9f", "blockCorners": "ROUNDED", "coverImageAlpha": 50 },
            "media": { "image": { "key": "rise/x/l.png", "crushedKey": "logo%201.png", "width": 93, "height": 70 } },
            "coverImage": { "media": { "image": { "key": "rise/x/c.jpg", "crushedKey": "cover.jpg" } } },
            "lessons": [{ "type": "blocks", "title": "L", "items": [block("text", "heading paragraph", json!([{ "heading": "<p>Hi</p>", "paragraph": "<p>x</p>" }]))] }] } });
        let got = import_of(&data, &[("scormcontent/lib/fonts/Oswald-Bold.woff", b"f"), ("scormcontent/assets/logo 1.png", b"l"), ("scormcontent/assets/cover.jpg", b"c")]);
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("#285f9f") && json.contains("\"heading\":\"Oswald\"") && json.contains("\"body\":\"Inter\""), "{json}");
        let notes = got.notes.join("\n");
        assert!(notes.contains("Comic not available") && notes.contains("vertically"), "{notes}");
        let slides: Vec<_> = got.course.slides().collect();
        assert_eq!(slides[0].base.name, "Corso", "cover first");
        assert!(slides[0].base.background_stack.is_some() && slides[1].base.name == "Hi");
        assert_eq!(got.assets.len(), 3, "font, logo, cover: nothing pending");
        assert!(got.assets.iter().all(|a| json.contains(&a.placeholder)));
    }

    fn one_lesson(blocks: Vec<Value>) -> Value {
        json!({ "course": { "title": "C", "lessons": [{ "type": "blocks", "title": "L", "items": blocks }] } })
    }

    fn import_of(data: &Value, extra: &[(&str, &[u8])]) -> crate::Imported {
        let rt = runtime(data);
        let mut files: Vec<(&str, &[u8])> =
            vec![("scormcontent/runtime-data.js", &rt), ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")];
        files.extend_from_slice(extra);
        crate::import(&zip_of(&files)).unwrap()
    }

    #[test]
    fn chosen_language_labels_the_submit_button() {
        let q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which?</p>", "answers": [{ "title": "A", "correct": false }, { "title": "B", "correct": true }] }]));
        let rt = runtime(&one_lesson(vec![q]));
        let z = zip_of(&[("scormcontent/runtime-data.js", &rt), ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")]);
        let label = |lang: Option<&str>, def: Option<&str>| {
            let c = crate::import_with_language(&z, u64::MAX, lang, def).unwrap().course;
            serde_json::to_string(&c).unwrap()
        };
        assert!(label(Some("it"), None).contains("\"Invia\""));
        assert!(label(None, Some("it")).contains("\"Invia\""));
        assert!(label(Some("pt-BR"), None).contains("\"Enviar\""));
        let plain = label(None, None);
        assert!(plain.contains("\"Submit\"") && !plain.contains("Invia"));
    }

    fn restricted(mode: Value) -> crate::Imported {
        let q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which?</p>", "answers": [{ "title": "A", "correct": false }, { "title": "B", "correct": true }] }]));
        let video = block("multimedia", "video", json!([{ "media": { "video": { "key": "v.mp4" } } }]));
        let text = block("text", "paragraph", json!([{ "paragraph": "<p>Plain</p>" }]));
        let mut data = one_lesson(vec![video, block("divider", "continue", json!([])), text, block("divider", "continue", json!([])), q]);
        data["course"].as_object_mut().unwrap().extend(mode.as_object().unwrap().clone());
        import_of(&data, &[("scormcontent/assets/v.mp4", b"video")])
    }

    #[test]
    fn restricted_navigation_locks_next_on_video_and_quiz_slides() {
        use scormcraft_core::schema::{CourseCompletionRule, NavDirection, NavigationMode};
        let got = restricted(json!({ "navigationMode": "restricted", "exportSettings": { "completionPercentage": 100 } }));
        let c = &got.course;
        assert_eq!((c.navigation.mode, c.navigation.allow_skip), (NavigationMode::Linear, false));
        assert_eq!(c.completion.as_ref().unwrap().course_rules, [CourseCompletionRule::AllSlides]);
        let slides: Vec<_> = c.slides().collect();
        let video = slides.iter().find(|s| s.base.blocks.iter().any(|b| matches!(b.kind, BlockKind::Video { .. }))).unwrap();
        let media_id = video.base.blocks.iter().find(|b| matches!(b.kind, BlockKind::Video { .. })).unwrap().id().clone();
        let acts = |s: &scormcraft_core::schema::Slide, ev: fn(&TriggerEvent) -> bool| s.base.triggers.iter().filter(|t| ev(&t.event)).flat_map(|t| t.actions.clone()).collect::<Vec<_>>();
        assert!(matches!(&acts(video, |e| matches!(e, TriggerEvent::SlideStart))[..], [TriggerAction::LockNavigation { direction: NavDirection::Next }]));
        let t = video.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::MediaComplete { object_id } if object_id == &media_id)).expect("mediaComplete on the video");
        assert!(matches!(&t.actions[..], [TriggerAction::UnlockNavigation { direction: NavDirection::Next }, TriggerAction::SetVariable { .. }]));
        let quiz = slides.iter().find(|s| matches!(s.kind, SlideKind::Quiz { .. })).unwrap();
        assert!(matches!(&acts(quiz, |e| matches!(e, TriggerEvent::SlideStart))[..], [TriggerAction::LockNavigation { .. }]));
        assert!(matches!(&acts(quiz, |e| matches!(e, TriggerEvent::QuizPass { .. }))[..], [TriggerAction::UnlockNavigation { .. }, _]));
        assert!(matches!(&quiz.kind, SlideKind::Quiz { question } if question.base.max_attempts == Some(0)));
        let plain = slides.iter().find(|s| s.base.name.contains("Plain") || s.base.blocks.iter().any(|b| serde_json::to_string(b).unwrap().contains("Plain"))).unwrap();
        assert!(plain.base.triggers.is_empty());
        assert!(got.notes.iter().any(|n| n.contains("restricted") && n.contains("Next is locked on 2 slides")), "{:?}", got.notes);
        assert_eq!(c.navigation.video_guard, scormcraft_core::schema::VideoGuard::Always);
        assert!(got.notes.iter().any(|n| n.contains("Video guard")), "{:?}", got.notes);
    }

    #[test]
    fn generated_names_are_human() {
        let mut data = one_lesson(vec![tabs_block("tabs", 2)]);
        data["course"]["navigationMode"] = json!("restricted");
        for got in [restricted(json!({ "navigationMode": "restricted" })), import_of(&data, &[])] {
            assert!(!serde_json::to_string(&got.course).unwrap().contains("done-"));
            assert!(got.course.variables.iter().all(|v| v.name.starts_with("Slide ")), "{:?}", got.course.variables);
            let triggers: Vec<_> = got.course.slides().flat_map(|s| s.base.triggers.iter()).collect();
            assert!(!triggers.is_empty() && triggers.iter().all(|t| t.name.as_deref().is_some_and(|n| !n.is_empty())));
        }
    }

    #[test]
    fn twin_slide_names_get_a_number_and_what_tells_them_apart() {
        let video = |n: u32| {
            vec![
                block("text", "heading", json!([{ "heading": "<h2>Watch the next video</h2>" }])),
                block("multimedia", "video", json!([{ "media": { "video": { "key": "v.mp4" } }, "caption": format!("<p>Caption {n}</p>") }])),
                block("divider", "continue", json!([{}])),
            ]
        };
        let ask = |q: &str| {
            vec![
                block("text", "heading", json!([{ "heading": "<h2>Answer the next question</h2>" }])),
                block("knowledgeCheck", "mc", json!([{ "type": "MULTIPLE_CHOICE", "title": q, "answers": [{ "title": "A", "correct": true }, { "title": "B", "correct": false }] }])),
                block("divider", "continue", json!([{}])),
            ]
        };
        let blocks: Vec<Value> = [video(1), ask("<p>First?</p>"), video(2), ask("<p>Second?</p>")].concat();
        let rt = runtime(&one_lesson(blocks));
        let z = zip_of(&[("scormcontent/runtime-data.js", &rt), ("scormcontent/assets/v.mp4", b"v"), ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")]);
        for (lang, question) in [(None, "Question"), (Some("it"), "Domanda")] {
            let got = crate::import_with_language(&z, u64::MAX, lang, None).unwrap();
            let names: Vec<_> = got.course.slides().map(|s| s.base.name.to_string()).collect();
            let want = ["Video 1: Caption 1".to_owned(), format!("{question} 1: First?"), "Video 2: Caption 2".to_owned(), format!("{question} 2: Second?")];
            assert!(want.iter().all(|w| names.contains(w)), "{names:?}");
            assert!(!names.iter().any(|n| n.starts_with("Watch") || n.starts_with("Answer")), "{names:?}");
        }
    }

    #[test]
    fn free_or_unknown_navigation_and_partial_completion() {
        use scormcraft_core::schema::{CourseCompletionRule, NavigationMode};
        let free = restricted(json!({ "navigationMode": "free", "exportSettings": { "completionPercentage": 60 } }));
        assert_eq!(free.course.navigation.mode, NavigationMode::Free);
        assert!(free.course.slides().all(|s| s.base.triggers.is_empty()));
        assert_eq!(free.course.completion.as_ref().unwrap().course_rules, [CourseCompletionRule::PercentViewed { minimum: 60.0 }]);
        let odd = restricted(json!({ "navigationMode": "zigzag" }));
        assert_eq!(odd.course.navigation.mode, NavigationMode::Linear);
        assert!(odd.notes.iter().any(|n| n.contains("zigzag")), "{:?}", odd.notes);
    }

    #[test]
    fn every_interactive_item_keeps_its_title_text_and_order() {
        let long = |n: &str| format!("<p>{n} {}</p>", "testo ".repeat(2500)); // too much even for a scrolling layer
        let items = json!([
            { "title": "Primo", "description": long("uno"), "media": { "image": { "key": "x.jpg", "sourcedFrom": "DEFAULT" } } },
            { "title": "Secondo", "description": long("due") },
            { "title": "Terzo", "description": long("tre") }]);
        let got = import_of(&one_lesson(vec![block("interactive", "accordion", items)]), &[]);
        let names: Vec<_> = got.course.slides().map(|s| s.base.name.to_string()).collect();
        let json = serde_json::to_string(&got.course).unwrap();
        let at = |k: &str| json.find(k).unwrap_or_else(|| panic!("{k} missing: {json}"));
        let order = ["<strong>Primo</strong>", "uno testo", "<strong>Secondo</strong>", "due testo", "<strong>Terzo</strong>", "tre testo"].map(at);
        assert!(order.windows(2).all(|w| w[0] < w[1]), "{order:?}");
        assert!(!got.notes.iter().any(|n| n.contains("not in the package")), "{:?}", got.notes);
        assert!(got.notes.iter().any(|n| n.contains("titled sections")), "{:?}", got.notes);
        assert!(got.course.slides().all(|s| s.base.layers.is_empty()));
        assert_eq!(names[1], "L", "{names:?}");
    }

    /// Every block of `blocks` and of the containers in them, in order.
    fn flat(blocks: &[scormcraft_core::schema::Block]) -> Vec<&scormcraft_core::schema::Block> {
        blocks.iter().flat_map(|b| std::iter::once(b).chain(flat_children(b))).collect()
    }

    fn flat_children(b: &scormcraft_core::schema::Block) -> Vec<&scormcraft_core::schema::Block> {
        match &b.kind {
            BlockKind::Container { children, .. } => flat(children),
            _ => Vec::new(),
        }
    }

    fn tabs_block(variant: &str, n: usize) -> Value {
        let items: Vec<Value> = (1..=n).map(|i| json!({ "title": format!("Voce {i}"), "description": format!("<p>Testo {i}</p>") })).collect();
        block("interactive", variant, json!(items))
    }

    #[test]
    fn accordion_and_tabs_become_buttons_that_show_layers() {
        const { assert!(model::BODY_FONT * 360.0 / 480.0 >= 16.0, "text reads on a 360 px phone") };
        for (variant, n) in [("accordion", 3), ("tabs", 8)] {
            let blocks = vec![block("text", "heading", json!([{ "heading": "<h2>Sezione</h2>" }])), tabs_block(variant, n)];
            let got = import_of(&one_lesson(blocks), &[]);
            let slides: Vec<_> = got.course.slides().filter(|s| !s.base.layers.is_empty()).collect();
            assert_eq!(slides.len(), 1, "{variant}");
            let s = slides[0];
            assert_eq!(s.base.name, "Sezione");
            let buttons: Vec<_> = flat(&s.base.blocks).into_iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
            assert_eq!((buttons.len(), s.base.layers.len(), s.base.triggers.len()), (n, n, n + n * (n - 1)));
            assert!(s.base.layers.iter().enumerate().all(|(i, l)| l.visible == (i == 0) && l.hide_other_layers && l.hide_base_objects));
            let layer_ids: Vec<_> = s.base.layers.iter().map(|l| l.id.clone()).collect();
            // Each layer repeats the row (same size as the base buttons, own id), its own button solid.
            let mut all_ids = std::collections::HashSet::new();
            for (i, l) in s.base.layers.iter().enumerate() {
                let row: Vec<_> = flat(&l.blocks).into_iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
                assert_eq!(row.len(), n);
                for (j, b) in row.iter().enumerate() {
                    assert_eq!(b.base.size, buttons[j].base.size);
                    // A finger's size, and a tab to a screen reader.
                    assert!(b.base.size.height >= 44.0);
                    assert!(b.base.flow.as_ref().and_then(|f| f.min_height).is_some_and(|h| h >= 44.0), "phone height");
                    // A page 480 wide shown on a 360 px phone scales by 0.75: the label is still 16 px.
                    assert!(matches!(&b.kind, BlockKind::Button { style: Some(st), .. } if st.font_size * 360.0 / 480.0 >= 16.0));
                    // The look reaches buttons inside containers.
                    assert!(b.base.fill.is_some());
                    let a11y = b.base.a11y.as_ref().expect("tab role");
                    assert_eq!((a11y.role.as_deref(), a11y.selected), (Some("tab"), Some(j == i)));
                    assert!(all_ids.insert(b.id().clone()));
                    assert_eq!(b.base.name.as_deref().is_some_and(|n| n.starts_with("Active tab")), j == i);
                    if j != i {
                        let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == b.id())).expect("trigger on layer button");
                        assert!(matches!(&t.actions[..], [TriggerAction::ShowLayer { layer_id }] if layer_id == &layer_ids[j]));
                    }
                }
            }
            for (i, b) in buttons.iter().enumerate() {
                let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == b.id())).expect("trigger on base button");
                assert!(matches!(&t.actions[..], [TriggerAction::ShowLayer { layer_id }] if layer_id == &layer_ids[i]));
            }
            let json = serde_json::to_string(&s.base.layers).unwrap();
            assert!(json.contains(&format!("Testo {n}")) && json.contains("<strong>Voce 1</strong>"));
            assert!(got.notes.iter().any(|n| n.contains("a button and a layer per item")), "{:?}", got.notes);
            // The rows are tab lists, and the slide and each layer reflow on a phone (a flow root).
            assert!(flat(&s.base.layers[0].blocks).iter().any(|b| b.base.a11y.as_ref().and_then(|a| a.role.as_deref()) == Some("tablist")));
            let root = |b: &scormcraft_core::schema::Block| matches!(&b.kind, BlockKind::Container { layout, .. } if layout.is_flow()) && b.base.position.x == 0.0 && b.base.position.y == 0.0;
            assert!(s.base.blocks.iter().any(root));
            assert!(s.base.layers.iter().all(|l| l.blocks.iter().any(root)));
            // Everything stays on the stage.
            for b in s.base.blocks.iter().chain(s.base.layers.iter().flat_map(|l| &l.blocks)) {
                let (p, z) = (b.base.position, b.base.size);
                assert!(p.x >= 0.0 && p.y >= 0.0 && p.x + z.width <= model::STAGE_W && p.y + z.height <= model::BODY_END + 40.0, "{p:?} {z:?}");
            }
        }
    }

    #[test]
    fn too_many_or_too_long_items_stay_titled_text() {
        let nine = import_of(&one_lesson(vec![tabs_block("accordion", 9)]), &[]);
        assert!(nine.course.slides().all(|s| s.base.layers.is_empty()));
        assert!(nine.notes.iter().any(|n| n.contains("titled sections")), "{:?}", nine.notes);
        let empty = Value::Array(vec![json!({ "title": "", "description": "<p>x</p>" }); 3]);
        let got = import_of(&one_lesson(vec![block("interactive", "tabs", empty)]), &[]);
        assert!(got.course.slides().all(|s| s.base.layers.is_empty()));
        assert!(got.notes.iter().any(|n| n.contains("without a label")), "{:?}", got.notes);
    }

    #[test]
    fn long_labels_are_cut_on_the_button_and_long_text_scrolls_in_its_layer() {
        let title = "Un titolo molto molto lungo che non entra in un pulsante di otto";
        let long = format!("<p>{}</p>", "Una frase di testo abbastanza lunga. ".repeat(80)); // ~2900 characters: more than the room
        let items = Value::Array((0..8).map(|i| json!({ "title": format!("{title} {i}"), "description": if i == 0 { long.clone() } else { "<p>x</p>".into() } })).collect());
        let got = import_of(&one_lesson(vec![block("interactive", "tabs", items)]), &[]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).expect("tabs slide");
        assert_eq!(s.base.layers.len(), 8);
        let buttons: Vec<_> = flat(&s.base.blocks).into_iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
        assert_eq!(buttons.len(), 8);
        for b in &buttons {
            let BlockKind::Button { label, .. } = &b.kind else { unreachable!() };
            let shown = label.0.values().next().unwrap();
            assert!(shown.chars().count() <= 2 + 28 && shown.ends_with('\u{2026}'), "{shown}");
            let full = b.base.a11y.as_ref().and_then(|a| a.aria_label.as_deref()).unwrap();
            assert!(full.starts_with("Un titolo molto molto lungo che non entra"), "{full}");
            // Cut labels wrap onto a second row rather than squeeze: a button keeps room for two lines.
            assert!(b.base.size.width >= 184.0, "{:?}", b.base.size);
        }
        let panel = flat(&s.base.layers[0].blocks).into_iter().find(|b| matches!(b.kind, BlockKind::ScrollPanel { .. })).expect("the long text scrolls");
        assert!(panel.base.position.y + panel.base.size.height <= model::BODY_END);
        let BlockKind::ScrollPanel { inner_blocks, .. } = &panel.kind else { unreachable!() };
        assert!(inner_blocks.iter().any(|b| b.base.position.y + b.base.size.height > panel.base.size.height) && inner_blocks.iter().all(|b| b.base.position.x >= 0.0));
        assert!(s.base.layers[1..].iter().all(|l| !flat(&l.blocks).iter().any(|b| matches!(b.kind, BlockKind::ScrollPanel { .. }))));
        assert!(got.notes.iter().any(|n| n.contains("a button and a layer per item")), "{:?}", got.notes);
    }

    #[test]
    fn tabs_are_boxes_with_a_mark_a_border_and_a_shadow() {
        let got = import_of(&one_lesson(vec![tabs_block("tabs", 3)]), &[]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        let layer = flat(&s.base.layers[1].blocks);
        let buttons: Vec<_> = layer.into_iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
        for (j, b) in buttons.iter().enumerate() {
            let BlockKind::Button { style: Some(st), icon, .. } = &b.kind else { panic!() };
            assert_eq!(icon.as_deref(), Some(if j == 1 { "check" } else { "chevron-right" }));
            let border = b.base.border.as_ref().expect("border");
            assert_eq!((border.width, border.radius), (2.0, 12.0));
            assert!(b.base.shadow.is_some() && st.font_size >= 20.0);
        }
        // The whole page is on the stage's flow: nothing but the shown tab is solid.
        let fills: Vec<_> = buttons.iter().map(|b| b.base.fill.clone().unwrap().to_string()).collect();
        assert!(fills[0] == fills[2] && fills[0] != fills[1], "{fills:?}");
    }

    #[test]
    fn untouched_rise_card_texts_are_not_shown() {
        assert!(is_card_placeholder("Front of card 2") && is_card_placeholder(" Back of card ") && !is_card_placeholder("Front of card design"));
    }

    #[test]
    fn flashcards_become_tabs_with_the_front_on_the_button_and_the_back_in_the_layer() {
        let placeholder = json!({ "media": { "image": { "key": "mountains.jpg", "sourcedFrom": "DEFAULT" } }, "description": "<p>RETRO uno</p>" });
        let items = json!([
            { "front": { "type": "fullimage", "media": { "image": { "key": "f.jpg" } }, "description": "<div></div>" }, "back": placeholder },
            { "front": { "title": "F2" }, "back": "R2" },
            { "front": { "description": "<p>FRONTE tre</p>" }, "back": { "description": "<p>RETRO tre</p>" } }]);
        for variant in ["flashcards", "stack"] {
            let got = import_of(&one_lesson(vec![block("interactive", variant, items.clone())]), &[("scormcontent/assets/f.jpg", b"img")]);
            let s = got.course.slides().find(|s| !s.base.layers.is_empty()).expect("tabs slide");
            let json = serde_json::to_string(&s.base).unwrap();
            for k in ["Card 1", "F2", "FRONTE tre"] {
                assert!(json.contains(k), "{k} missing");
            }
            let layers: Vec<String> = s.base.layers.iter().map(|l| serde_json::to_string(&l.blocks).unwrap()).collect();
            assert!(layers[0].contains("RETRO uno") && layers[0].contains("\"type\":\"image\""), "{}", layers[0]);
            assert!(layers[1].contains("R2") && layers[1].contains("<strong>F2</strong>"), "{}", layers[1]);
            assert!(layers[2].contains("RETRO tre"));
            assert!(got.notes.iter().any(|n| n.contains("the front is on the button")), "{:?}", got.notes);
        }
    }

    fn graphic(items: Value) -> Value {
        let image = json!({ "key": "pic.jpg", "dimensions": { "originalWidth": 1280, "originalHeight": 720 } });
        let mut b = block("interactive", "labeledgraphic", items);
        b["media"] = json!({ "image": image });
        b
    }

    #[test]
    fn labeled_graphic_becomes_a_picture_with_numbered_markers_that_open_layers() {
        let items = json!([
            { "x": "50", "y": "25.5", "title": "Cubatura", "description": "<p>Dieci metri cubi</p>" },
            { "x": 100, "y": 0, "title": "", "description": "<p>Due metri quadrati</p>" }]);
        let blocks = vec![block("text", "heading", json!([{ "heading": "<h2>Ambienti</h2>" }])), graphic(items)];
        let got = import_of(&one_lesson(blocks), &[("scormcontent/assets/pic.jpg", b"img")]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).expect("graphic slide");
        assert_eq!((s.base.name.as_str(), s.base.layers.len(), s.base.triggers.len()), ("Ambienti", 2, 4));
        let picture = s.base.blocks.iter().find(|b| matches!(b.kind, BlockKind::Image { .. })).expect("picture");
        let (pw, ph) = (picture.base.size.width, picture.base.size.height);
        assert!((pw / ph - 16.0 / 9.0).abs() < 0.01);
        let markers: Vec<_> = s.base.blocks.iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
        assert_eq!(markers.len(), 2);
        // Centred on the point (50 %, 25.5 %) of the picture, and 44 px at least.
        let (m, p) = (markers[0], picture.base.position);
        assert!(m.base.size.width >= 44.0 && m.base.size.height >= 44.0);
        assert!((m.base.position.x + m.base.size.width / 2.0 - (p.x + pw * 0.5)).abs() <= 1.0);
        assert!((m.base.position.y + m.base.size.height / 2.0 - (p.y + ph * 0.255)).abs() <= 1.0);
        let BlockKind::Button { label, .. } = &m.kind else { unreachable!() };
        assert_eq!(label.0.values().next().unwrap(), "1");
        let corner = markers[1];
        assert!(corner.base.position.x + corner.base.size.width <= model::STAGE_W && corner.base.position.y >= 0.0);
        assert!(m.base.border.as_ref().is_some_and(|b| b.radius >= 24.0), "round");
        for (i, m) in markers.iter().enumerate() {
            let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == m.id())).expect("marker trigger");
            assert!(matches!(&t.actions[..], [TriggerAction::ShowLayer { layer_id }] if layer_id == &s.base.layers[i].id));
            let layer = &s.base.layers[i];
            assert!(!layer.visible && layer.hide_base_objects && layer.hide_other_layers);
            let close = flat(&layer.blocks).into_iter().find(|b| matches!(&b.kind, BlockKind::Button { label, .. } if label.0.values().next().is_some_and(|l| l == "Close"))).expect("Close button");
            assert!(close.base.size.height >= 44.0);
            let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == close.id())).expect("close trigger");
            assert!(matches!(&t.actions[..], [TriggerAction::HideLayer { layer_id }] if layer_id == &layer.id));
        }
        let layers: Vec<String> = s.base.layers.iter().map(|l| serde_json::to_string(&l.blocks).unwrap()).collect();
        assert!(layers[0].contains("<strong>Cubatura</strong>") && layers[0].contains("Dieci metri cubi") && layers[1].contains("Due metri quadrati"));
        assert_eq!(s.base.layers[1].name, "Point 2");
        assert!(got.notes.iter().any(|n| n.contains("numbered button per point")), "{:?}", got.notes);
    }

    #[test]
    fn labeled_graphic_without_positions_falls_back_to_buttons() {
        let items = json!([{ "title": "Uno", "description": "<p>a</p>" }, { "title": "Due", "description": "<p>b</p>" }]);
        let got = import_of(&one_lesson(vec![graphic(items)]), &[("scormcontent/assets/pic.jpg", b"img")]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).expect("tabs slide");
        assert_eq!(s.base.layers.len(), 2);
        assert!(!s.base.blocks.iter().any(|b| matches!(b.kind, BlockKind::Image { .. })));
        assert!(got.notes.iter().any(|n| n.contains("a button and a layer per item")), "{:?}", got.notes);
    }

    #[test]
    fn a_quiz_is_asked_on_its_slide_below_its_text() {
        let answers: Vec<Value> = (1..=4).map(|i| json!({ "title": format!("Risposta {i} {}", "lunga ".repeat(i * 4)), "correct": i == 2 })).collect();
        let mut kc = json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Quale?</p>", "answers": answers }]);
        let blocks = vec![block("text", "heading", json!([{ "heading": "<h2>Verifica</h2>" }])), block("knowledgeCheck", "mc", kc.clone())];
        kc[0]["type"] = "MULTIPLE_RESPONSE".into();
        let multi = vec![block("knowledgeCheck", "mc", kc)];
        for blocks in [blocks, multi] {
            let got = import_of(&one_lesson(blocks), &[]);
            let s = got.course.slides().find(|s| s.kind != SlideKind::Content).unwrap();
            let SlideKind::Quiz { question } = &s.kind else { panic!() };
            let place = question.base.placement.as_ref().expect("placed");
            assert_eq!(place.choices.len(), 4);
            let texts: Vec<_> = s.base.blocks.iter().filter(|b| matches!(b.kind, BlockKind::Text { .. })).collect();
            let text_end = texts.iter().map(|b| b.base.position.y + b.base.size.height).fold(0.0, f64::max);
            assert!(place.choices[0].position.y >= text_end, "answers start under the question text");
            for w in place.choices.windows(2) {
                assert!(w[0].position.y + w[0].size.height <= w[1].position.y, "no overlap");
            }
            for c in &place.choices {
                assert!(c.position.x >= 0.0 && c.position.x + c.size.width <= model::STAGE_W && c.position.y + c.size.height <= model::BODY_END);
            }
            let submit = s.base.blocks.iter().find_map(|b| match &b.kind { BlockKind::Button { action, .. } => action.as_ref(), _ => None });
            assert!(submit.is_some_and(|a| a.kind == scormcraft_core::schema::ButtonActionType::Submit));
        }
    }

    #[test]
    fn a_quiz_too_big_for_the_slide_stays_in_the_panel() {
        let answers: Vec<Value> = (1..=12).map(|i| json!({ "title": format!("Risposta {i}"), "correct": i == 1 })).collect();
        let got = import_of(&one_lesson(vec![block("knowledgeCheck", "mc", json!([{ "type": "MULTIPLE_CHOICE", "title": "Q?", "answers": answers }]))]), &[]);
        let s = got.course.slides().find(|s| s.kind != SlideKind::Content).unwrap();
        assert!(matches!(&s.kind, SlideKind::Quiz { question } if question.base.placement.is_none()) && s.base.blocks.is_empty());
        assert!(got.notes.iter().any(|n| n.contains("question panel")), "{:?}", got.notes);
    }

    #[test]
    fn long_lists_and_paragraphs_are_split_not_dropped() {
        let items: Vec<Value> = (0..300).map(|i| json!({ "paragraph": format!("<p>item number {i} with some padding text</p>") })).collect();
        let long = "Una frase abbastanza lunga. ".repeat(400);
        let got = import_of(&one_lesson(vec![block("list", "bullet", json!(items)), block("text", "paragraph", json!([{ "paragraph": format!("<p>{long}</p>") }]))]), &[]);
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("item number 299") && json.contains("Una frase"), "dropped");
        assert!(got.notes.iter().any(|n| n.contains("\"L\", block 1") && n.contains("split")), "{:?}", got.notes);
        assert!(got.notes.iter().any(|n| n.contains("block 2") && n.contains("split")), "{:?}", got.notes);
    }

    fn all_text(got: &crate::Imported) -> String {
        got.course.slides().map(|s| serde_json::to_string(&s.base.blocks).unwrap()).collect()
    }

    #[test]
    fn words_of_neighbouring_blocks_do_not_run_together() {
        assert_eq!(plain("<p>addetto vendita</p><p>Settore: <b>Rischio</b> Basso</p>"), "addetto vendita Settore: Rischio Basso");
        assert_eq!(plain("<div>uno<br>due</div><ul><li>tre</li><li>quattro</li></ul>"), "uno due tre quattro");
        let mut data = one_lesson(vec![block("text", "heading", json!([{ "heading": "<p>Primo</p><p>Secondo</p>" }]))]);
        data["course"]["description"] = json!("<p>Una</p><p>Due</p>");
        let got = import_of(&data, &[]);
        assert!(serde_json::to_string(&got.course.metadata.description).unwrap().contains("Una\\nDue"));
        assert!(got.course.slides().any(|s| s.base.name == "Primo Secondo"), "{:?}", got.course.slides().map(|s| s.base.name.to_string()).collect::<Vec<_>>());
        // The fallback for a text too long for one block keeps the gaps too.
        let long = format!("<p>{}</p><p>FINE</p><p>INIZIO</p>", "Una frase abbastanza lunga. ".repeat(400));
        let got = import_of(&one_lesson(vec![block("text", "paragraph", json!([{ "paragraph": long }]))]), &[]);
        assert!(all_text(&got).contains("FINE INIZIO"));
    }

    #[test]
    fn text_blocks_are_tall_enough_and_never_clip_their_last_line() {
        let paras: String = (1..=5).map(|i| format!("<p>Riga {i}</p>")).collect::<String>() + "<p><a href=\"https://x.test/\">PORTALE</a></p>";
        let got = import_of(&one_lesson(vec![block("text", "paragraph", json!([{ "paragraph": paras }]))]), &[]);
        let text = got.course.slides().flat_map(|s| s.base.blocks.iter()).find(|b| matches!(&b.kind, BlockKind::Text { content, .. } if serde_json::to_string(content).unwrap().contains("PORTALE"))).unwrap();
        let BlockKind::Text { style, .. } = &text.kind else { unreachable!() };
        assert_eq!(style.overflow, Some(scormcraft_core::schema::TextOverflow::ExpandY));
        assert!(text.base.size.height >= 6.0 * 44.0, "{}", text.base.size.height);
    }

    #[test]
    fn a_heading_after_content_starts_its_own_slide() {
        let blocks = vec![
            block("text", "heading paragraph", json!([{ "heading": "<p>Uno</p>", "paragraph": "<p>a</p>" }])),
            block("text", "paragraph", json!([{ "paragraph": "<p>b</p>" }])),
            block("text", "heading paragraph", json!([{ "heading": "<p>Due</p>", "paragraph": "<p>c</p>" }])),
            block("text", "subheading", json!([{ "heading": "<p style=\"text-align: center\">Fine</p>" }])),
        ];
        let got = import_of(&one_lesson(blocks), &[]);
        let names: Vec<_> = got.course.slides().map(|s| s.base.name.to_string()).collect();
        assert_eq!(names, ["C", "Uno", "Due", "Fine"], "{names:?}");
        let last = got.course.slides().last().unwrap();
        let BlockKind::Text { style, .. } = &last.base.blocks[0].kind else { panic!() };
        assert_eq!(style.text_align, scormcraft_core::schema::TextAlign::Center, "closing title is centred");
    }

    #[test]
    fn long_list_items_keep_their_text_and_formatting() {
        let long = format!("{} FINE-VOCE.", "Una frase abbastanza lunga. ".repeat(60));
        let items = json!([{ "paragraph": "<p>Con <strong>grassetto</strong> e <a href=\"https://x.test/l\">link</a></p>" }, { "paragraph": format!("<p>{long}</p>") }]);
        let got = import_of(&one_lesson(vec![block("list", "bullet", items)]), &[]);
        let json = all_text(&got);
        assert!(json.contains("<strong>grassetto</strong>") && json.contains("https://x.test/l") && json.contains("FINE-VOCE"), "{json}");
        assert!(got.notes.iter().any(|n| n.contains("very long list item")), "{:?}", got.notes);
    }

    #[test]
    fn unknown_blocks_keep_every_visible_text() {
        let table = block("text", "table", json!([{ "rows": [["INTESTA", "VALORE"], ["riga2a", "riga2b"]] }]));
        let button = block("interactive", "button", json!([{ "title": "VAI", "url": "https://x.test/go" }, { "label": "MALE", "url": "javascript:alert(1)" }]));
        let steps = block("interactive", "process", json!([{ "title": "PASSO1", "description": "<p>d1</p>", "steps": [{ "text": "SOTTO" }] }]));
        let got = import_of(&one_lesson(vec![table, button, steps]), &[]);
        let json = all_text(&got);
        for k in ["INTESTA | VALORE", "riga2a | riga2b", "VAI", "https://x.test/go", "MALE", "PASSO1", "SOTTO"] {
            assert!(json.contains(k), "{k} missing: {json}");
        }
        assert!(!json.contains("javascript:") && !json.contains("\"id\":\"b\""), "{json}");
        let notes = got.notes.join("\n");
        assert!(notes.contains("interactive/button") && notes.contains("text/table") && notes.contains("simplified"), "{notes}");
    }

    #[test]
    fn centred_source_text_stays_centred() {
        let centred = block("text", "paragraph", json!([{ "paragraph": "<p style=\"text-align: center\">Al centro</p>" }]));
        let mixed = block("text", "paragraph", json!([{ "paragraph": "<p style=\"text-align:center\">a</p><p>b</p>" }]));
        let got = import_of(&one_lesson(vec![centred, block("divider", "continue", json!([{}])), mixed]), &[]);
        let aligns: Vec<_> = got
            .course
            .slides()
            .flat_map(|s| s.base.blocks.iter().skip(1))
            .filter_map(|b| if let BlockKind::Text { style, .. } = &b.kind { Some(style.text_align) } else { None })
            .collect();
        assert_eq!(aligns, [scormcraft_core::schema::TextAlign::Center, scormcraft_core::schema::TextAlign::Left]);
    }

    #[test]
    fn notes_follow_the_course_language_with_the_right_plural() {
        let one = block("text", "paragraph", json!([{ "paragraph": "<p>x</p>" }]));
        let mut data = one_lesson(vec![one, block("gallery", "carousel", json!([{ "nothing": 1 }]))]);
        data["course"]["navigationMode"] = json!("restricted");
        data["course"]["lessons"][0]["items"].as_array_mut().unwrap().push(block("multimedia", "video", json!([{ "media": { "video": { "key": "v.mp4" } } }])));
        let rt = runtime(&data);
        let z = zip_of(&[("scormcontent/runtime-data.js", &rt), ("scormcontent/assets/v.mp4", b"v"), ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")]);
        let it = crate::import_with_language(&z, u64::MAX, Some("it"), None).unwrap().notes.join("\n");
        assert!(it.contains("Su 1 slide con video") && it.contains("non ha un equivalente nativo") && it.contains("Le lezioni Rise scorrono"), "{it}");
        assert!(!it.contains("1 slides") && !it.contains("was left out"), "{it}");
        let en = crate::import(&z).unwrap().notes.join("\n");
        assert!(en.contains("locked on 1 slide with") && !en.contains("1 slides"), "{en}");
    }

    /// Every block of every slide ends inside the slide's body area.
    fn assert_fits(got: &crate::Imported) {
        for s in got.course.slides() {
            for b in s.base.blocks.iter().filter(|b| matches!(b.kind, BlockKind::Text { .. })) {
                assert!(b.base.position.y + b.base.size.height <= model::BODY_END + 0.5 || b.base.position.y < model::BODY_Y, "{} + {}", b.base.position.y, b.base.size.height);
            }
        }
    }

    #[test]
    fn split_texts_and_lists_fit_the_slide() {
        let items: Vec<Value> = (0..40).map(|i| json!({ "paragraph": format!("<p>{i} {}</p>", "long item ".repeat(30)) })).collect();
        let long = "Una frase abbastanza lunga. ".repeat(400);
        let with_link = format!("<p>{long} <a href=\"https://x.test/\">link</a></p>");
        let got = import_of(&one_lesson(vec![block("list", "bullet", json!(items)), block("text", "paragraph", json!([{ "paragraph": with_link }]))]), &[]);
        assert_fits(&got);
        assert!(!got.notes.iter().any(|n| n.contains("left out")), "{:?}", got.notes);
        assert!(serde_json::to_string(&got.course).unwrap().contains("39 long item"));
    }

    #[test]
    fn a_full_first_scene_still_gets_its_cover() {
        let blocks: Vec<Value> = (0..600).flat_map(|i| [block("text", "paragraph", json!([{ "paragraph": format!("<p>s{i}</p>") }])), block("divider", "continue", json!([{}]))]).collect();
        let mut data = one_lesson(blocks);
        data["course"]["fonts"] = json!([]);
        data["course"]["headingTypeface"] = json!("x".repeat(300));
        let got = import_of(&data, &[]);
        assert_eq!(got.course.scenes[0].slides.len(), 500);
        assert!(got.notes.iter().any(|n| n.contains("make room for the cover")), "{:?}", got.notes);
    }

    #[test]
    fn one_correct_answer_of_a_multiple_response_stays_multiple() {
        let q = block("knowledgeCheck", "mr", json!([{ "type": "MULTIPLE_RESPONSE", "title": "Which?", "answers": [{ "title": "A", "correct": true }, { "title": "B", "correct": false }] }]));
        let got = import_of(&one_lesson(vec![q]), &[]);
        assert!(serde_json::to_string(&got.course).unwrap().contains("\"allowMultiple\":true"));
    }

    #[test]
    fn fonts_stay_in_the_fonts_folder_and_a_hidden_cover_is_not_read() {
        let data = json!({ "fonts": [{ "name": "Evil", "key": "../../assets/secret.png" }, { "name": "Evil", "key": "x.js" }], "course": { "title": "C", "headingTypeface": "Evil", "bodyTypeface": "Evil",
            "theme": { "hideCoverPage": true }, "coverImage": { "media": { "image": { "crushedKey": "cover.jpg" } } },
            "lessons": [{ "type": "blocks", "title": "L", "items": [block("text", "paragraph", json!([{ "paragraph": "<p>x</p>" }]))] }] } });
        let got = import_of(&data, &[("scormcontent/assets/secret.png", b"s"), ("scormcontent/lib/fonts/x.js", b"j")]);
        assert!(got.assets.is_empty(), "{}", got.assets.len());
        assert!(!got.notes.iter().any(|n| n.contains("Cover image")), "{:?}", got.notes);
    }

    #[test]
    fn quiz_takes_pending_title_and_slides_are_numbered_without_gaps() {
        let q = |t: &str, answers: Value| block("knowledgeCheck", "mc", json!([{ "type": "MULTIPLE_CHOICE", "title": t, "answers": answers }]));
        let ok = json!([{ "title": "A", "correct": true }, { "title": "B", "correct": false }]);
        let blocks = vec![
            block("text", "heading", json!([{ "heading": "<h2>Quiz time</h2>" }])),
            q("Which?", ok.clone()),
            block("text", "paragraph", json!([{ "paragraph": "<p>a</p>" }])),
            block("divider", "continue", json!([{}])),
            block("text", "paragraph", json!([{ "paragraph": "<p>b</p>" }])),
            q("Empty answer?", json!([{ "title": "", "correct": true }, { "title": "B", "correct": false }])),
        ];
        let got = import_of(&one_lesson(blocks), &[]);
        let names: Vec<_> = got.course.slides().map(|s| s.base.name.to_string()).collect();
        assert_eq!(names.len(), 4, "{names:?}");
        assert!(names[0] == "C" && names[1].contains("Quiz time") && names[2] == "L" && names[3] == "L 2", "{names:?}");
    }

    #[test]
    fn assets_outside_the_folder_or_of_the_wrong_kind_are_refused() {
        let blocks = vec![
            block("text", "paragraph", json!([{ "paragraph": "<p>x</p>" }])),
            block("multimedia", "video", json!([{ "media": { "video": { "key": "../secret.mp4" } } }, { "media": { "video": { "key": "pic.png" } } }, { "media": { "video": { "key": "" } } }])),
        ];
        let got = import_of(&one_lesson(blocks), &[("scormcontent/secret.mp4", b"x"), ("scormcontent/assets/pic.png", b"x")]);
        assert!(got.assets.is_empty(), "{:?}", got.assets.len());
    }

    #[test]
    fn manifest_language_is_used_and_scenes_are_capped() {
        let lessons: Vec<Value> = (0..105).map(|i| json!({ "type": "blocks", "title": format!("L{i}"), "items": [block("text", "paragraph", json!([{ "paragraph": "<p>x</p>" }]))] })).collect();
        let data = json!({ "course": { "title": "C", "lessons": lessons } });
        let got = import_of(&data, &[]);
        assert_eq!(got.course.scenes.len(), 100);
        assert!(got.notes.iter().any(|n| n.contains("Import stopped")), "{:?}", got.notes);
    }

    #[test]
    fn a_rise_course_takes_the_language_asked_for() {
        let rt = runtime(&one_lesson(vec![block("text", "paragraph", json!([{ "paragraph": "<p>x</p>" }]))]));
        let z = zip_of(&[("scormcontent/runtime-data.js", &rt), ("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")]);
        let lang = |l, d| crate::import_with_language(&z, u64::MAX, l, d).unwrap().course.metadata.language.as_str().to_owned();
        assert_eq!((lang(None, None), lang(None, Some("es")), lang(Some("it"), Some("es"))), ("en".into(), "es".into(), "it".into()));
    }

    #[test]
    fn an_empty_rise_course_falls_back_to_the_manifest_path() {
        let rt = runtime(&json!({ "course": { "title": "C", "lessons": [] } }));
        let z = crate::build::tests::package(&[("a.html", b"<p>a</p>"), ("b.html", b"<p>b</p>"), ("scormcontent/runtime-data.js", &rt)]);
        assert!(crate::import(&z).unwrap().course.slides().count() > 0);
    }

    #[test]
    fn undecodable_rise_data_is_said_and_conversion_carries_on() {
        let z = crate::build::tests::package(&[("a.html", b"<p>a</p>"), ("b.html", b"<p>b</p>"), ("scormcontent/runtime-data.js", b"__jsonp(\"runtime-data.js\",\"!!\")")]);
        let got = crate::import(&z).unwrap();
        assert!(got.notes.iter().any(|n| n.contains("could not be read")), "{:?}", got.notes);
    }

    /// The labels shown on the first slide that has layers.
    fn tab_labels(got: &crate::Imported) -> Vec<String> {
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).expect("a slide with layers");
        let labels = flat(&s.base.blocks).into_iter().filter_map(|b| if let BlockKind::Button { label, .. } = &b.kind { label.0.values().next().cloned() } else { None });
        labels.collect()
    }

    #[test]
    fn a_process_becomes_a_button_per_step_with_the_step_in_its_layer() {
        let items = json!([
            { "type": "intro", "title": "Contatto:", "description": "<p>Introduzione al tema</p>" },
            { "type": "step", "title": "Diretto", "description": "<p>Testo uno</p>", "media": { "image": { "key": "rise/x/a.png", "crushedKey": "a.png" } } },
            { "type": "step", "title": "Indiretto", "description": "<p>Testo due</p>" },
            { "type": "step", "title": "Nascosto", "description": "<p>mai</p>", "isHidden": true },
            { "type": "summary", "title": "", "description": "<p>Conclusione</p>" },
        ]);
        let data = one_lesson(vec![block("text", "heading", json!([{ "heading": "<h2>Processo</h2>" }])), block("interactive", "process", items)]);
        let got = import_of(&data, &[("scormcontent/assets/a.png", b"png")]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        assert_eq!(s.base.name, "Processo");
        let labels = tab_labels(&got);
        let want = ["Contatto", "Step 1", "Step 2", "Summary"];
        assert!(labels.len() == 4 && labels.iter().zip(want).all(|(l, w)| l.ends_with(w)), "{labels:?}");
        assert_eq!(s.base.layers.len(), 4);
        let json = serde_json::to_string(&s.base.layers).unwrap();
        assert!(json.contains("Introduzione al tema") && json.contains("Testo due") && json.contains("Conclusione") && json.contains("<strong>Diretto</strong>") && json.contains("scorm-import/1/a.png"), "{json}");
        assert!(!json.contains("mai"));
        assert!(got.notes.iter().any(|n| n.contains("interactive/process") && n.contains("a button per step")), "{:?}", got.notes);
    }

    #[test]
    fn timelines_and_carousels_become_buttons_and_layers() {
        let timeline = block("interactive", "timeline", json!([{ "title": "1990", "description": "<p>Uno</p>" }, { "title": "2000", "description": "<p>Due</p>" }]));
        let got = import_of(&one_lesson(vec![timeline]), &[]);
        assert!(tab_labels(&got).iter().zip(["1990", "2000"]).all(|(l, w)| l.ends_with(w)));
        let carousel = block("gallery", "carousel", json!([{ "media": { "image": { "key": "rise/x/a.png", "crushedKey": "a.png" } }, "caption": "<p>Prima</p>" }, { "caption": "<p>Seconda</p>" }]));
        let got = import_of(&one_lesson(vec![carousel]), &[("scormcontent/assets/a.png", b"png")]);
        assert!(tab_labels(&got).iter().zip(["Image 1", "Image 2"]).all(|(l, w)| l.ends_with(w)), "{:?}", tab_labels(&got));
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        let json = serde_json::to_string(&s.base.layers).unwrap();
        assert!(json.contains("Prima") && json.contains("Seconda") && json.contains("scorm-import/1/a.png"), "{json}");
        assert!(got.notes.iter().any(|n| n.contains("gallery/carousel") && n.contains("a button and a layer per item")), "{:?}", got.notes);
    }

    fn attachment(key: &str, original: &str) -> Value {
        block("multimedia", "attachment", json!([{ "media": { "attachment": { "key": key, "originalUrl": original, "type": "attachment" } } }]))
    }

    #[test]
    fn an_attachment_becomes_a_course_file_with_a_download_button() {
        let data = one_lesson(vec![attachment("Scheda%20uno.pdf", "Scheda uno.pdf"), attachment("note.docx", "note.docx"), attachment("gone.pdf", "gone.pdf")]);
        let mut got = import_of(&data, &[("scormcontent/assets/Scheda uno.pdf", b"%PDF-1.7"), ("scormcontent/assets/note.docx", b"PK")]);
        assert_eq!(got.assets.len(), 1);
        assert_eq!((got.assets[0].mime_type.as_str(), got.assets[0].name.as_str()), ("application/pdf", "Scheda uno.pdf"));
        let button = got.course.slides().flat_map(|s| s.base.blocks.iter()).find(|b| matches!(b.kind, BlockKind::Button { .. })).expect("download button");
        let BlockKind::Button { label, action: Some(action), .. } = &button.kind else { panic!("{button:?}") };
        assert_eq!(label.0.values().next().unwrap(), "Download: Scheda uno.pdf");
        assert!(matches!(action.kind, scormcraft_core::schema::ButtonActionType::OpenUrl));
        assert_eq!(action.target.as_deref(), Some(got.assets[0].placeholder.as_str()));
        assert!(button.base.fill.is_some(), "painted with the course colour");
        let notes = got.notes.join("\n");
        assert!(notes.contains("\"note.docx\" in \"L\" was not imported: add it again as a file") && notes.contains("\"gone.pdf\" is not in the package"), "{notes}");
        // Once uploaded, the button's target is the asset's path, which the export packages.
        let media = std::collections::BTreeMap::from([(got.assets[0].placeholder.clone(), "media/abc.pdf".to_owned())]);
        crate::resolve(&mut got.course, &media, &Default::default()).unwrap();
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("\"target\":\"media/abc.pdf\""), "{json}");
    }

    /// The root examples that carry a process and a PDF, when present.
    #[test]
    fn real_rise_process_and_attachment_import() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        for (prefix, name) in [("copy-of-11", "process"), ("20-", "pdf")] {
            let Some(file) = std::fs::read_dir(&root).unwrap().flatten().map(|e| e.path()).find(|p| p.extension().is_some_and(|e| e == "zip") && p.file_name().is_some_and(|n| n.to_string_lossy().starts_with(prefix))) else { continue };
            let got = crate::import(&std::fs::read(&file).unwrap()).unwrap();
            if name == "process" {
                let labels = tab_labels(&got);
                assert!(labels.iter().any(|l| l.ends_with("Step 1")) && labels.iter().any(|l| l.ends_with("Step 2")) && labels.len() == 4, "{labels:?}");
                assert!(!got.notes.iter().any(|n| n.contains("interactive/process") && n.contains("kept as titled")), "{:?}", got.notes);
            } else {
                assert!(got.assets.iter().any(|a| a.mime_type == "application/pdf"));
                assert!(got.course.slides().flat_map(|s| s.base.blocks.iter()).any(|b| matches!(&b.kind, BlockKind::Button { action: Some(a), .. } if a.target.as_deref().is_some_and(|t| t.ends_with(".pdf")))));
            }
        }
    }

    /// The two published example packages in the repo root, when present.
    #[test]
    fn real_rise_exports_import_with_their_video() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        for prefix in ["16-", "22-"] {
            let files: Vec<_> = std::fs::read_dir(&root)
                .unwrap()
                .flatten()
                .map(|e| e.path())
                .filter(|p| p.extension().is_some_and(|e| e == "zip") && p.file_name().is_some_and(|n| n.to_string_lossy().starts_with(prefix)))
                .collect();
            for file in files {
                let got = crate::import(&std::fs::read(&file).unwrap()).unwrap();
                assert!(got.course.slides().count() > 0);
                assert!(got.assets.iter().any(|a| a.mime_type == "video/mp4"));
                if file.to_string_lossy().contains("ddRBkRan") {
                    let text: String = got.course.slides().filter(|s| s.base.name.starts_with("Quando un infortunio")).map(|s| serde_json::to_string(&s.base.blocks).unwrap()).collect();
                    let at = |k: &str| text.find(k).unwrap_or_else(|| panic!("{k} missing"));
                    let order = ["Tragitto tra casa e lavoro", "Percorso tra due luoghi di lavoro", "Tragitto per consumazione dei pasti"].map(at);
                    assert!(order.windows(2).all(|w| w[0] < w[1]), "{order:?}");
                    assert!(!got.notes.iter().any(|n| n.contains("paraglide")), "{:?}", got.notes);
                }
            }
        }
    }
}
