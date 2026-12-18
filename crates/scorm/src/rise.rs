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
//!
//! Some blocks keep their shape: tabs and accordions (buttons and layers), flashcards
//! (cards that flip), a labeled picture (markers that open bubbles) and text over a
//! picture (one slide, the picture behind).

use std::collections::{BTreeMap, HashMap, HashSet};

use base64::{engine::general_purpose::STANDARD, Engine};
use regex::Regex;
use scormcraft_core::schema::{
    is_safe_action_target, Block, BlockKind, Border, ButtonAction, ButtonActionType, Fill, FlowAlign, FlowItem, FlowJustify, ImageFit, Position, Sides, Size, Sizing, TextAlign,
};
use scormcraft_core::{CaptionSrc, Color, LocaleKey};
use scraper::{ElementRef, Html, Node};
use serde_json::{json, Value};

use crate::archive::Package;
use crate::assets::AssetSink;
use crate::build::{self, Built, Ctx, Kind};
use crate::error::ImportError;
use crate::html::{self, Piece, GAP};
use crate::manifest::{Manifest, ScormVersion};
use crate::model::{self, Choice, MediaKind, Stem};

/// The most characters one split paragraph holds: what fits the slide's body area.
const MAX_PARA_CHARS: usize = html::MAX_TEXT_LINES * html::CHARS_PER_LINE;
/// A button's target until every lesson has its slides: this and the Rise lesson id.
const LESSON_LINK: &str = "rise-lesson:";

/// The most bytes of `runtime-data.js` read (it holds the course JSON as base64).
const MAX_RUNTIME_BYTES: u64 = 16 * 1024 * 1024;

/// The column the presentation page's text sits in.
const PRESENTATION_W: f64 = 800.0;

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

/// The course's language as its Rise label set names it. It beats the package metadata, where
/// Rise writes `en` whatever the course; the set's `iso639Code` is not used either, as a set
/// copied from another keeps the old code (Italian labels declared as `fr`).
fn label_language(data: &Value) -> Option<&'static str> {
    Some(match s(&data["labelSet"], "name").trim().to_lowercase().as_str() {
        "italiano" | "italian" => "it",
        "english" => "en",
        "français" | "french" => "fr",
        "español" | "spanish" => "es",
        "deutsch" | "german" => "de",
        "português" | "portuguese" => "pt",
        _ => return None,
    })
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
    if let Some(l) = language.or_else(|| label_language(data)) {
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
    let mut origin = Vec::new();
    let mut gating = Gating::default();
    // Each Rise lesson (sections are headings, not lessons) and the slides it became, if imported.
    let mut lesson_slides: Vec<Option<usize>> = Vec::new();
    let default_continue = s(&course["theme"], "blockContinueCompletionType").to_owned();
    // The lesson list of the presentation page: each title, with the lesson's first slide.
    let mut toc = Vec::new();
    // Each imported Rise lesson's first slide, for the buttons that go to a lesson.
    let mut first_slides = HashMap::new();
    // The quiz Rise tracks the course by, if any, and what became of it.
    let tracked = s(&course["exportSettings"], "quizId");
    let mut exam = None;
    // A course holds 100 scenes; the presentation page takes one.
    let room = build::MAX_SCENES - usize::from(course["theme"]["hideCoverPage"].as_bool() != Some(true));
    for (lesson_no, lesson) in arr(course, "lessons").iter().enumerate() {
        if scenes.len() >= room || total >= build::MAX_IMPORT_SLIDES {
            let (sc, sl) = (count(&loc, scenes.len(), SCENES.0, SCENES.1), count(&loc, total, SLIDES.0, SLIDES.1));
            cx.notes.push(say(&loc, format!("Import interrotto a {sc} e {sl}: le lezioni restanti sono state escluse."), format!("Import stopped at {sc} and {sl}; the remaining lessons were left out.")));
            break;
        }
        let lesson_title = plain(s(lesson, "title"));
        if s(lesson, "type") != "section" {
            lesson_slides.push(None);
        }
        let quiz = s(lesson, "type") == "quiz";
        if s(lesson, "type") != "blocks" && !quiz {
            if s(lesson, "type") == "section" && arr(lesson, "items").is_empty() && !lesson_title.is_empty() {
                toc.push((lesson_title.clone(), None));
            }
            if !arr(lesson, "items").is_empty() {
                let (name, ty) = (model::clip(&lesson_title, 60), s(lesson, "type"));
                cx.notes.push(say(&loc, format!("La lezione Rise \"{name}\" è di tipo {ty}, non supportato, ed è stata esclusa."), format!("Rise lesson \"{name}\" is a {ty} lesson, which is not supported, and was left out.")));
            }
            continue;
        }
        let mut b = Lesson::new(&mut cx, path, lesson_title.clone());
        (b.lesson_no, b.default_continue) = (lesson_no + 1, default_continue.clone());
        if quiz {
            let tracked = !tracked.is_empty() && s(lesson, "id") == tracked;
            let found = b.quiz(lesson, tracked, total);
            if tracked {
                exam = Some(Exam { last: false, lesson: lesson_no, ..found });
            }
        }
        for block in arr(lesson, "items").iter().filter(|_| !quiz) {
            if total + b.slides.len() >= build::MAX_IMPORT_SLIDES {
                break;
            }
            b.block_no += 1;
            b.block(block);
        }
        b.flush();
        let Lesson { mut slides, unmapped, origin: found, gating: found_gates, .. } = b;
        gating.add(found_gates);
        origin.extend(found.into_iter().map(|mut o| {
            o["lesson"] = json!(lesson_no + 1);
            o
        }));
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
        let listed = scenes.len();
        build::push_scene(&mut cx.notes, &mut scenes, &lesson_title, slides);
        if let Some(first) = scenes.get(listed).and_then(|sc| sc["slides"][0]["id"].as_str()) {
            first_slides.insert(s(lesson, "id").to_owned(), first.to_owned());
        }
        if let Some(count) = lesson_slides.last_mut() {
            *count = Some(scenes.get(listed).and_then(|sc| sc["slides"].as_array()).map_or(0, Vec::len));
        }
        if let Some(scene) = scenes.get(listed) {
            toc.push((lesson_title.clone(), scene["slides"][0]["id"].as_str().map(str::to_owned)));
        }
    }
    if scenes.is_empty() {
        return Err(ImportError::Empty);
    }
    if let Some(exam) = &mut exam {
        exam.last = exam.lesson + 1 == arr(course, "lessons").len();
    }
    link_lessons(&loc, &mut scenes, &first_slides, &mut cx.notes);
    name_repeated_slides(&loc, &mut scenes);
    let look = Look::read(&mut cx, path, data);
    cx.notes.push(say(
        &loc,
        "Le lezioni Rise scorrono in verticale; qui ogni lezione è un insieme di slide fisse tagliate ai divisori \"continua\", quindi il ritmo della pagina cambia. Animazioni e sfondi dei blocchi non sono riprodotti.".into(),
        "Rise lessons scroll vertically; here each lesson is a set of fixed slides cut at the \"continue\" dividers, so the page rhythm differs. Block animations and per-block backgrounds are not reproduced.".into(),
    ));
    let description = Some(lines_of(s(course, "description")).join("\n"));
    let mut course = model::course(model::Draft { title: course_title.clone(), description, locale: cx.locale.clone(), scenes, pools: Vec::new(), pass_percent: None, has_quiz: cx.has_quiz });
    look.apply(&cx.locale, &mut course);
    rules(data, &cx.locale, &mut course, &mut cx.notes, &gating, &mut origin);
    completion(data, &cx.locale, &mut course, &mut cx.notes, &lesson_slides, !look.hide_cover, exam.as_ref(), &mut origin);
    if look.hide_cover {
        cx.notes.push(say(&loc, "Il corso Rise non mostra la pagina di copertina: non c'è la pagina di presentazione; la descrizione resta fra le informazioni del corso.".into(), "The Rise course hides its cover page: there is no presentation page; the description stays in the course information.".into()));
    } else {
        look.present(&mut cx, path, data, &mut course, &course_title, &toc);
    }
    Ok(Built { course, assets: cx.assets.into_assets(), notes: cx.notes, origin })
}

/// `text` cut to `max` characters at a word, with an ellipsis.
fn shorten(text: &str, max: usize) -> String {
    if text.chars().count() <= max {
        return text.to_owned();
    }
    let cut = model::clip(text, max - 1);
    format!("{}\u{2026}", cut.rsplit_once(' ').map_or(cut.as_str(), |(a, _)| a).trim_end_matches([',', ';', ':', ' ']))
}

/// The text blocks of a slide, however deeply nested, in reading order.
fn texts(blocks: &[Value]) -> Vec<&Value> {
    blocks.iter().flat_map(|b| if b["type"] == "text" { vec![b] } else { [texts(arr(b, "children")), texts(arr(b, "innerBlocks"))].concat() }).collect()
}

/// Rise titles every video "Watch the following video" and every question "Answer the following
/// question", which makes the course menu a list of twins. A slide whose name another slide has
/// takes a number and its question or caption; any other twin takes a number.
fn name_repeated_slides(locale: &str, scenes: &mut [Value]) {
    let slides = || scenes.iter().flat_map(|sc| sc["slides"].as_array().into_iter().flatten());
    let mut seen: HashMap<String, usize> = HashMap::new();
    slides().for_each(|sl| *seen.entry(s(sl, "name").to_owned()).or_default() += 1);
    let (mut question, mut video) = (0, 0);
    for sl in scenes.iter_mut().flat_map(|sc| sc["slides"].as_array_mut().into_iter().flatten()) {
        let name = s(sl, "name").to_owned();
        let mut shown = Vec::new();
        media_shown(arr(sl, "blocks"), &mut shown);
        let has_video = shown.iter().any(|b| b["type"] == "video");
        let is_quiz = sl["type"] == "quiz";
        // Numbered in course order, whether or not this one is a twin.
        let (kind, n) = if is_quiz {
            question += 1;
            (model::tr(locale, "Domanda", "Question"), question)
        } else if has_video {
            video += 1;
            (model::tr(locale, "Video", "Video"), video)
        } else {
            ("", 0)
        };
        // Twins without a kind of their own keep their name: a number would be made up.
        if seen[&name] < 2 || kind.is_empty() {
            continue;
        }
        // The question's words, or the first text after the title: what tells the slide apart.
        let first = |v: &Value| v.as_object().and_then(|m| m.values().next()).and_then(Value::as_str).map(plain).unwrap_or_default();
        let detail = if is_quiz {
            first(&sl["question"]["prompt"])
        } else {
            texts(arr(sl, "blocks")).into_iter().map(|b| first(&b["content"])).find(|t| !t.is_empty() && *t != name).unwrap_or_default()
        };
        let new = if detail.is_empty() { format!("{kind} {n}") } else { format!("{kind} {n}: {}", shorten(&detail, 40)) };
        sl["name"] = model::slide_name(&new).into();
    }
}

/// The video and audio blocks the learner meets on opening a slide, however
/// deeply nested (a card's front, a picture beside text, a scrolling column).
/// What starts hidden (a card's back, like the layers not yet opened) does not
/// hold Next: a learner who never turns the card could not go on.
fn media_shown<'v>(blocks: &'v [Value], out: &mut Vec<&'v Value>) {
    for b in blocks.iter().filter(|b| b["initialState"] != "hidden" && b["visible"] != false) {
        if matches!(s(b, "type"), "video" | "audio") {
            out.push(b);
        }
        media_shown(arr(b, "children"), out);
        media_shown(arr(b, "innerBlocks"), out);
    }
}

/// The tracked quiz as imported.
#[derive(Default)]
struct Exam {
    /// Its question slides.
    slides: HashSet<String>,
    /// Every one of its Rise questions became a slide.
    whole: bool,
    /// Its place among the Rise lessons, and whether nothing follows it.
    lesson: usize,
    last: bool,
}

/// Every button block inside `v`, however deeply grouped.
fn each_button(v: &mut Value, f: &mut dyn FnMut(&mut Value)) {
    if v["type"] == "button" {
        return f(v);
    }
    match v {
        Value::Array(a) => a.iter_mut().for_each(|x| each_button(x, f)),
        Value::Object(o) => o.values_mut().for_each(|x| each_button(x, f)),
        _ => {}
    }
}

/// Point the lesson buttons at their lesson's first slide; one whose lesson isn't in the course does nothing.
fn link_lessons(locale: &str, scenes: &mut [Value], first: &HashMap<String, String>, notes: &mut Vec<String>) {
    let mut lost = 0;
    for scene in scenes {
        each_button(scene, &mut |b| {
            let Some(to) = b["action"]["target"].as_str().and_then(|t| t.strip_prefix(LESSON_LINK)) else { return };
            match first.get(to) {
                Some(slide) => b["action"]["target"] = json!(slide),
                None => {
                    lost += 1;
                    if let Some(b) = b.as_object_mut() {
                        b.remove("action");
                    }
                }
            }
        });
    }
    if lost > 0 {
        notes.push(say(
            locale,
            format!("Pulsanti verso una lezione non importata: {lost}. Sono rimasti senza azione."),
            format!("Buttons to a lesson that was not imported: {lost}. They were left without an action."),
        ));
    }
}

/// Rise keeps a lesson ahead closed under restricted navigation, and a button does not get past
/// the lock on its own page: such a jump becomes a click trigger with a condition.
fn hold_jumps(locale: &str, course: &mut Value, done: &HashMap<String, String>, vars: &mut Vec<Value>) {
    let first: Vec<Value> = arr(course, "scenes").iter().map(|sc| sc["slides"][0]["id"].clone()).collect();
    // The lessons a button needs to know were seen: their variable.
    let mut seen: BTreeMap<usize, String> = BTreeMap::new();
    let trigger = |name: &str, event: Value, conditions: Value, actions: Value| json!({ "id": model::new_id("trigger"), "name": name, "event": event, "conditions": conditions, "actions": actions });
    let add = |slide: &mut Value, more: Vec<Value>| {
        // Indexing a missing key to write would leave "triggers": null behind.
        if more.is_empty() {
            return;
        }
        match slide["triggers"].as_array_mut() {
            Some(t) => t.extend(more),
            None => slide["triggers"] = json!(more),
        }
    };
    for (si, scene) in course["scenes"].as_array_mut().into_iter().flatten().enumerate() {
        let Some(slides) = scene["slides"].as_array_mut() else { continue };
        let n = slides.len();
        for (k, slide) in slides.iter_mut().enumerate() {
            let gate = done.get(s(slide, "id"));
            let mut more = Vec::new();
            let Some(blocks) = slide.get_mut("blocks") else { continue };
            each_button(blocks, &mut |b| {
                if b["action"]["type"] != "goToSlide" {
                    return;
                }
                let Some(to) = first.iter().position(|f| *f == b["action"]["target"]).filter(|to| *to > si) else { return };
                // At the end of a lesson the next one opens with this page's own lock.
                let var = match (to == si + 1 && k + 1 == n, gate) {
                    (true, None) => return,
                    (true, Some(v)) => v.clone(),
                    (false, _) => seen.entry(to).or_insert_with(|| model::new_id("var")).clone(),
                };
                let target = b["action"]["target"].take();
                if let Some(o) = b.as_object_mut() {
                    o.remove("action");
                }
                more.push(trigger(
                    model::tr(locale, "Vai alla lezione, se aperta", "Go to the lesson, if open"),
                    json!({ "type": "click", "targetId": b["id"] }),
                    json!([{ "variableId": var, "operator": "==", "value": true }]),
                    json!([{ "type": "goToSlide", "slideId": target }]),
                ));
            });
            add(slide, more);
        }
    }
    for (scene, var) in seen {
        let name = format!("{} {}", model::tr(locale, "Lezione raggiunta", "Lesson reached"), scene + 1);
        vars.push(json!({ "id": var, "name": name, "type": "boolean", "defaultValue": false }));
        let mark = trigger(&name, json!({ "type": "slideStart" }), json!([]), json!([{ "type": "setVariable", "variableId": var, "value": true }]));
        add(&mut course["scenes"][scene]["slides"][0], vec![mark]);
    }
}

/// What the lessons say about holding Next, gathered while their slides are built.
#[derive(Default)]
struct Gating {
    /// Slides whose whole interaction (every layer, every card) a "Continue" asks for.
    explore: HashSet<String>,
    /// Questions Rise lets go on from with a wrong answer.
    any_answer: HashSet<String>,
    /// The blocks a conditional "Continue" asks to be completed.
    conditions: Vec<Condition>,
}

impl Gating {
    fn add(&mut self, other: Gating) {
        self.explore.extend(other.explore);
        self.any_answer.extend(other.any_answer);
        self.conditions.extend(other.conditions);
    }
}

/// One block a conditional "Continue" asks for.
struct Condition {
    lesson: usize,
    block: Above,
    /// The slide the "Continue" closes.
    page: Option<String>,
}

/// A block, as a "Continue" below it sees it.
#[derive(Clone, Default)]
struct Above {
    no: usize,
    rise_id: String,
    ty: String,
    variant: String,
    /// It left a video or audio on the slide.
    media: bool,
    /// All its questions became quiz slides.
    quiz: bool,
    /// The slide with its layers or cards.
    interaction: Option<String>,
}

impl Above {
    /// Whether Rise can tell this block is not completed yet (the rest only has to be on screen).
    fn trackable(&self) -> bool {
        match self.ty.as_str() {
            "knowledgeCheck" | "flashcard" | "flashcards" | "360" | "survey" | "knowledge" => true,
            "multimedia" => matches!(self.variant.as_str(), "video" | "audio" | "custom video"),
            "interactive" => !matches!(self.variant.as_str(), "button" | "buttons" | "button stack" | "timeline"),
            "gallery" => matches!(self.variant.as_str(), "carousel" | "centered"),
            "list" => self.variant.contains("checkbox"),
            _ => false,
        }
    }

    /// Whether the course holds Next for it.
    fn held(&self) -> bool {
        match self.ty.as_str() {
            "knowledgeCheck" => self.quiz,
            "multimedia" => self.media,
            _ => self.interaction.is_some(),
        }
    }
}

/// What a slide asks before Next opens, each entry done by any one of its events.
fn requirements(slide: &Value, gating: &Gating) -> Vec<Vec<Value>> {
    let id = s(slide, "id");
    if s(slide, "type") == "quiz" {
        let mut events = vec![json!({ "type": "quizPass" })];
        if gating.any_answer.contains(id) {
            events.push(json!({ "type": "quizFail" }));
        }
        return vec![events];
    }
    let mut shown = Vec::new();
    media_shown(arr(slide, "blocks"), &mut shown);
    for layer in arr(slide, "layers").iter().filter(|l| l["visible"] == true) {
        media_shown(arr(layer, "blocks"), &mut shown);
    }
    let mut out: Vec<Vec<Value>> = shown.iter().map(|b| vec![json!({ "type": "mediaComplete", "objectId": b["id"] })]).collect();
    if gating.explore.contains(id) {
        out.extend(arr(slide, "layers").iter().map(|l| vec![json!({ "type": "layerStart", "layerId": l["id"] })]));
        out.extend(arr(slide, "triggers").iter().map(|t| &t["event"]).filter(|e| e["type"] == "stateChange" && e["state"] == "selected").map(|e| vec![e.clone()]));
    }
    out
}

/// The variables and triggers that keep Next locked until every requirement is met. With one
/// requirement its events open Next; with more, each marks itself once in a counter and the
/// same events open Next when the counter is full (a condition list stops at 20, a counter doesn't).
fn gate(locale: &str, slide_no: usize, what: [&str; 3], needs: Vec<Vec<Value>>) -> (Vec<Value>, Vec<Value>) {
    let [done, lock, open] = what;
    let name = format!("Slide {slide_no} {} ({done})", model::tr(locale, "completata", "completed"));
    // The lock is raised on every visit, so a flag remembers that the slide was done once.
    let var = model::new_id("var");
    let mut vars = vec![json!({ "id": var, "name": name, "type": "boolean", "defaultValue": false })];
    let unlock = json!([{ "type": "unlockNavigation", "direction": "next" }, { "type": "setVariable", "variableId": var, "value": true }]);
    let trigger = |name: &str, event: Value, conditions: Value, actions: Value| json!({ "id": model::new_id("trigger"), "name": name, "event": event, "conditions": conditions, "actions": actions });
    let mut triggers = vec![trigger(lock, json!({ "type": "slideStart" }), json!([{ "variableId": var, "operator": "==", "value": false }]), json!([{ "type": "lockNavigation", "direction": "next" }]))];
    let n = needs.len();
    let mut full = json!([]);
    if n > 1 {
        let count = model::new_id("var");
        vars.push(json!({ "id": count, "name": format!("{name}: {}", model::tr(locale, "conteggio", "count")), "type": "number", "defaultValue": 0 }));
        full = json!([{ "variableId": count, "operator": ">=", "value": n }]);
        for (i, events) in needs.iter().enumerate() {
            let seen = model::new_id("var");
            vars.push(json!({ "id": seen, "name": format!("{name} {}/{n}", i + 1), "type": "boolean", "defaultValue": false }));
            triggers.extend(events.iter().map(|e| trigger(&format!("{open} {}/{n}", i + 1), e.clone(), json!([{ "variableId": seen, "operator": "==", "value": false }]),
                json!([{ "type": "setVariable", "variableId": seen, "value": true }, { "type": "setVariable", "variableId": count, "value": 1, "operator": "add" }]))));
        }
    }
    triggers.extend(needs.into_iter().flatten().map(|e| trigger(open, e, full.clone(), unlock.clone())));
    (vars, triggers)
}

/// Navigation and the "finish this before going on" gates of the Rise course.
fn rules(data: &Value, locale: &str, course: &mut Value, notes: &mut Vec<String>, gating: &Gating, origin: &mut Vec<Value>) {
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
            return unmet(locale, gating, false, notes, origin);
        }
    };
    course["navigation"] = json!({ "mode": if gated { "linear" } else { "free" }, "allowSkip": !gated });
    if gated {
        let mut vars = Vec::new();
        let mut gates = 0;
        let mut has_video = false;
        // Slide id to the variable its gate sets once done.
        let mut done = HashMap::new();
        // Variables a course holds, and triggers a slide holds.
        let (max_vars, max_needs) = (500, 60);
        let tr = |it, en| model::tr(locale, it, en);
        for (no, slide) in course["scenes"].as_array_mut().into_iter().flatten().flat_map(|sc| sc["slides"].as_array_mut()).flatten().enumerate() {
            // A quiz lesson's question only asks for an answer: its completion rule already gates Next.
            if slide["completionRule"].is_object() {
                continue;
            }
            let mut needs = requirements(slide, gating);
            let quiz = s(slide, "type") == "quiz";
            let media: Vec<&str> = needs.iter().filter_map(|n| n[0]["objectId"].as_str()).collect();
            let interaction = needs.iter().any(|n| matches!(n[0]["type"].as_str(), Some("layerStart" | "stateChange")));
            let mut shown = Vec::new();
            media_shown(arr(slide, "blocks"), &mut shown);
            arr(slide, "layers").iter().filter(|l| l["visible"] == true).for_each(|l| media_shown(arr(l, "blocks"), &mut shown));
            let has_video_here = shown.iter().any(|b| s(b, "type") == "video" && b["id"].as_str().is_some_and(|id| media.contains(&id)));
            has_video |= has_video_here;
            if needs.is_empty() {
                continue;
            }
            if needs.len() > max_needs || vars.len() + needs.len() + 2 > max_vars {
                let page = slide["name"].as_str().unwrap_or("").to_owned();
                notes.push(say(
                    locale,
                    format!("La pagina \"{page}\" ha troppe cose da completare per un solo blocco di Avanti: ne è richiesta solo la prima. Dividi la pagina in Rise e reimporta."),
                    format!("Page \"{page}\" has too many things to complete for one Next lock: only the first is required. Split the page in Rise and import again."),
                ));
                needs.truncate(1);
                if vars.len() + 1 > max_vars {
                    continue;
                }
            }
            // (done, lock, unlock) names, Italian or English.
            let what = match (quiz, interaction, has_video_here) {
                (true, ..) => [tr("domanda superata", "question passed"), tr("Blocca Avanti finché la domanda non è superata", "Lock Next until the question is passed"), tr("Sblocca Avanti con risposta corretta", "Unlock Next on a correct answer")],
                (_, true, _) => [tr("contenuti esplorati", "content explored"), tr("Blocca Avanti finché tutto non è stato aperto", "Lock Next until everything has been opened"), tr("Sblocca Avanti a contenuti esplorati", "Unlock Next once explored")],
                (.., true) => [tr("video guardato", "video watched"), tr("Blocca Avanti finché il video non finisce", "Lock Next until the video ends"), tr("Sblocca Avanti a fine video", "Unlock Next at the end of the video")],
                _ => [tr("audio ascoltato", "audio played"), tr("Blocca Avanti finché l'audio non finisce", "Lock Next until the audio ends"), tr("Sblocca Avanti a fine audio", "Unlock Next at the end of the audio")],
            };
            let (new_vars, triggers) = gate(locale, no + 1, what, needs);
            done.extend(slide["id"].as_str().map(str::to_owned).zip(new_vars[0]["id"].as_str().map(str::to_owned)));
            vars.extend(new_vars);
            gates += 1;
            match slide["triggers"].as_array_mut() {
                Some(t) => t.extend(triggers),
                None => slide["triggers"] = json!(triggers),
            }
            if quiz {
                slide["question"]["maxAttempts"] = json!(0); // Rise lets the learner try again
            }
        }
        if has_video {
            course["navigation"]["videoGuard"] = json!("always");
            notes.push(say(
                locale,
                "Protezione video: Avanti attende la durata completa del video su ogni dispositivo, anche se accelerato.".into(),
                "Video guard: Next waits for the full video length on every device, even if the video is sped up.".into(),
            ));
        }
        hold_jumps(locale, course, &done, &mut vars);
        course["variables"] = json!(vars);
        let n = count(locale, gates, SLIDES.0, SLIDES.1);
        notes.push(say(
            locale,
            format!("La navigazione Rise \"restricted\" è diventata lineare senza salti. Su {n} con video, audio, quiz o contenuti da aprire, Avanti resta bloccato finché tutto non è finito (con più elementi, tutti); una volta fatto, restano aperte. Le domande chiedono la risposta corretta solo se la chiedeva Rise (tentativi illimitati)."),
            format!("Rise \"restricted\" navigation became linear navigation without skipping. Next is locked on {n} with a video, audio, quiz or content to open until all of it is done; once done, a slide stays open. Questions ask for the correct answer only where Rise did (unlimited attempts)."),
        ));
    } else {
        notes.push(say(locale, "La navigazione Rise è libera: l'utente può andare a qualsiasi slide.".into(), "Rise navigation is free: the learner can go to any slide.".into()));
    }
    unmet(locale, gating, gated, notes, origin);
}

/// The "Continue" conditions the course does not enforce, one `origin` entry each.
fn unmet(locale: &str, gating: &Gating, gated: bool, notes: &mut Vec<String>, origin: &mut Vec<Value>) {
    let mut n = 0;
    for c in gating.conditions.iter().filter(|c| !gated || !c.block.held()) {
        n += 1;
        let kind = format!("{}/{}", c.block.ty, c.block.variant);
        let (effect, choice) = if gated {
            (
                say(locale, format!("Rise teneva chiuso \"Continua\" finché il blocco {kind} non era completato; qui la pagina si supera senza completarlo."), format!("Rise kept \"Continue\" closed until the {kind} block was completed; here the page can be left without completing it.")),
                say(locale, "In Studio aggiungi sulla pagina qualcosa che blocchi Avanti (una domanda valutata, per esempio), oppure lascia la pagina libera.".into(), "In Studio add something to the page that holds Next (a scored question, say), or leave the page open.".into()),
            )
        } else {
            (
                say(locale, format!("Rise teneva chiuso \"Continua\" finché il blocco {kind} non era completato anche con navigazione libera; il corso importato non ha blocchi."), format!("Rise kept \"Continue\" closed until the {kind} block was completed, even with free navigation; the imported course has no locks.")),
                say(locale, "Per avere il blocco: in Rise imposta la navigazione ristretta e reimporta, oppure aggiungilo in Studio.".into(), "To have the lock: set restricted navigation in Rise and import again, or add it in Studio.".into()),
            )
        };
        origin.push(json!({ "rule": "continue", "type": "rule/continue", "lesson": c.lesson, "block": c.block.no, "riseId": c.block.rise_id, "riseType": kind,
            "page": c.page, "applied": false, "effect": effect, "choice": choice }));
    }
    if n > 0 {
        notes.push(say(
            locale,
            format!("Condizioni di \"Continua\" di Rise non applicate: {n}. Il riepilogo dell'importazione dice dove."),
            format!("Rise \"Continue\" conditions not enforced: {n}. The import summary says where."),
        ));
    }
}

/// Rise's completion and reporting settings, as far as SCORMCraft has an equivalent.
///
/// A course tracked by completion never fails anyone in Rise: the pass mark is 0. A course
/// tracked by a quiz takes that quiz's pass mark. The completion percentage counts Rise
/// lessons, not slides: under linear navigation "the first k lessons" is "the slide after them".
#[allow(clippy::too_many_arguments)]
fn completion(data: &Value, locale: &str, course: &mut Value, notes: &mut Vec<String>, lessons: &[Option<usize>], cover: bool, exam: Option<&Exam>, origin: &mut Vec<Value>) {
    let settings = &data["course"]["exportSettings"];
    let reporting = Some(s(settings, "reporting")).filter(|r| !r.is_empty()).unwrap_or("passed-incomplete");
    let by_quiz = Some(s(settings, "quizId")).filter(|q| !q.is_empty());
    let excluded = lessons.iter().any(Option::is_none);

    let exam = exam.filter(|e| by_quiz.is_some() && !e.slides.is_empty());
    if let Some(exam) = exam {
        // Only the tracked quiz scores, as in Rise.
        for slide in course["scenes"].as_array_mut().into_iter().flatten().flat_map(|sc| sc["slides"].as_array_mut()).flatten() {
            if slide["type"] == "quiz" && !exam.slides.contains(s(slide, "id")) {
                slide["question"]["points"] = json!(0);
            }
        }
    }
    // "completed-incomplete" never says passed: knowledge-check mode tells the LMS "completed".
    let graded = match by_quiz {
        Some(_) => exam.is_none() || reporting != "completed-incomplete",
        None => !reporting.starts_with("completed"),
    };
    let pass = by_quiz.map_or(0.0, |id| {
        let quiz = arr(&data["course"], "lessons").iter().find(|l| s(l, "id") == id);
        quiz.and_then(|q| q["settings"]["passingScore"].as_f64()).unwrap_or(80.0).clamp(0.0, 100.0)
    });
    let scoring = if graded { "graded" } else { "knowledge-check" };
    course["scoring"] = json!({ "mode": scoring, "passingScore": pass });
    let free = course["navigation"]["mode"] == "free";
    let approximate_quiz = by_quiz.is_some() && (free || reporting == "completed-failed" || !exam.is_some_and(|e| e.whole && e.last));
    let (effect, choice) = match by_quiz {
        Some(_) if exam.is_some() => (
            say(locale, format!("Rise registrava il corso in base a un quiz finale con soglia {pass}%: contano solo le sue domande. Il corso si completa a tutte le pagine viste{}.", if reporting.ends_with("incomplete") { " e quiz superato; sotto soglia resta \"incompleto\"" } else { "; sotto soglia arriva \"non superato\"" }), format!("Rise tracked the course by a final quiz with a {pass}% pass mark: only its questions score. The course completes once every page is viewed{}.", if reporting.ends_with("incomplete") { " and the quiz passed; below the mark it stays \"incomplete\"" } else { "; below the mark it reports \"failed\"" })),
            say(locale, "La soglia si cambia in Proprietà > Corso > Punteggio minimo (se c'è la regola \"punteggio almeno\", cambiala insieme).".into(), "Change the mark in Properties > Course > Passing score (change the \"score at least\" rule with it, if there is one).".into()),
        ),
        Some(_) => (
            say(locale, format!("Rise registrava il corso in base a un quiz finale con soglia {pass}%. La soglia è impostata, ma la lezione quiz non è importata: il punteggio viene dalle sole domande presenti."), format!("Rise tracked the course by a final quiz with a {pass}% pass mark. The mark is set, but the quiz lesson is not imported: the score comes from the questions present.")),
            say(locale, "Aggiungi le domande del quiz finale (Studio) e controlla la soglia in Proprietà > Corso > Punteggio minimo.".into(), "Add the final quiz questions (Studio) and check the pass mark in Properties > Course > Passing score.".into()),
        ),
        None => (
            if graded {
                say(locale, "Rise registrava solo il completamento: all'LMS arriva \"superato\" a corso completato, qualunque sia il punteggio delle domande (che viene comunque inviato). Senza domande arriva \"completato\".".into(), "Rise tracked completion only: the LMS is told \"passed\" once the course is complete, whatever the score (which is still sent). Without questions it is told \"completed\".".into())
            } else {
                say(locale, "Rise registrava solo il completamento: all'LMS arriva \"completato\", mai \"superato\" o \"non superato\".".into(), "Rise tracked completion only: the LMS is told \"completed\", never \"passed\" or \"failed\".".into())
            },
            say(locale, "Per chiedere un punteggio minimo: Proprietà > Corso > Punteggio minimo.".into(), "To require a score: Properties > Course > Passing score.".into()),
        ),
    };
    notes.push(effect.clone());
    origin.push(json!({ "rule": "tracking", "type": "rule/tracking", "applied": true, "approximate": approximate_quiz, "mode": if by_quiz.is_some() { "quiz" } else { "course" },
        "reporting": reporting, "scoringMode": scoring, "passingScore": pass, "effect": effect, "choice": choice }));

    let found = settings["completionPercentage"].as_f64();
    let percent = found.unwrap_or(100.0).clamp(0.0, 100.0);
    let total = lessons.len().max(1);
    // Rise rounds the share of completed lessons to a whole percent.
    let needed = if by_quiz.is_some() { total } else { (1..total).find(|k| (*k as f64 * 100.0 / total as f64).round() >= percent).unwrap_or(total) };
    let linear = !free;
    let cover = usize::from(cover);
    let mut approximate = found.is_none() || approximate_quiz || excluded;
    let mut rule = json!({ "type": "allSlides" });
    if needed < total {
        let imported: Vec<usize> = lessons.iter().flatten().copied().collect();
        if linear {
            // Only reachable if there is a slide after those lessons to arrive on.
            let after: usize = lessons[needed..].iter().flatten().sum();
            approximate = lessons[..needed].iter().any(Option::is_none) || after == 0;
            if after > 0 {
                let before: usize = lessons[..needed].iter().flatten().sum();
                rule = json!({ "type": "slidesVisited", "minimum": cover + before + 1 });
            }
        } else if needed < imported.len() {
            // Lessons in any order cannot be counted: never fewer slides than the longest lessons hold.
            let mut sizes = imported;
            sizes.sort_unstable_by(|a, b| b.cmp(a));
            rule = json!({ "type": "slidesVisited", "minimum": cover + sizes[..needed].iter().sum::<usize>() });
            approximate = true;
        } else {
            approximate = true;
        }
    }
    let mut all = vec![rule.clone()];
    if exam.is_some() && reporting.ends_with("incomplete") {
        all.push(json!({ "type": "scoreAtLeast", "minimum": pass }));
    }
    let passed = all.len() > 1;
    course["completion"] = json!({ "courseRules": all, "logicOperator": "all" });
    let applied = match rule["minimum"].as_u64() {
        Some(n) => say(locale, format!("il corso si completa alla {n}a slide vista"), format!("the course completes when {n} slides have been viewed")),
        None => say(locale, "il corso si completa quando tutte le slide sono completate".into(), "the course completes when every slide is completed".into()),
    };
    let applied = if passed { applied + &say(locale, " e il quiz è superato".into(), " and the quiz is passed".into()) } else { applied };
    let was = match found {
        Some(_) => say(locale, format!("Rise completa il corso al {percent}% delle lezioni ({needed} su {total})"), format!("Rise completes the course at {percent}% of the lessons ({needed} of {total})")),
        None => say(locale, "Percentuale di completamento Rise non trovata".into(), "Rise completion percentage not found".into()),
    };
    let how = if approximate { say(locale, " (approssimazione)".into(), " (approximation)".into()) } else { String::new() };
    let effect = format!("{was}: {applied}{how}.");
    notes.push(effect.clone());
    origin.push(json!({ "rule": "completion", "type": "rule/completion", "applied": true, "approximate": approximate, "percentage": percent, "lessons": total,
        "lessonsRequired": needed, "courseRule": rule, "effect": effect,
        "choice": say(locale, "Si cambia in Proprietà > Corso > Completamento; aggiungendo o togliendo pagine, ricontrolla il numero.".into(), "Change it in Properties > Course > Completion; after adding or removing pages, check the number again.".into()) }));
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
        let mut lesson = Lesson::new(cx, from, String::new());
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
                // Tabs as Rise draws them: a bar of grey boxes, the shown one white with the accent
                // as its text and a line on top. Close and Submit are solid, a point's marker a round
                // white-rimmed dot, a card's flip button see-through over the card.
                Some("button") => {
                    let name = b["name"].as_str().unwrap_or("").to_owned();
                    let tab = model::is_tab_name(locale, &name);
                    let pale = tab && name.starts_with(model::idle_tab_prefix(locale));
                    let flip = name.starts_with(model::flip_prefix(locale));
                    b["fill"] = if flip { "transparent" } else if pale { "#f4f4f4" } else if tab { "#ffffff" } else { &self.color }.into();
                    if tab || flip {
                        b["style"]["color"] = if pale { "#333333" } else { &self.color }.into();
                    }
                    let shadow = serde_json::json!({ "offsetX": 0, "offsetY": 2, "blur": 8, "spread": 0, "color": "rgba(0,0,0,0.18)", "inset": false });
                    if tab {
                        b["border"] = serde_json::json!({ "width": 1, "color": "#dddddd", "style": "solid", "radius": 0 });
                        if !pale {
                            b["shadow"] = serde_json::json!({ "offsetX": 0, "offsetY": 4, "blur": 0, "spread": 0, "color": self.color, "inset": true });
                        }
                    } else if name.starts_with(model::close_prefix(locale)) {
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

    /// Theme, fonts and title/media styling on the built lessons.
    fn apply(&self, locale: &str, course: &mut Value) {
        let white = "#ffffff";
        course["theme"] = serde_json::json!({
            "id": "rise-import", "name": "Rise",
            "colors": { "primary": self.color, "accent": self.color, "secondary": mix(&self.color, "#000000", 0.35), "background": white, "surface": mix(&self.color, white, 0.93), "text": "#333333", "textLight": "#666666" },
            "fonts": { "heading": self.heading, "body": self.body },
        });
        course["fonts"] = Value::Object(self.fonts.clone());
        for scene in course["scenes"].as_array_mut().into_iter().flatten() {
            for slide in scene["slides"].as_array_mut().into_iter().flatten() {
                // Only a slide of text on a picture has its own background here: its text is white.
                let on_picture = slide.get("backgroundStack").is_some();
                if let Some(blocks) = slide.get_mut("blocks").and_then(Value::as_array_mut) {
                    self.style(locale, blocks);
                    if on_picture {
                        whiten(blocks);
                    }
                }
                for layer in slide.get_mut("layers").and_then(Value::as_array_mut).into_iter().flatten() {
                    if let Some(blocks) = layer.get_mut("blocks").and_then(Value::as_array_mut) {
                        self.style(locale, blocks);
                    }
                }
            }
        }
    }

    /// Rise's opening page as a scene of its own, before the lessons: the cover picture with the
    /// course title and the start button, then the logo, the description and the lesson list. One
    /// page that scrolls, and reflows on a phone. Its scene id starts with `presentation-`.
    fn present(&self, cx: &mut Ctx, from: &str, data: &Value, course: &mut Value, title: &str, toc: &[(String, Option<String>)]) {
        let locale = cx.locale.clone();
        let corner = |w: f64, h: f64| (Position { x: 0.0, y: 0.0 }, Size { width: w, height: h });
        let hug = |min_height: Option<f64>| Some(FlowItem { height: Some(Sizing::Hug), min_height, ..Default::default() });
        let stage = |children: Vec<Block>, w: f64, h: f64, gap: f64, space: Option<Sides>| {
            let (pos, size) = corner(w, h);
            let mut b = model::column(children, pos, size);
            if let BlockKind::Container { gap: g, padding_sides, justify, .. } = &mut b.kind {
                (*g, *padding_sides, *justify) = (Some(gap), space, Some(FlowJustify::Center));
            }
            b.base.flow = hug(None);
            b
        };
        let white = Color::hex("#ffffff");

        let mut heading = model::centered(model::title_block(&locale, title));
        heading.base.size = Size { width: 1000.0, height: 160.0 };
        if let BlockKind::Text { style, .. } = &mut heading.kind {
            (style.font_size, style.color, style.font_family) = (56.0, white.clone(), "var(--pd-font-heading)".into());
        }
        heading.base.flow = hug(None);
        let label = Some(s(&data["labelSet"]["labels"], "courseStart").trim()).filter(|l| !l.is_empty()).unwrap_or(model::tr(&locale, "Inizia il corso", "Start course"));
        let next = ButtonAction { kind: ButtonActionType::NextSlide, target: None };
        let mut start = model::button(&locale, label, model::tr(&locale, "Inizia il corso", "Start course"), Some(next), corner(300.0, 56.0));
        start.base.fill = Some(white.clone());
        start.base.border = Some(Border { width: 1.0, color: white.clone(), style: Default::default(), radius: 999.0, radii: None });
        if let BlockKind::Button { style: Some(style), .. } = &mut start.kind {
            style.color = Color::hex("#111111");
        }
        let mut veil = stage(vec![heading, start], model::STAGE_W, 500.0, 32.0, Some(Sides { top: 40.0, right: 40.0, bottom: 40.0, left: 40.0 }));
        let alpha = if self.cover.is_some() { self.alpha / 100.0 } else { 0.0 };
        // Black, as Rise veils the picture; no veil on the plain band.
        veil.base.fill = Color::try_from(format!("#000000{:02x}", (alpha * 255.0).round() as u8).as_str()).ok();
        veil.base.flow = hug(Some(500.0));
        let mut hero = stage(vec![veil], model::STAGE_W, 500.0, 0.0, None);
        hero.base.background = Some(match &self.cover {
            Some(src) => Fill::Image { src: src.clone(), fit: ImageFit::Cover, position: "center".into() },
            None => Fill::Solid { color: Color::try_from(self.color.as_str()).unwrap_or_else(|_| Color::hex("#0066cc")) },
        });

        let mut body = Vec::new();
        if let Some(mut logo) = self.logo.as_ref().and_then(|(src, w, h)| model::image_block(&locale, src, "Logo", 0.0, *w, *h)) {
            logo.base.position.x = 0.0;
            body.push(logo);
        }
        let mut lesson = Lesson::new(cx, from, String::new());
        lesson.text(s(&data["course"], "description"));
        let about = std::mem::take(&mut lesson.cur);
        let mut about = html::place(&locale, about, 0.0, f64::INFINITY).unwrap_or_default();
        html::hug(&mut about, false);
        for b in &mut about {
            b.base.position.x = 0.0;
            b.base.size.width = PRESENTATION_W;
        }
        body.extend(about);
        // shortcut: rows jump to their lesson only under free navigation; Rise unlocks them one by one when restricted.
        let free = course["navigation"]["mode"] == "free";
        let mut first = true;
        for (name, slide) in toc {
            let row = corner(PRESENTATION_W, 56.0);
            let action = match slide {
                // The first lesson is simply the next page.
                Some(_) if first => Some(ButtonAction { kind: ButtonActionType::NextSlide, target: None }),
                Some(id) if free => Some(ButtonAction { kind: ButtonActionType::GoToSlide, target: Some(id.clone()) }),
                _ => None,
            };
            first &= slide.is_none();
            let mut b = match action {
                Some(action) => {
                    let mut b = model::button(&locale, name, &model::clip(&format!("{}: {name}", model::tr(&locale, "Lezione", "Lesson")), 255), Some(action), row);
                    b.base.fill = Some(white.clone());
                    b.base.border = Some(Border { width: 1.0, color: Color::hex("#dddddd"), style: Default::default(), radius: 8.0, radii: None });
                    if let BlockKind::Button { style: Some(style), .. } = &mut b.kind {
                        (style.color, style.text_align, style.font_family) = (Color::hex("#333333"), TextAlign::Left, "var(--pd-font-heading)".into());
                        style.inset = Some(Sides { top: 10.0, right: GAP, bottom: 10.0, left: GAP });
                    }
                    b.base.flow = Some(FlowItem { min_height: Some(56.0), ..Default::default() });
                    b
                }
                // A section heading, or a lesson not open yet.
                None => {
                    let mut b = model::body_block(&locale, &format!("<p><strong>{}</strong></p>", model::escape(name)), 0.0, 56.0);
                    b.base.flow = hug(None);
                    b
                }
            };
            b.base.position.x = 0.0;
            b.base.size.width = PRESENTATION_W;
            body.push(b);
        }
        for b in &mut body {
            if let BlockKind::Text { style, .. } = &mut b.kind {
                style.font_family = "var(--pd-font-body)".into();
            }
        }
        let mut body = stage(body, PRESENTATION_W + 48.0, 220.0, GAP, Some(Sides { top: 24.0, right: 24.0, bottom: 48.0, left: 24.0 }));
        if let BlockKind::Container { align, .. } = &mut body.kind {
            *align = Some(FlowAlign::Start);
        }

        let (pos, size) = corner(model::STAGE_W, model::STAGE_H);
        let mut page = model::page(vec![model::scrolled(vec![hero, body], pos, size)]);
        if let BlockKind::Container { padding_sides, .. } = &mut page.kind {
            *padding_sides = None;
        }
        let name = model::tr(&locale, "Presentazione", "Presentation");
        let mut scene = model::scene(name, vec![model::content_slide(title, &[page], None)]);
        scene["id"] = model::new_id("presentation").into();
        if let Some(scenes) = course["scenes"].as_array_mut() {
            scenes.insert(0, scene);
        }
        if self.cover.is_none() {
            cx.notes.push(say(&locale, "Il corso non ha un'immagine di copertina: la pagina di presentazione ha una fascia a tinta unita.".into(), "The course has no cover picture: the presentation page opens with a plain band of the main colour.".into()));
        }
    }
}

fn whiten(blocks: &mut [Value]) {
    for b in blocks {
        if b["type"] == "text" {
            b["style"]["color"] = "#ffffff".into();
        }
        for key in ["children", "innerBlocks"] {
            if let Some(children) = b.get_mut(key).and_then(Value::as_array_mut) {
                whiten(children);
            }
        }
    }
}

/// The WCAG contrast of white text on the colour `#rrggbb`.
fn white_contrast(color: &str) -> f64 {
    let lin = |i: usize| {
        let v = f64::from(u8::from_str_radix(&color[1 + 2 * i..3 + 2 * i], 16).unwrap_or(0)) / 255.0;
        if v <= 0.03928 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
    };
    1.05 / (0.2126 * lin(0) + 0.7152 * lin(1) + 0.0722 * lin(2) + 0.05)
}

/// The veil Rise lays over a picture behind white text (`opacity`, `opacityColor`), made
/// dense enough for the text to read (4.5:1) even where the picture is white. A colour
/// too light for that at any density gives way to black.
fn veil(settings: &Value) -> (String, f64) {
    let color = Some(s(settings, "opacityColor")).filter(|c| c.len() == 7 && c.starts_with('#') && c[1..].chars().all(|d| d.is_ascii_hexdigit()));
    let color = color.filter(|c| white_contrast(&mix("#ffffff", c, 0.85)) >= 4.5).unwrap_or("#000000");
    // Rise's own default is 0.6.
    let mut alpha = settings["opacity"].as_f64().filter(|a| *a > 0.0).unwrap_or(0.6).min(1.0);
    while alpha < 0.85 && white_contrast(&mix("#ffffff", color, alpha)) < 4.5 {
        alpha = (alpha + 0.05).min(0.85);
    }
    (color.to_owned(), (alpha * 100.0).round() / 100.0)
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
    /// The block just read was a lone heading that stayed in the body, its slide having a title already.
    demoted: Option<(String, bool)>,
    /// Text was read from keys `item` does not know, for the block being read.
    extra: bool,
    /// Rise block kind to how many were seen and whether anything was kept.
    unmapped: BTreeMap<String, (usize, bool)>,
    /// Content slides closed so far, for their names.
    n: usize,
    /// The block being read, counted from 1, for notes.
    block_no: usize,
    /// Where each Rise block went (see `Imported::origin`).
    origin: Vec<Value>,
    /// The lesson's number in the course, from 1.
    lesson_no: usize,
    /// What a "Continue" asks when it doesn't say: the course theme's choice.
    default_continue: String,
    /// The lesson's blocks so far, as its "Continue" dividers see them.
    above: Vec<Above>,
    gating: Gating,
}

impl<'c, 'a> Lesson<'c, 'a> {
    fn new(cx: &'c mut Ctx<'a>, from: &'c str, title: String) -> Self {
        Lesson { cx, from, title, slides: Vec::new(), cur: Vec::new(), cur_title: None, title_center: false, demoted: None, extra: false, unmapped: BTreeMap::new(), n: 0, block_no: 0, origin: Vec::new(), lesson_no: 0, default_continue: String::new(), above: Vec::new(), gating: Gating::default() }
    }

    /// Close the slide being built.
    fn flush(&mut self) {
        if self.cur.is_empty() && self.cur_title.is_none() {
            return;
        }
        self.n += 1;
        let pieces = std::mem::take(&mut self.cur);
        // Only a heading Rise shows heads a slide: its own, or the lesson's on the first one.
        let heading = self.cur_title.take();
        let titled = heading.is_some() || self.n == 1;
        let name = heading.unwrap_or_else(|| {
            // For the menu, a slide without one is named by its first words (a video's caption).
            let words = pieces.iter().find_map(|p| if let Piece::Text { html, .. } = p { Some(shorten(&plain(html), 60)) } else { None });
            words.filter(|w| self.n > 1 && !w.is_empty()).unwrap_or_else(|| self.title.clone())
        });
        // A slide that is only a title (a closing heading) is centred too.
        let center = std::mem::take(&mut self.title_center) || pieces.is_empty();
        let mut slides = html::layout(&self.cx.locale, &name, pieces, html::Layout::Page { titled });
        if center && titled {
            if let Some(first) = slides.first_mut() {
                first["blocks"][0]["children"][0]["style"]["textAlign"] = "center".into();
            }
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
                "Captions" => "file dei sottotitoli",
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
                let captions = self.captions(m);
                self.cur.push(Piece::Media { kind, src, captions });
                got = true;
                if let Some(above) = self.above.last_mut() {
                    above.media = true;
                }
            }
        }
        got
    }

    /// The subtitle files of a video or audio, by language. Only WebVTT plays in a browser.
    fn captions(&mut self, media: &Value) -> Option<BTreeMap<LocaleKey, CaptionSrc>> {
        let mut out = BTreeMap::new();
        for c in arr(media, "captions") {
            let key = s(c, "key");
            if !key.to_ascii_lowercase().ends_with(".vtt") {
                let (lesson, loc, shown) = (model::clip(&self.title, 60), self.cx.locale.clone(), model::clip(key, 80));
                self.cx.notes.push(say(&loc, format!("Sottotitoli \"{shown}\" in \"{lesson}\" non importati: serve un file WebVTT (.vtt)."), format!("Subtitles \"{shown}\" in \"{lesson}\" were not imported: a WebVTT (.vtt) file is needed.")));
                continue;
            }
            let lang = LocaleKey::try_from(s(c, "code")).or_else(|_| LocaleKey::try_from(self.cx.locale.as_str()));
            let src = self.asset(key, "Captions", Kind::Other).and_then(|p| CaptionSrc::try_from(p.as_str()).ok());
            if let (Ok(lang), Some(src)) = (lang, src) {
                out.insert(lang, src);
            }
        }
        (!out.is_empty()).then_some(out)
    }

    /// A file attached to the lesson (a PDF...): kept as a course file with a "Download" button.
    /// Only the kinds the asset store takes (PDF, pictures, video, audio) are kept; any other is named in the notes.
    fn attachment(&mut self, a: &Value) -> bool {
        let key = s(a, "key");
        let name = [s(a, "originalUrl"), key].into_iter().map(|n| n.rsplit('/').next().unwrap_or("")).find(|n| !n.is_empty()).unwrap_or("file").to_owned();
        let mime = crate::assets::mime_for(key);
        let (loc, lesson) = (self.cx.locale.clone(), model::clip(&self.title, 60));
        let shown = model::clip(&name, 80);
        // An SVG opened as a page of its own runs its scripts on the LMS's domain: not offered as a file.
        if mime == "image/svg+xml" || mime != "application/pdf" && !["image/", "video/", "audio/"].iter().any(|p| mime.starts_with(p)) {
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
            let free = self.cur_title.is_none() || !self.cur.is_empty();
            if let Some((head, rest)) = split_heading(h.1).filter(|_| promote && free && text.chars().count() > MAX_TITLE_CHARS) {
                self.flush();
                self.cur_title = Some(plain(head));
                self.title_center = html::centered(head);
                got |= self.text(rest);
            } else if promote && text.chars().count() <= MAX_TITLE_CHARS && free {
                // A new title closes the slide before it, so it does not end up in that slide's body.
                self.flush();
                self.cur_title = Some(text);
                self.title_center = html::centered(h.1);
                got = true;
            } else if h.0 == "title" {
                got |= self.text(&format!("<p><strong>{}</strong></p>", model::escape(&text)));
            } else {
                let kept = self.text(h.1);
                if kept && promote && text.chars().count() <= MAX_TITLE_CHARS && plain(s(it, "paragraph")).is_empty() {
                    self.demoted = Some((text, html::centered(h.1)));
                }
                got |= kept;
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

    /// One `origin` entry for the block being read. `slide` and `items` pair Rise ids with
    /// course ids; both are empty for blocks that are not a slide of their own.
    fn record(&mut self, b: &Value, outcome: &str, slide: Option<&Value>, items: Vec<Value>) {
        let kind = match s(b, "variant") {
            "" => s(b, "type").to_owned(),
            v => format!("{}/{v}", s(b, "type")),
        };
        let mut o = json!({ "block": self.block_no, "riseId": s(b, "id"), "type": kind, "outcome": outcome });
        if let Some(slide) = slide {
            o["slide"] = slide["id"].clone();
            o["items"] = json!(items);
        }
        self.origin.push(o);
    }

    /// The `origin` entry of a block that became one slide with a layer per item.
    fn record_layers(&mut self, b: &Value, items: &[&Value], slide: &Value) {
        let pairs = items.iter().zip(slide["layers"].as_array().into_iter().flatten()).map(|(it, l)| json!({ "riseId": s(it, "id"), "id": l["id"] })).collect();
        self.record(b, "slide", Some(slide), pairs);
    }

    /// The slide just built holds the block's whole interaction.
    fn interaction(&mut self) {
        let id = self.slides.last().and_then(|sl| sl["id"].as_str()).map(str::to_owned);
        if let Some(above) = self.above.last_mut() {
            above.interaction = id;
        }
    }

    /// A "Continue" divider: note what it asks to be completed before going on.
    fn condition(&mut self, divider: &Value) {
        let kind = divider["items"][0]["type"].as_str().unwrap_or(&self.default_continue);
        let from = match kind {
            "" => return,
            "completeAll" => 0,
            // "completeBlock" and anything newer: the block right above.
            _ => self.above.len().saturating_sub(1),
        };
        let page = self.slides.last().and_then(|sl| sl["id"].as_str()).map(str::to_owned);
        for block in self.above[from..].iter().filter(|a| a.trackable()) {
            if let Some(slide) = &block.interaction {
                self.gating.explore.insert(slide.clone());
            }
            if !self.gating.conditions.iter().any(|c| c.block.no == block.no) {
                self.gating.conditions.push(Condition { lesson: self.lesson_no, block: block.clone(), page: page.clone() });
            }
        }
    }

    fn block(&mut self, b: &Value) {
        let (ty, variant) = (s(b, "type"), s(b, "variant"));
        let items = arr(b, "items");
        self.extra = false;
        if (ty, variant) == ("divider", "continue") {
            self.flush();
            return self.condition(b);
        }
        self.above.push(Above { no: self.block_no, rise_id: s(b, "id").to_owned(), ty: ty.to_owned(), variant: variant.to_owned(), quiz: !items.is_empty(), ..Default::default() });
        // The last heading before an interaction is its title, not the foot of the slide before.
        if let Some((title, center)) = self.demoted.take().filter(|_| matches!(ty, "interactive" | "gallery")) {
            self.cur.pop();
            self.flush();
            (self.cur_title, self.title_center) = (Some(title), center);
        }
        match (ty, variant) {
            ("divider", _) => return,
            ("knowledgeCheck", _) => return items.iter().for_each(|it| self.knowledge(b, it)),
            _ if s(b, "family") == "buttons" => return self.buttons(b),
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
        } else if self.overlay(b) || self.aside(b) {
            return;
        } else if self.labeled(b) || self.tabs(b) {
            // A timeline only has to be looked at, in Rise.
            if variant != "timeline" {
                self.interaction();
            }
            return;
        } else {
            let promote = ty == "text" && matches!(variant, "heading" | "subheading" | "heading paragraph");
            items.iter().enumerate().fold(false, |got, (i, it)| self.item(it, promote && i == 0) | got)
        };
        let simplified = !got || self.extra || !matches!(ty, "text" | "multimedia" | "list" | "quote" | "image");
        let outcome = match (got, simplified) {
            (false, _) => "lost",
            (true, true) => "partial",
            (true, false) => "converted",
        };
        self.record(b, outcome, None, Vec::new());
        if simplified {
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

    /// The front and the back of a card, each as an item: its title and text (Rise's untouched
    /// default texts left out) and its media. A front with neither is "Card N".
    fn card(&self, it: &Value, n: usize) -> [Value; 2] {
        let face = |v: &Value| {
            let v = if v.is_string() { json!({ "description": v }) } else { v.clone() };
            let written = |key: &str| Some(s(&v, key)).filter(|h| !plain(h).is_empty() && !is_card_placeholder(&plain(h)));
            let mut body = String::new();
            if let Some(title) = written("title").or_else(|| written("heading")) {
                body = format!("<p><strong>{}</strong></p>", model::escape(&plain(title)));
            }
            body.push_str(written("description").or_else(|| written("paragraph")).unwrap_or_default());
            json!({ "description": body, "media": v["media"] })
        };
        let [mut front, back] = [face(&it["front"]), face(&it["back"])];
        let has_media = front["media"].as_object().is_some_and(|m| m.contains_key("video") || m.contains_key("audio") || m.get("image").is_some_and(|i| s(i, "sourcedFrom") != "DEFAULT"));
        if !has_media && s(&front, "description").is_empty() {
            front["description"] = format!("<p><strong>{} {n}</strong></p>", model::tr(&self.cx.locale, "Carta", "Card")).into();
        }
        [front, back]
    }

    /// Flashcards of 2 to 8 cards become one slide of cards side by side that flip on a click.
    /// `false` (nothing changed) when a face holds too much.
    fn cards(&mut self, b: &Value, items: &[&Value]) -> bool {
        let (prior, notes) = (std::mem::take(&mut self.cur), self.cx.notes.len());
        let (loc, lesson) = (self.cx.locale.clone(), model::clip(&self.title, 60));
        let mut cards = Vec::new();
        for (i, it) in items.iter().enumerate() {
            let faces = self.card(it, i + 1).map(|face| {
                self.item(&face, false);
                let mut pieces = std::mem::take(&mut self.cur);
                // The picture sits above the words.
                pieces.sort_by_key(|p| matches!(p, Piece::Text { .. }));
                let mut blocks = html::place(&loc, pieces, 0.0, html::MAX_SCROLL_H)?;
                html::hug(&mut blocks, false);
                Some(blocks)
            });
            let [Some(front), Some(back)] = faces else { break };
            cards.push(model::Card { front, back });
        }
        let name = if prior.is_empty() { self.cur_title.clone() } else { None };
        let title = name.clone().unwrap_or_else(|| self.title.clone());
        let complete = cards.len() == items.len();
        self.cur = prior;
        if !complete {
            self.cx.notes.truncate(notes);
            return false;
        }
        let (slide, ids) = model::cards_slide(&loc, &title, &title, cards);
        let pairs = items.iter().zip(ids).map(|(it, id)| json!({ "riseId": s(it, "id"), "id": id })).collect();
        self.record(b, "slide", Some(&slide), pairs);
        self.push_interactive(slide, name.is_some());
        let variant = format!("{}/{}", s(b, "type"), s(b, "variant"));
        self.cx.notes.push(say(
            &loc,
            format!("Il blocco Rise \"{variant}\" in \"{lesson}\" è diventato una slide con le carte affiancate: ogni carta si gira con un clic e mostra il retro."),
            format!("Rise block \"{variant}\" in \"{lesson}\" became a slide of cards side by side: each card flips on a click to show its back."),
        ));
        true
    }

    /// A picture with text over it ("text overlay") becomes one slide: the picture behind,
    /// its veil, and the text on top. `false` (nothing changed) for any other block, or
    /// without a picture or a text.
    fn overlay(&mut self, b: &Value) -> bool {
        let items = arr(b, "items");
        if (s(b, "type"), s(b, "variant")) != ("image", "text overlay") || items.len() != 1 {
            return false;
        }
        let image = &items[0]["media"]["image"];
        if !image.is_object() || s(image, "sourcedFrom") == "DEFAULT" {
            return false;
        }
        let (prior, notes) = (std::mem::take(&mut self.cur), self.cx.notes.len());
        let loc = self.cx.locale.clone();
        let mut item = items[0].clone();
        if let Some(media) = item["media"].as_object_mut() {
            media.remove("image");
        }
        self.item(&item, false);
        let pieces = std::mem::take(&mut self.cur);
        let written = pieces.iter().any(|p| matches!(p, Piece::Text { .. }));
        let blocks = written.then(|| html::place(&loc, pieces, model::BODY_Y, model::BODY_Y + html::MAX_SCROLL_H)).flatten();
        let src = blocks.is_some().then(|| self.asset(image_key(image), "Image", Kind::Image)).flatten();
        self.cur = prior;
        let Some((mut blocks, src)) = blocks.zip(src) else {
            self.cx.notes.truncate(notes);
            return false;
        };
        html::hug(&mut blocks, false);
        let name = if self.cur.is_empty() { self.cur_title.clone() } else { None };
        let title = name.clone().unwrap_or_else(|| self.title.clone());
        let (color, alpha) = veil(&b["settings"]);
        let slide = model::picture_slide(&loc, &title, name.as_deref(), blocks, &src, &color, alpha);
        self.record(b, "slide", Some(&slide), Vec::new());
        self.push_interactive(slide, name.is_some());
        true
    }

    /// A picture with its text at one side ("text aside") stays one piece: side by side on the
    /// slide, one under the other on a phone. `false` (nothing changed) for any other block.
    fn aside(&mut self, b: &Value) -> bool {
        let items = arr(b, "items");
        if (s(b, "type"), s(b, "variant")) != ("image", "text aside") || items.len() != 1 {
            return false;
        }
        let image = &items[0]["media"]["image"];
        let start = self.cur.len();
        if !self.item(&items[0], false) {
            return false;
        }
        let dims = &image["dimensions"];
        let aspect = dims["originalWidth"].as_f64().zip(dims["originalHeight"].as_f64()).filter(|(w, h)| *w > 0.0 && *h > 0.0).map_or(16.0 / 9.0, |(w, h)| w / h);
        // Too long for one slide (or no picture): the pieces go one after the other, as any block's.
        match html::beside(self.cur.split_off(start), aspect, s(image, "align") != "right") {
            Ok(row) => self.cur.push(row),
            Err(pieces) => self.cur.extend(pieces),
        }
        self.record(b, "converted", None, Vec::new());
        true
    }

    /// An accordion, tabs or flashcards block of 2 to 8 items becomes one slide: a button per item
    /// and a layer per item that its button shows. `false` (nothing changed) when it does not fit
    /// that shape; the caller then keeps the items as titled text.
    fn tabs(&mut self, b: &Value) -> bool {
        let (ty, variant) = (s(b, "type"), s(b, "variant"));
        let mut items: Vec<&Value> = arr(b, "items").iter().filter(|it| it["isHidden"].as_bool() != Some(true)).collect();
        // Rise shows a process summary after the steps, wherever it sits in the list.
        if variant == "process" {
            items.sort_by_key(|it| s(it, "type") == "summary");
        }
        let cards = !items.is_empty() && items.iter().all(|it| it.get("front").is_some() && it.get("back").is_some());
        let (process, gallery) = (variant == "process", ty == "gallery" && variant == "carousel");
        let known = ty == "interactive" && (cards || matches!(variant, "accordion" | "tabs" | "labeledgraphic" | "timeline" | "process"));
        if !(known || gallery) || !(2..=8).contains(&items.len()) {
            return false;
        }
        if cards {
            return self.cards(b, &items);
        }
        let (loc, mut step) = (self.cx.locale.clone(), 0);
        let mut entries: Vec<(String, Value)> = Vec::new();
        for (i, it) in items.iter().enumerate() {
            entries.push(if gallery {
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
        let (accordion, plain_tabs) = (variant == "accordion", variant == "tabs");
        let content_y = if accordion { model::BODY_Y } else { model::tab_content_y(&labels) };
        let (prior, notes) = (std::mem::take(&mut self.cur), self.cx.notes.len());
        let mut tabs = Vec::new();
        for (label, mut it) in entries {
            // Rise shows an item's title once, on its tab or header: not again above the content.
            if accordion || (plain_tabs && label.trim().chars().count() <= model::TAB_LABEL_MAX) {
                if let Some(item) = it.as_object_mut() {
                    item.remove("title");
                }
            }
            self.item(&it, false);
            let pieces = std::mem::take(&mut self.cur);
            // Text past the room scrolls inside its layer; only a huge one is given up.
            let blocks = (!label.is_empty()).then(|| {
                if !accordion {
                    return html::place_or_scroll(&self.cx.locale, pieces, content_y, model::BODY_END, plain_tabs);
                }
                // An accordion's content scrolls together with its headers (see `tabs_slide`).
                let wide = pieces.iter().any(|p| matches!(p, Piece::Text { .. }));
                let mut blocks = html::place(&self.cx.locale, pieces, content_y, content_y + html::MAX_SCROLL_H)?;
                html::hug(&mut blocks, wide);
                Some(blocks)
            });
            match blocks.flatten() {
                Some(blocks) => tabs.push(model::Tab { label, blocks }),
                None => break,
            }
        }
        // The slide's title: the heading just before the block, when nothing else is waiting.
        let name = if prior.is_empty() { self.cur_title.clone() } else { None };
        let title = name.clone().unwrap_or_else(|| self.title.clone());
        let built = (tabs.len() == items.len()).then(|| model::tabs_slide(&self.cx.locale, &title, &title, tabs, accordion));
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
        self.record_layers(b, &items, &slide);
        self.push_interactive(slide, name.is_some());
        let (it, en) = if process {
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
            (self.cur_title, self.title_center) = (None, false);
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
            let Some(mut blocks) = html::place(&loc, pieces, model::BODY_Y, model::BODY_Y + html::MAX_SCROLL_H) else { break };
            html::hug(&mut blocks, false);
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
        self.record_layers(b, &items.iter().collect::<Vec<_>>(), &slide);
        self.push_interactive(slide, name.is_some());
        self.cx.notes.push(say(
            &loc,
            format!("Il blocco Rise \"interactive/labeledgraphic\" in \"{lesson}\" è diventato una slide con l'immagine e un pulsante numerato per punto, che apre accanto al punto un fumetto con il testo e il pulsante Chiudi."),
            format!("Rise block \"interactive/labeledgraphic\" in \"{lesson}\" became a slide with the picture and a numbered button per point, which opens a bubble beside it with the text and a Close button."),
        ));
        true
    }

    /// A multiple-choice or multiple-response question becomes a quiz slide;
    /// any other kind keeps its prompt and answers as text.
    /// A Rise quiz lesson: one question per slide; the quiz the course is tracked by ends on a
    /// score page with Retry. `before` is how many slides the course has so far.
    fn quiz(&mut self, lesson: &Value, tracked: bool, before: usize) -> Exam {
        let settings = &lesson["settings"];
        // Rise: no retry count (or -1) is unlimited.
        let retries = settings["retryCount"].as_u64();
        let pass = settings["passingScore"].as_f64().unwrap_or(80.0).clamp(0.0, 100.0);
        self.text(s(lesson, "description"));
        let questions = arr(lesson, "items");
        for q in questions {
            if before + self.slides.len() >= build::MAX_IMPORT_SLIDES {
                break;
            }
            self.block_no += 1;
            let mut it = q.clone();
            if s(q, "type").is_empty() {
                it["type"] = "MULTIPLE_CHOICE".into();
            }
            // A quiz names its right answers by id; a knowledge check marks each answer.
            let right: Vec<&Value> = arr(q, "corrects").iter().chain([&q["correct"]]).collect();
            for a in it["answers"].as_array_mut().into_iter().flatten() {
                if !a["correct"].is_boolean() {
                    a["correct"] = json!(right.contains(&&a["id"]));
                }
            }
            self.knowledge(&json!({ "id": q["id"], "type": "quizQuestion" }), &it);
            self.flush();
        }
        let mut exam = Exam::default();
        for slide in self.slides.iter_mut().filter(|sl| sl["type"] == "quiz") {
            slide["completionRule"] = json!({ "type": "interactionAttempted" });
            // The tracked quiz is retaken whole from its score page; elsewhere each question is.
            slide["question"]["maxAttempts"] = json!(if tracked { 1 } else { retries.map_or(0, |n| n.min(99) + 1) });
            exam.slides.extend(slide["id"].as_str().map(str::to_owned));
        }
        let converted = exam.slides.len();
        exam.whole = converted == questions.len();
        if tracked && converted > 0 {
            self.slides.push(json!({ "id": model::new_id("slide"), "name": model::slide_name(&self.title), "type": "results", "passingScore": pass,
                "retryAllowed": retries != Some(0), "maxRetries": retries.map_or(100, |n| n.min(100)), "blocks": [model::title_block(&self.cx.locale, &self.title)] }));
        }
        let (loc, name, total) = (self.cx.locale.clone(), model::clip(&self.title, 60), questions.len());
        let held = settings["passToContinue"].as_bool() == Some(true) || settings["passToContinue"].as_str().is_some_and(|p| p != "none");
        let mut effect = say(&loc, format!("Lezione quiz \"{name}\": {converted} domande su {total} importate."), format!("Quiz lesson \"{name}\": {converted} of {total} questions imported."));
        if tracked && converted > 0 {
            effect += &say(&loc, format!(" Pagina del punteggio con \"Riprova\" ({}).", retries.map_or_else(|| "senza limite".into(), |n| format!("fino a {n} volte"))), format!(" Score page with Retry ({}).", retries.map_or_else(|| "unlimited".into(), |n| format!("up to {n} times"))));
        } else if !tracked {
            effect += &say(&loc, format!(" La sua soglia ({pass}%) non è applicata: non è il quiz che registra il corso."), format!(" Its pass mark ({pass}%) is not applied: it is not the quiz the course is tracked by."));
        }
        if held {
            effect += &say(&loc, " Rise chiedeva di superarlo per continuare: qui basta rispondere.".into(), " Rise required passing it to go on: here answering is enough.".into());
        }
        self.cx.notes.push(effect.clone());
        self.origin.push(json!({ "rule": "quiz", "type": "rule/quiz", "riseId": s(lesson, "id"), "applied": converted > 0, "approximate": !exam.whole || held || !tracked,
            "tracked": tracked, "passingScore": pass, "retryCount": retries, "questions": total, "converted": converted, "effect": effect,
            "choice": say(&loc, "Domande, tentativi e \"Riprova\" si cambiano in Studio, sulle slide del quiz.".into(), "Change questions, attempts and Retry in Studio, on the quiz slides.".into()) }));
        exam
    }

    /// Rise buttons: one to a lesson or to an https link stays a button; the others have no
    /// action here and stay as text.
    fn buttons(&mut self, b: &Value) {
        let (mut got, mut lost) = (false, false);
        for it in arr(b, "items") {
            let (label, to) = (plain(s(it, "label")), s(it, "destination"));
            got |= self.text(s(it, "description"));
            let action = match s(it, "type") {
                "lesson" if !to.is_empty() => Some((ButtonActionType::GoToSlide, format!("{LESSON_LINK}{to}"))),
                "link" if to.starts_with("https://") && is_safe_action_target(true, to) => Some((ButtonActionType::OpenUrl, to.to_owned())),
                _ => None,
            };
            match action {
                Some((kind, target)) if !label.is_empty() => {
                    self.cur.push(Piece::Button { label, action: ButtonAction { kind, target: Some(target) } });
                    got = true;
                }
                _ => {
                    lost = true;
                    let shown = [label.as_str(), to].into_iter().filter(|t| !t.is_empty()).collect::<Vec<_>>().join(": ");
                    got |= !shown.is_empty() && self.text(&format!("<p>{}</p>", model::escape(&shown)));
                }
            }
        }
        self.record(b, if !got { "lost" } else if lost { "partial" } else { "converted" }, None, Vec::new());
        if lost || !got {
            let e = self.unmapped.entry(format!("buttons/{}", s(b, "variant"))).or_default();
            e.0 += 1;
            e.1 |= got;
        }
    }

    fn knowledge(&mut self, b: &Value, it: &Value) {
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
            // A quiz question's own feedback: one per outcome, or the same for any answer.
            let feedback = |key| Some(plain(s(it, key))).filter(|f| !f.is_empty()).or_else(|| Some(plain(s(it, "feedback"))).filter(|f| !f.is_empty()));
            let q = model::multiple_choice(&Stem { locale: &locale, prompt: &prompt, correct_feedback: feedback("feedbackCorrect"), incorrect_feedback: feedback("feedbackIncorrect") }, choices, correct > 1 || s(it, "type") == "MULTIPLE_RESPONSE");
            // Text waiting for a slide introduces the question: they share one, when it all fits.
            let merged = (!self.cur.is_empty() && self.cur.iter().all(|p| matches!(p, Piece::Text { .. })))
                .then(|| html::place(&locale, self.cur.clone(), 0.0, html::MAX_SCROLL_H))
                .flatten()
                .and_then(|intro| {
                    let title = self.cur_title.as_deref();
                    let name = title.map_or_else(|| model::clip(&prompt, 80), str::to_owned);
                    model::placed_quiz_slide(&locale, &name, title, intro, &prompt, &texts, &q)
                });
            if merged.is_some() {
                self.cur.clear();
                (self.cur_title, self.title_center) = (None, false);
            }
            let name = if self.cur.is_empty() { self.cur_title.take() } else { None };
            self.flush();
            let slide_name = name.clone().unwrap_or_else(|| model::clip(&prompt, 80));
            let slide = merged.or_else(|| model::placed_quiz_slide(&locale, &slide_name, name.as_deref(), Vec::new(), &prompt, &texts, &q)).unwrap_or_else(|| {
                let (lesson, ask) = (model::clip(&self.title, 60), model::clip(&prompt, 60));
                self.cx.notes.push(say(
                    &locale,
                    format!("Lezione Rise \"{lesson}\": la domanda \"{ask}\" è troppo lunga per essere posta sulla slide; è nel pannello della domanda."),
                    format!("Rise lesson \"{lesson}\": the question \"{ask}\" is too long to be asked on the slide; it is in the question panel."),
                ));
                // The heading stays on the slide under the panel.
                let mut slide = model::quiz_slide(&slide_name, &q);
                if let Some(t) = name.as_deref() {
                    slide["blocks"] = json!([model::title_block(&locale, t)]);
                }
                slide
            });
            if b["settings"]["requireCorrectAnswer"].as_bool() != Some(true) {
                self.gating.any_answer.extend(slide["id"].as_str().map(str::to_owned));
            }
            let pairs = answers.iter().zip(slide["question"]["choices"].as_array().into_iter().flatten()).map(|(a, c)| json!({ "riseId": s(a, "id"), "id": c["id"] })).collect();
            self.record(b, "slide", Some(&slide), pairs);
            self.slides.push(slide);
            self.cx.has_quiz = true;
            return;
        }
        if let Some(above) = self.above.last_mut() {
            above.quiz = false;
        }
        let list: String = choices.iter().map(|c| format!("<li>{}</li>", model::escape(&c.text))).collect();
        let kept = self.text(&format!("<p>{}</p><ul>{list}</ul>", model::escape(&prompt)));
        self.record(b, if kept { "partial" } else { "lost" }, None, Vec::new());
        let e = self.unmapped.entry(format!("knowledgeCheck/{}", s(it, "type"))).or_default();
        e.0 += 1;
        e.1 |= kept;
    }
}

/// A heading too long for a title whose first line is one (a label over its instructions):
/// that line and what follows it.
fn split_heading(html: &str) -> Option<(&str, &str)> {
    let end = ["</h1>", "</h2>", "</h3>", "</h4>", "</h5>", "</h6>", "</p>"].iter().filter_map(|t| html.find(t).map(|i| i + t.len())).min()?;
    let (head, rest) = html.split_at(end);
    ((1..=MAX_TITLE_CHARS).contains(&plain(head).chars().count()) && !plain(rest).is_empty()).then_some((head, rest))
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

    /// The blocks of a slide: those of its page, when it is a flow page.
    fn radice(s: &scormcraft_core::schema::Slide) -> &[scormcraft_core::schema::Block] {
        match s.base.blocks.as_slice() {
            [b] => match &b.kind {
                BlockKind::Container { children, .. } if b.base.size.width == model::STAGE_W => children,
                _ => &s.base.blocks,
            },
            all => all,
        }
    }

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
        assert_eq!((slides[0].base.name.as_str(), slides[1].base.name.as_str()), ("Corso", "Video 1: Hello there"));
        assert!(radice(slides[1]).iter().any(|b| matches!(b.kind, BlockKind::Video { .. })));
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
        assert_eq!(slides[1].base.name, "Hi");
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

    fn page_root(s: &scormcraft_core::schema::Slide) -> bool {
        matches!(s.base.blocks.as_slice(), [b] if matches!(b.kind, BlockKind::Container { .. }) && b.base.position.x == 0.0 && b.base.position.y == 0.0)
    }

    fn texts_of(s: &scormcraft_core::schema::Slide) -> String {
        serde_json::to_string(&s.base.blocks).unwrap()
    }

    #[test]
    fn every_content_slide_is_a_flow_page_and_no_heading_is_made_up() {
        let video = || block("multimedia", "video", json!([{ "media": { "video": { "key": "v.mp4" } }, "caption": "<p>Fuga di gas</p>" }]));
        let long: String = (1..=14).map(|i| format!("<p>Paragrafo numero {i}.</p>")).collect();
        let blocks = vec![
            block("text", "heading", json!([{ "heading": "<p>Primo</p>" }])),
            block("divider", "continue", json!([{}])),
            video(),
            block("divider", "continue", json!([{}])),
            block("text", "heading paragraph", json!([{ "heading": "<p>Lungo</p>", "paragraph": long }])),
        ];
        let got = import_of(&one_lesson(blocks), &[("scormcontent/assets/v.mp4", b"v")]);
        let slides: Vec<_> = got.course.slides().filter(|s| s.kind == SlideKind::Content).collect();
        // The presentation page aside.
        let slides = &slides[1..];
        assert!(slides.len() > 3 && slides.iter().all(|s| page_root(s)), "{}", slides.len());
        assert_eq!(slides[1].base.name.as_str(), "Fuga di gas", "the menu uses the video's caption");
        assert!(radice(slides[1]).iter().all(|b| !matches!(&b.kind, BlockKind::Text { style, .. } if style.font_size == model::TITLE_FONT)), "no title on a slide without a heading");
        let all: String = slides.iter().map(|s| texts_of(s)).collect();
        assert_eq!(all.matches(">Lungo<").count(), 1, "the heading is not repeated on the slides its text runs on to");
        assert!(slides.iter().all(|s| !s.base.name.contains("(2)")));
    }

    #[test]
    fn a_heading_over_its_instructions_titles_the_question() {
        let q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "Quale?", "answers": [{ "title": "A", "correct": true }, { "title": "B", "correct": false }] }]));
        let intro = "<div><h3><strong>QUIZ</strong></h3><p>Rispondi scegliendo una voce: tra i quattro colori inventati per questo esempio soltanto uno va bene.</p></div>";
        let got = import_of(&one_lesson(vec![block("text", "subheading", json!([{ "heading": intro }])), q]), &[]);
        let quiz = got.course.slides().find(|s| s.kind != SlideKind::Content).unwrap();
        let texts: Vec<_> = quiz.base.blocks.iter().filter_map(|b| if let BlockKind::Text { content, style } = &b.kind { Some((style.font_size, content.0.values().next().unwrap().clone())) } else { None }).collect();
        assert_eq!(texts[0], (model::TITLE_FONT, "<p>QUIZ</p>".to_owned()));
        assert!(texts[1].1.contains("Rispondi"), "{texts:?}");

        // A longer question and longer answers: the layout closes up so they still share the slide.
        let answers: Vec<Value> = [65, 123, 81, 68].iter().enumerate().map(|(i, n)| json!({ "title": "r".repeat(*n), "correct": i == 0 })).collect();
        let q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "d".repeat(114), "answers": answers }]));
        let got = import_of(&one_lesson(vec![block("text", "subheading", json!([{ "heading": intro }])), q]), &[]);
        assert_eq!(got.course.slides().filter(|s| s.kind == SlideKind::Content).count(), 1, "only the presentation");
    }

    #[test]
    fn a_long_question_stays_on_its_slide_with_wider_answers() {
        let answer = "Una risposta lunga abbastanza da occupare due righe in un riquadro stretto ma non in uno largo.";
        let answers: Vec<Value> = (0..4).map(|i| json!({ "title": answer, "correct": i == 0 })).collect();
        let q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "Nel magazzino immaginario di questo esempio, quale cartello colorato indica ai visitatori il punto di ritrovo?", "answers": answers }]));
        let got = import_of(&one_lesson(vec![block("text", "heading", json!([{ "heading": "<p>Domanda</p>" }])), q]), &[]);
        let quiz = got.course.slides().find(|s| s.kind != SlideKind::Content).unwrap();
        let SlideKind::Quiz { question } = &quiz.kind else { panic!() };
        let place = question.base.placement.as_ref().expect("asked on the slide");
        assert!(place.choices.iter().all(|c| c.size.width == model::CONTENT_W));
    }

    #[test]
    fn a_tab_whose_picture_would_be_cut_shows_it_beside_the_text() {
        let text: String = (1..=5).map(|i| format!("<li>Punto {i}: una frase abbastanza lunga da prendere più di una riga sulla diapositiva larga, con altre parole in coda.</li>")).collect();
        let item = |t: &str| json!({ "title": t, "description": format!("<ul>{text}</ul>"), "media": { "image": { "key": "p.png" } } });
        let got = import_of(&one_lesson(vec![block("interactive", "tabs", json!([item("Uno"), item("Due")]))]), &[("scormcontent/assets/p.png", b"p")]);
        let slide = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        let json = serde_json::to_string(&slide.base.layers[0].blocks).unwrap();
        let row = json.find("\"layout\":\"row\",").filter(|_| json.contains("\"width\":400.0"));
        assert!(row.is_some(), "{json}");
    }

    #[test]
    fn origin_keeps_rise_ids_types_and_item_order() {
        let it = |id: &str, title: &str| json!({ "id": id, "title": title, "description": "<p>Inside</p>" });
        let mut tabs = block("interactive", "tabs", json!([it("i1", "First"), it("i2", "Second")]));
        tabs["id"] = "b-tabs".into();
        let mut q = block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which?</p>", "answers": [{ "id": "a1", "title": "A", "correct": false }, { "id": "a2", "title": "B", "correct": true }] }]));
        q["id"] = "b-quiz".into();
        let text = block("text", "paragraph", json!([{ "paragraph": "<p>Plain</p>" }]));
        let empty = block("gallery", "carousel", json!([{ "nothing": 1 }]));
        let got = import_of(&one_lesson(vec![text, tabs, q, empty]), &[]);
        // The blocks' entries; those about rules (`rule`) follow them.
        let o: Vec<_> = got.origin.iter().filter(|e| e["rule"].is_null()).collect();
        let pick = |k: &str| o.iter().map(|e| e[k].as_str().unwrap_or("")).collect::<Vec<_>>();
        assert_eq!(pick("type"), ["text/paragraph", "interactive/tabs", "knowledgeCheck/multiple choice", "gallery/carousel"]);
        assert_eq!(pick("outcome"), ["converted", "slide", "slide", "lost"]);
        assert_eq!((o[1]["lesson"].as_u64(), o[1]["block"].as_u64(), o[1]["riseId"].as_str()), (Some(1), Some(2), Some("b-tabs")));
        let c = serde_json::to_value(&got.course).unwrap();
        let slides = c["scenes"][1]["slides"].as_array().unwrap();
        let tabbed = slides.iter().find(|s| s["id"] == o[1]["slide"]).unwrap();
        let layers = tabbed["layers"].as_array().unwrap();
        assert_eq!(o[1]["items"], json!([{ "riseId": "i1", "id": layers[0]["id"] }, { "riseId": "i2", "id": layers[1]["id"] }]));
        let quiz = slides.iter().find(|s| s["id"] == o[2]["slide"]).unwrap();
        assert_eq!(o[2]["items"][1], json!({ "riseId": "a2", "id": quiz["question"]["choices"][1]["id"] }));
    }

    #[test]
    fn untouched_card_backs_are_not_shown() {
        let card = |front: &str, back: &str| json!({ "front": { "description": format!("<p>{front}</p>") }, "back": { "description": back } });
        let items = json!([card("One", "<p>Back of card 1</p>"), card("Two", "Back of card"), card("Three", "<p>Front of card 3</p>"), card("Four", "<p>A real back</p>")]);
        let got = import_of(&one_lesson(vec![block("interactive", "stack", items)]), &[]);
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("A real back") && !json.to_lowercase().contains("of card"), "{json}");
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
    fn restricted_navigation_waits_for_nested_media_but_not_for_what_starts_hidden() {
        let card = |front: Value, back: Value| json!({ "front": front, "back": back });
        let video = json!({ "media": { "video": { "key": "v.mp4" } } });
        let text = json!({ "description": "<p>T</p>" });
        for (front, back, gated) in [(video.clone(), text.clone(), true), (text.clone(), video.clone(), false)] {
            let cards = block("interactive", "flashcards", json!([card(front, back), card(text.clone(), text.clone())]));
            let mut data = one_lesson(vec![cards]);
            data["course"]["navigationMode"] = "restricted".into();
            let got = import_of(&data, &[("scormcontent/assets/v.mp4", b"video")]);
            let locked = got.course.slides().flat_map(|s| &s.base.triggers).any(|t| matches!(t.event, TriggerEvent::MediaComplete { .. }));
            assert_eq!(locked, gated);
            assert_eq!(serde_json::to_value(&got.course.navigation).unwrap()["videoGuard"] == "always", gated);
        }
        // A picture with a video beside it, inside a flow row.
        let slide = [json!({ "type": "container", "children": [{ "type": "scroll-panel", "innerBlocks": [{ "type": "video", "id": "v" }, { "type": "audio", "initialState": "hidden" }] }] })];
        let mut shown = Vec::new();
        super::media_shown(&slide, &mut shown);
        assert_eq!(shown.iter().map(|b| b["id"].as_str()).collect::<Vec<_>>(), [Some("v")]);
    }

    #[test]
    fn restricted_navigation_locks_next_on_video_and_quiz_slides() {
        use scormcraft_core::schema::{CourseCompletionRule, NavDirection, NavigationMode};
        let got = restricted(json!({ "navigationMode": "restricted", "exportSettings": { "completionPercentage": 100 } }));
        let c = &got.course;
        assert_eq!((c.navigation.mode, c.navigation.allow_skip), (NavigationMode::Linear, false));
        assert_eq!(c.completion.as_ref().unwrap().course_rules, [CourseCompletionRule::AllSlides]);
        let slides: Vec<_> = c.slides().collect();
        let video = slides.iter().find(|s| radice(s).iter().any(|b| matches!(b.kind, BlockKind::Video { .. }))).unwrap();
        let media_id = radice(video).iter().find(|b| matches!(b.kind, BlockKind::Video { .. })).unwrap().id().clone();
        let acts = |s: &scormcraft_core::schema::Slide, ev: fn(&TriggerEvent) -> bool| s.base.triggers.iter().filter(|t| ev(&t.event)).flat_map(|t| t.actions.clone()).collect::<Vec<_>>();
        assert!(matches!(&acts(video, |e| matches!(e, TriggerEvent::SlideStart))[..], [TriggerAction::LockNavigation { direction: NavDirection::Next }]));
        let t = video.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::MediaComplete { object_id } if object_id == &media_id)).expect("mediaComplete on the video");
        assert!(matches!(&t.actions[..], [TriggerAction::UnlockNavigation { direction: NavDirection::Next }, TriggerAction::SetVariable { .. }]));
        let quiz = slides.iter().find(|s| matches!(s.kind, SlideKind::Quiz { .. })).unwrap();
        assert!(matches!(&acts(quiz, |e| matches!(e, TriggerEvent::SlideStart))[..], [TriggerAction::LockNavigation { .. }]));
        assert!(matches!(&acts(quiz, |e| matches!(e, TriggerEvent::QuizPass { .. }))[..], [TriggerAction::UnlockNavigation { .. }, _]));
        assert!(matches!(&quiz.kind, SlideKind::Quiz { question } if question.base.max_attempts == Some(0)));
        let plain = slides.iter().find(|s| s.base.name.contains("Plain") || radice(s).iter().any(|b| serde_json::to_string(b).unwrap().contains("Plain"))).unwrap();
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
        // One lesson: 60% of the lessons is that lesson.
        assert_eq!(free.course.completion.as_ref().unwrap().course_rules, [CourseCompletionRule::AllSlides]);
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
            BlockKind::ScrollPanel { inner_blocks, .. } => flat(inner_blocks),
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
            // Tabs start on the first item; an accordion starts closed, and its open header closes it.
            let accordion = variant == "accordion";
            assert_eq!((buttons.len(), s.base.layers.len(), s.base.triggers.len()), (n, n, n + n * (n - usize::from(!accordion))));
            assert!(s.base.layers.iter().enumerate().all(|(i, l)| l.visible == (!accordion && i == 0) && l.hide_other_layers && l.hide_base_objects));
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
                    } else if accordion {
                        let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == b.id())).expect("close trigger");
                        assert!(matches!(&t.actions[..], [TriggerAction::HideLayer { layer_id }] if layer_id == &layer_ids[j]));
                    }
                }
            }
            for (i, b) in buttons.iter().enumerate() {
                let t = s.base.triggers.iter().find(|t| matches!(&t.event, TriggerEvent::Click { target_id } if target_id == b.id())).expect("trigger on base button");
                assert!(matches!(&t.actions[..], [TriggerAction::ShowLayer { layer_id }] if layer_id == &layer_ids[i]));
            }
            let json = serde_json::to_string(&s.base.layers).unwrap();
            // The title is on the button only, not repeated above the content.
            assert!(json.contains(&format!("Testo {n}")) && !json.contains("<strong>Voce 1</strong>"));
            // In an accordion the content sits right under its header, the other headers after it.
            if accordion {
                let shown = serde_json::to_string(&s.base.layers[0].blocks).unwrap();
                assert!(shown.find("Voce 1") < shown.find("Testo 1") && shown.find("Testo 1") < shown.find("Voce 2"), "{shown}");
            }
            assert!(got.notes.iter().any(|n| n.contains("a button and a layer per item")), "{:?}", got.notes);
            // The rows are tab lists, and the slide and each layer reflow on a phone (a flow root).
            assert!(flat(&s.base.layers[0].blocks).iter().any(|b| b.base.a11y.as_ref().and_then(|a| a.role.as_deref()) == Some("tablist")));
            let root = |b: &scormcraft_core::schema::Block| matches!(&b.kind, BlockKind::Container { layout, .. } if layout.is_flow()) && b.base.position.x == 0.0 && b.base.position.y == 0.0;
            assert!(radice(s).iter().any(root));
            assert!(s.base.layers.iter().all(|l| l.blocks.iter().any(root)));
            // Everything stays on the stage.
            for b in radice(s).iter().chain(s.base.layers.iter().flat_map(|l| &l.blocks)) {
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
        // The panel holds one flow column at its corner, so the text reflows on a phone.
        let BlockKind::ScrollPanel { inner_blocks, .. } = &panel.kind else { unreachable!() };
        let [column] = &inner_blocks[..] else { panic!("{inner_blocks:?}") };
        assert!(matches!(&column.kind, BlockKind::Container { layout, .. } if layout.is_flow()) && column.base.position.x == 0.0 && column.base.position.y == 0.0);
        assert!(flat_children(column).iter().map(|b| b.base.size.height).sum::<f64>() > panel.base.size.height);
        assert!(s.base.layers[1..].iter().all(|l| !flat(&l.blocks).iter().any(|b| matches!(b.kind, BlockKind::ScrollPanel { .. }))));
        assert!(got.notes.iter().any(|n| n.contains("a button and a layer per item")), "{:?}", got.notes);
    }

    #[test]
    fn tabs_are_a_bar_of_capitals_with_the_shown_one_white() {
        let got = import_of(&one_lesson(vec![tabs_block("tabs", 3)]), &[]);
        let s = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        let layer = flat(&s.base.layers[1].blocks);
        let buttons: Vec<_> = layer.into_iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
        for (j, b) in buttons.iter().enumerate() {
            let BlockKind::Button { style: Some(st), icon, .. } = &b.kind else { panic!() };
            assert!(icon.is_none() && st.text_transform == scormcraft_core::schema::TextTransform::Uppercase);
            let border = b.base.border.as_ref().expect("border");
            assert_eq!((border.width, border.radius), (1.0, 0.0));
            // The shown tab is also marked by a line on top, not by colour alone.
            assert_eq!(b.base.shadow.as_ref().is_some_and(|s| s.inset), j == 1);
            assert!(st.font_size >= 20.0);
        }
        let fills: Vec<_> = buttons.iter().map(|b| b.base.fill.clone().unwrap().to_string()).collect();
        assert_eq!(fills, ["#f4f4f4", "#ffffff", "#f4f4f4"]);
    }

    #[test]
    fn untouched_rise_card_texts_are_not_shown() {
        assert!(is_card_placeholder("Front of card 2") && is_card_placeholder(" Back of card ") && !is_card_placeholder("Front of card design"));
    }

    #[test]
    fn flashcards_become_cards_side_by_side_that_flip_on_a_click() {
        let placeholder = json!({ "media": { "image": { "key": "mountains.jpg", "sourcedFrom": "DEFAULT" } }, "description": "<p>RETRO uno</p>" });
        let items = json!([
            { "front": { "type": "fullimage", "media": { "image": { "key": "f.jpg" } }, "description": "<div></div>" }, "back": placeholder },
            { "front": { "title": "F2" }, "back": "R2" },
            { "front": { "description": "<p>FRONTE tre</p>" }, "back": { "description": "<p><strong>RETRO</strong> tre</p>" } }]);
        for variant in ["flashcards", "stack"] {
            let blocks = vec![block("text", "heading", json!([{ "heading": "<h2>Sapevi</h2>" }])), block("interactive", variant, items.clone())];
            let got = import_of(&one_lesson(blocks), &[("scormcontent/assets/f.jpg", b"img")]);
            let slides: Vec<_> = got.course.slides().filter(|s| !s.base.triggers.is_empty()).collect();
            let [s] = slides[..] else { panic!("one slide of cards") };
            assert!(s.base.name == "Sapevi" && s.base.layers.is_empty() && s.base.triggers.len() == 6);
            let cards: Vec<_> = flat(&s.base.blocks).into_iter().filter(|b| matches!(&b.kind, BlockKind::Container { layout, .. } if !layout.is_flow())).collect();
            assert_eq!(cards.len(), 3);
            assert!(cards.iter().all(|c| c.base.size.width <= 360.0 && c.base.position.x == 0.0));
            for (i, card) in cards.iter().enumerate() {
                let inside = flat_children(card);
                // The last block is the flip button over the whole card; a click toggles it.
                let (flip, faces) = inside.split_last().unwrap();
                assert!(matches!(&flip.kind, BlockKind::Button { .. }) && flip.base.size == card.base.size);
                assert!(flip.base.states.iter().any(|s| s.name == "selected"));
                assert!(faces.iter().any(|b| b.base.initial_state == "hidden") && faces.iter().any(|b| b.base.initial_state == "normal"));
                let back = serde_json::to_string(&faces.iter().filter(|b| b.base.initial_state == "hidden").collect::<Vec<_>>()).unwrap();
                assert!(back.contains(["RETRO uno", "R2", "<strong>RETRO</strong> tre"][i]), "{back}");
                let flips = s.base.triggers.iter().filter(|t| matches!(&t.event, TriggerEvent::StateChange { target_id, .. } if target_id == flip.id()));
                assert!(flips.clone().count() == 2 && flips.flat_map(|t| &t.actions).count() == 2 * faces.len());
            }
            // A front that is only a picture is covered by it.
            assert!(flat_children(cards[0]).iter().any(|b| matches!(b.kind, BlockKind::Image { .. }) && b.base.size.width == cards[0].base.size.width));
            let json = serde_json::to_string(&s.base.blocks).unwrap();
            assert!(json.contains("<strong>F2</strong>") && json.contains("FRONTE tre"));
            assert!(got.notes.iter().any(|n| n.contains("cards side by side")), "{:?}", got.notes);
        }
    }

    #[test]
    fn text_over_a_picture_is_one_slide_with_the_picture_behind_and_a_veil() {
        let overlay = |settings: Value, text: &str| {
            let mut b = block("image", "text overlay", json!([{ "media": { "image": { "key": "p.jpg" } }, "caption": text, "paragraph": "" }]));
            b["settings"] = settings;
            vec![block("text", "heading", json!([{ "heading": "<h2>Inneschi</h2>" }])), b]
        };
        let got = import_of(&one_lesson(overlay(json!({ "opacity": 0.2, "opacityColor": "#ffffff" }), "<p><strong>A:</strong> b</p>")), &[("scormcontent/assets/p.jpg", b"img")]);
        let slides: Vec<_> = got.course.slides().collect();
        // The cover, then one slide.
        assert_eq!(slides.len(), 2, "{slides:?}");
        let json = serde_json::to_value(slides[1]).unwrap();
        let layers = &json["backgroundStack"]["layers"];
        assert_eq!((layers[0]["kind"].as_str(), layers[1]["value"].as_str()), (Some("image"), Some("#000000")), "{layers}");
        assert!(layers[1]["opacity"].as_f64().unwrap() >= 0.53, "white text reads on a white picture");
        let texts: Vec<_> = flat(&slides[1].base.blocks).into_iter().filter(|b| matches!(&b.kind, BlockKind::Text { style, .. } if style.color.to_string() == "#ffffff")).collect();
        let all = serde_json::to_string(&texts).unwrap();
        assert!(texts.len() == 2 && all.contains("Inneschi") && all.contains("<strong>A:</strong> b"), "{all}");

        let long = format!("<p>{}</p>", "Una frase di testo abbastanza lunga. ".repeat(80));
        let got = import_of(&one_lesson(overlay(json!({ "opacity": 0.7, "opacityColor": "#102030" }), &long)), &[("scormcontent/assets/p.jpg", b"img")]);
        let s = got.course.slides().nth(1).unwrap();
        assert!(flat(&s.base.blocks).iter().any(|b| matches!(b.kind, BlockKind::ScrollPanel { .. })), "long text scrolls");
        assert!(serde_json::to_string(s).unwrap().contains("\"value\":\"#102030\",\"opacity\":0.7"));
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
        // One free drawing under the title, shrunk whole on a phone; its blocks are placed inside it.
        let drawing = radice(s).iter().find(|b| matches!(b.kind, BlockKind::Container { layout: scormcraft_core::schema::ContainerLayout::Free, .. })).expect("drawing");
        let BlockKind::Container { children, .. } = &drawing.kind else { unreachable!() };
        let on_stage: Vec<_> = children.iter().map(|b| { let mut b = b.clone(); b.base.position.x += drawing.base.position.x; b.base.position.y += drawing.base.position.y; b }).collect();
        let picture = on_stage.iter().find(|b| matches!(b.kind, BlockKind::Image { .. })).expect("picture");
        let (pw, ph) = (picture.base.size.width, picture.base.size.height);
        assert!((pw / ph - 16.0 / 9.0).abs() < 0.01);
        let markers: Vec<_> = on_stage.iter().filter(|b| matches!(b.kind, BlockKind::Button { .. })).collect();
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
            // A bubble beside the point, over the picture: inside the slide and clear of its marker.
            assert!(!layer.visible && !layer.hide_base_objects && layer.hide_other_layers);
            let [bubble] = &layer.blocks[..] else { panic!("one bubble") };
            let (at, size) = (bubble.base.position, bubble.base.size);
            assert!(at.x >= 0.0 && at.x + size.width <= model::STAGE_W && at.y >= 0.0 && at.y + size.height <= model::BODY_END);
            assert!(at.x >= m.base.position.x + m.base.size.width || at.x + size.width <= m.base.position.x, "covers its marker");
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
        assert!(!radice(s).iter().any(|b| matches!(b.kind, BlockKind::Image { .. })));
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
            let texts: Vec<_> = radice(s).iter().filter(|b| matches!(b.kind, BlockKind::Text { .. })).collect();
            let text_end = texts.iter().map(|b| b.base.position.y + b.base.size.height).fold(0.0, f64::max);
            assert!(place.choices[0].position.y >= text_end, "answers start under the question text");
            for w in place.choices.windows(2) {
                assert!(w[0].position.y + w[0].size.height <= w[1].position.y, "no overlap");
            }
            for c in &place.choices {
                assert!(c.position.x >= 0.0 && c.position.x + c.size.width <= model::STAGE_W && c.position.y + c.size.height <= model::BODY_END);
            }
            let submit = radice(s).iter().find_map(|b| match &b.kind { BlockKind::Button { action, .. } => action.as_ref(), _ => None });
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
        assert_eq!(plain("<p>primo gruppo</p><p>Colore: <b>Verde</b> Chiaro</p>"), "primo gruppo Colore: Verde Chiaro");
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
        let text = got.course.slides().flat_map(|s| radice(s).iter()).find(|b| matches!(&b.kind, BlockKind::Text { content, .. } if serde_json::to_string(content).unwrap().contains("PORTALE"))).unwrap();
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
        let BlockKind::Text { style, .. } = &radice(last)[0].kind else { panic!() };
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
            .flat_map(|s| radice(s).iter())
            .filter_map(|b| if let BlockKind::Text { style, .. } = &b.kind { Some(style) } else { None })
            .filter(|style| style.font_size != model::TITLE_FONT)
            .map(|style| style.text_align)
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
            for b in radice(s).iter().filter(|b| matches!(b.kind, BlockKind::Text { .. })) {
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
    fn a_full_first_scene_keeps_every_slide_beside_the_cover() {
        let blocks: Vec<Value> = (0..600).flat_map(|i| [block("text", "paragraph", json!([{ "paragraph": format!("<p>s{i}</p>") }])), block("divider", "continue", json!([{}]))]).collect();
        let mut data = one_lesson(blocks);
        data["course"]["fonts"] = json!([]);
        data["course"]["headingTypeface"] = json!("x".repeat(300));
        let got = import_of(&data, &[]);
        assert_eq!((got.course.scenes[0].slides.len(), got.course.scenes[1].slides.len()), (1, 500));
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
        assert!(names[0] == "C" && names[1].contains("Quiz time") && names[2] == "L" && names[3] == "b", "{names:?}");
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
        let data = one_lesson(vec![attachment("Scheda%20uno.pdf", "Scheda uno.pdf"), attachment("note.docx", "note.docx"), attachment("gone.pdf", "gone.pdf"), attachment("logo.SVG", "logo.svg")]);
        let mut got = import_of(&data, &[("scormcontent/assets/Scheda uno.pdf", b"%PDF-1.7"), ("scormcontent/assets/note.docx", b"PK"), ("scormcontent/assets/logo.SVG", b"<svg/>")]);
        assert_eq!(got.assets.len(), 1);
        assert_eq!((got.assets[0].mime_type.as_str(), got.assets[0].name.as_str()), ("application/pdf", "Scheda uno.pdf"));
        let button = got.course.slides().flat_map(|s| radice(s).iter()).find(|b| matches!(b.kind, BlockKind::Button { .. })).expect("download button");
        let BlockKind::Button { label, action: Some(action), .. } = &button.kind else { panic!("{button:?}") };
        assert_eq!(label.0.values().next().unwrap(), "Download: Scheda uno.pdf");
        assert!(matches!(action.kind, scormcraft_core::schema::ButtonActionType::OpenUrl));
        assert_eq!(action.target.as_deref(), Some(got.assets[0].placeholder.as_str()));
        assert!(button.base.fill.is_some(), "painted with the course colour");
        assert_eq!(button.base.flow.as_ref().and_then(|f| f.min_height), Some(model::FILE_BUTTON_H), "tall enough to tap on a phone");
        let notes = got.notes.join("\n");
        assert!(notes.contains("\"note.docx\" in \"L\" was not imported: add it again as a file") && notes.contains("\"gone.pdf\" is not in the package"), "{notes}");
        assert!(notes.contains("\"logo.svg\" in \"L\" was not imported"), "{notes}");
        // Once uploaded, the button's target is the asset's path, which the export packages.
        let media = std::collections::BTreeMap::from([(got.assets[0].placeholder.clone(), "media/abc.pdf".to_owned())]);
        crate::resolve(&mut got.course, &media, &Default::default()).unwrap();
        let json = serde_json::to_string(&got.course).unwrap();
        assert!(json.contains("\"target\":\"media/abc.pdf\""), "{json}");
    }

    /// Any private Rise export left in the repo root (never committed): only general properties.
    #[test]
    fn local_rise_exports_import_with_their_media() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        for file in std::fs::read_dir(&root).unwrap().flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|e| e == "zip")) {
            let got = crate::import(&std::fs::read(&file).unwrap()).unwrap();
            assert!(got.course.slides().count() > 0);
            assert!(got.assets.iter().any(|a| a.mime_type == "video/mp4"));
            assert!(!got.notes.iter().any(|n| n.contains("paraglide") || n.contains("interactive/process") && n.contains("kept as titled")), "{:?}", got.notes);
            if got.assets.iter().any(|a| a.mime_type == "application/pdf") {
                assert!(got.course.slides().flat_map(|s| radice(s).iter()).any(|b| matches!(&b.kind, BlockKind::Button { action: Some(a), .. } if a.target.as_deref().is_some_and(|t| t.ends_with(".pdf")))));
            }
        }
    }

    #[test]
    fn the_cover_page_is_a_scene_of_its_own_before_the_lessons() {
        let lesson = |title: &str| json!({ "type": "blocks", "title": title, "items": [block("text", "paragraph", json!([{ "paragraph": "<p>Body</p>" }]))] });
        let mut data = json!({ "labelSet": { "labels": { "courseStart": "BEGIN" } }, "course": { "title": "C", "navigationMode": "free",
            "description": "<p>About this course</p><ul><li>first aim</li></ul>",
            "lessons": [lesson("First"), { "type": "section", "title": "Part two", "items": [] }, lesson("Second")] } });
        let got = import_of(&data, &[]);
        let scenes = &got.course.scenes;
        assert_eq!(scenes.iter().map(|s| s.name.as_str()).collect::<Vec<_>>(), ["Presentation", "First", "Second"]);
        assert!(scenes[0].id.to_string().starts_with("presentation-"));
        assert_eq!(scenes[0].slides.len(), 1);
        let root = &scenes[0].slides[0].base.blocks[0];
        assert!(matches!(root.kind, BlockKind::Container { .. }) && root.base.position.x == 0.0 && root.base.position.y == 0.0, "a flow root, so a phone reflows it");
        let json = serde_json::to_string(&scenes[0]).unwrap();
        let at = |w: &str| json.find(w).unwrap_or_else(|| panic!("{w}: {json}"));
        assert!(at("BEGIN") < at("About this course") && at("<li>first aim</li>") < at("Lesson: First") && at("Lesson: First") < at("Part two") && at("Part two") < at("Lesson: Second"), "{json}");
        assert!(json.contains("\"nextSlide\"") && json.contains(&format!("\"target\":\"{}\"", scenes[2].slides[0].id())), "{json}");
        // Restricted navigation: no jumping ahead.
        data["course"]["navigationMode"] = json!("restricted");
        assert!(!serde_json::to_string(&import_of(&data, &[]).course).unwrap().contains("goToSlide"));
        // Without Rise's cover page the learner never saw it.
        data["course"]["theme"] = json!({ "hideCoverPage": true });
        let got = import_of(&data, &[]);
        assert_eq!(got.course.scenes.len(), 2);
        assert!(got.notes.iter().any(|n| n.contains("no presentation page")), "{:?}", got.notes);
    }

    #[test]
    fn video_subtitles_come_along_and_other_formats_are_said() {
        let video = block("multimedia", "video", json!([{ "media": { "video": { "key": "v.mp4", "captions": [{ "key": "s.vtt", "code": "it" }, { "key": "s.srt", "code": "de" }] } } }]));
        let got = import_of(&one_lesson(vec![video]), &[("scormcontent/assets/v.mp4", b"v"), ("scormcontent/assets/s.vtt", b"WEBVTT"), ("scormcontent/assets/s.srt", b"1")]);
        let b = got.course.slides().flat_map(|s| radice(s).iter()).find(|b| matches!(b.kind, BlockKind::Video { .. })).unwrap();
        let BlockKind::Video { captions: Some(c), .. } = &b.kind else { panic!("no captions") };
        assert_eq!(c.keys().map(|l| l.as_str()).collect::<Vec<_>>(), ["it"]);
        assert_eq!(b.base.size.width, model::CONTENT_W, "room for the transcript beside the video");
        assert!(got.assets.iter().any(|a| a.mime_type == "text/vtt"));
        assert!(got.notes.iter().any(|n| n.contains("s.srt") && n.contains("not imported")), "{:?}", got.notes);
    }

    #[test]
    fn the_label_set_name_gives_the_language_when_nobody_else_does() {
        let mut data = one_lesson(vec![tabs_block("tabs", 2)]);
        data["labelSet"] = json!({ "name": " italiano", "iso639Code": "fr" });
        let rt = runtime(&data);
        // Rise declares English in the package metadata of an Italian course too.
        let manifest = b"<manifest><metadata><lom:lom><lom:general><lom:language>en </lom:language></lom:general></lom:lom></metadata><organizations><organization><title>T</title></organization></organizations></manifest>";
        let z = zip_of(&[("scormcontent/runtime-data.js", &rt), ("imsmanifest.xml", manifest)]);
        let lang = |l| crate::import_with_language(&z, u64::MAX, l, None).unwrap().course.metadata.language.as_str().to_owned();
        assert_eq!((lang(None).as_str(), lang(Some("de")).as_str()), ("it", "de"));
    }

    fn question() -> Value {
        block("knowledgeCheck", "multiple choice", json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which?</p>", "answers": [{ "title": "A", "correct": false }, { "title": "B", "correct": true }] }]))
    }

    #[test]
    fn the_text_before_a_question_shares_its_slide() {
        let intro = |text: String| block("text", "subheading", json!([{ "heading": format!("<p>{text}</p>") }]));
        let got = import_of(&one_lesson(vec![intro(format!("Read this first. {}", "word ".repeat(20))), question()]), &[]);
        let slides: Vec<_> = got.course.slides().skip(1).collect();
        assert_eq!(slides.len(), 1);
        assert!(matches!(slides[0].kind, SlideKind::Quiz { .. }));
        assert_eq!(slides[0].base.name, "Which?");
        let json = serde_json::to_string(&slides[0]).unwrap();
        assert!(json.find("Read this first").unwrap() < json.rfind("Which?").unwrap(), "{json}");
        // Too long to fit above the answers: it keeps a slide of its own, nothing lost.
        let long = import_of(&one_lesson(vec![intro(format!("Read this first. {}", "word ".repeat(250))), question()]), &[]);
        assert_eq!(long.course.slides().skip(1).count(), 2);
    }

    #[test]
    fn the_last_heading_before_an_interaction_titles_it() {
        let heading = |h: &str| block("text", "subheading", json!([{ "heading": format!("<p><strong>{h}</strong></p>") }]));
        let got = import_of(&one_lesson(vec![heading("Download it"), heading("More on this"), tabs_block("tabs", 2)]), &[]);
        let slides: Vec<_> = got.course.slides().skip(1).collect();
        assert_eq!(slides.iter().map(|s| s.base.name.as_str()).collect::<Vec<_>>(), ["Download it", "More on this"]);
        assert!(!serde_json::to_string(&slides[0]).unwrap().contains("More on this") && !slides[1].base.layers.is_empty());
    }

    #[test]
    fn a_picture_beside_its_text_stays_on_one_slide_that_reflows() {
        let aside = block("image", "text aside", json!([{ "paragraph": "<p>Beside the picture</p>", "media": { "image": { "key": "p.png", "align": "left", "dimensions": { "originalWidth": 400, "originalHeight": 200 } } } }]));
        let got = import_of(&one_lesson(vec![aside]), &[("scormcontent/assets/p.png", b"p")]);
        let slides: Vec<_> = got.course.slides().skip(1).collect();
        assert_eq!(slides.len(), 1);
        assert_eq!(slides[0].base.blocks.len(), 1);
        let v = serde_json::to_value(slides[0]).unwrap();
        let page = &v["blocks"][0];
        let row = &page["children"][1];
        assert_eq!((page["layout"].as_str(), row["layout"].as_str()), (Some("column"), Some("row")));
        assert_eq!((row["children"][0]["type"].as_str(), row["children"][1]["layout"].as_str()), (Some("image"), Some("column")));
        assert!(row.to_string().contains("Beside the picture"));
        // The text is as wide as its column, not the slide.
        assert_eq!(row["children"][1]["children"][0]["size"]["width"], row["children"][1]["size"]["width"]);
    }

    #[test]
    fn a_process_summary_comes_after_its_steps() {
        let item = |ty: &str, title: &str| json!({ "id": title, "type": ty, "title": title, "description": "<p>x</p>" });
        let items = json!([item("intro", "Start"), item("summary", "Recap"), item("step", "one"), item("step", "two")]);
        let got = import_of(&one_lesson(vec![block("interactive", "process", items)]), &[]);
        let slide = got.course.slides().find(|s| !s.base.layers.is_empty()).unwrap();
        assert_eq!(slide.base.layers.iter().map(|l| l.name.as_str()).collect::<Vec<_>>(), ["Start", "Step 1", "Step 2", "Recap"]);
        assert_eq!(got.origin[0]["items"][3]["riseId"], "Recap");
    }
}
