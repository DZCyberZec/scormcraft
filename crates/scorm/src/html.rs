//! Static HTML pages (the typical SCO) become native slides.
//!
//! Headings, paragraphs, lists, tables and inline formatting turn into text
//! blocks; images, video and audio into media blocks. The markup is rebuilt
//! from a short allow-list of tags, so nothing from the page (scripts,
//! styles, event handlers) survives into a text block.
//!
//! A page that is more than static content (its own scripts, frames,
//! canvases, form controls) is *not* converted: [`convert`] says so and the
//! caller preserves the original page instead of guessing at its behaviour.

use std::collections::BTreeMap;
use std::rc::Rc;

use scraper::{ElementRef, Html, Node};
use serde_json::Value;

use crate::archive::Package;
use crate::build::Ctx;
use crate::model::{self, MediaKind};
use scormcraft_core::schema::{Block, BlockKind, ButtonAction, FlowItem, FlowJustify, Position, Size, Sizing};
use scormcraft_core::{CaptionSrc, LocaleKey};
use crate::xml;

/// Result of trying to convert one page.
pub(crate) enum Outcome {
    Slides(Vec<Value>),
    /// The page cannot be represented natively; the reason is for the notes.
    Preserve(String),
}

/// Characters per line of body text at the stage width, roughly.
pub(crate) const CHARS_PER_LINE: usize = 95;
pub(crate) const LINE_H: f64 = 33.0;
/// A text block is closed once it would grow past this height.
const MAX_TEXT_H: f64 = 440.0;
/// Lines of body text that fit one block (and so, with [`CHARS_PER_LINE`], the size of a text chunk).
pub(crate) const MAX_TEXT_LINES: usize = ((MAX_TEXT_H - GAP) / LINE_H) as usize;
/// Hard cap on one text block's HTML (the format allows 5000 characters).
const MAX_TEXT_HTML: usize = 4900;

const IMAGE_W: f64 = 640.0;
const IMAGE_H: f64 = 360.0;
const VIDEO_W: f64 = 720.0;
const VIDEO_H: f64 = 405.0;
const AUDIO_W: f64 = 560.0;
const AUDIO_H: f64 = 64.0;
/// A picture with text beside it: the two columns, and the letters that fit a line of the text's.
const ASIDE_IMAGE_W: f64 = 520.0;
const ASIDE_TEXT_W: f64 = model::CONTENT_W - ASIDE_IMAGE_W - GAP;
const ASIDE_CHARS: f64 = 50.0;
pub(crate) const GAP: f64 = 16.0;
/// What one paragraph, heading or list adds besides its lines: its margins (not merged in the flex box).
const BLOCK_H: f64 = 44.0;

/// Calls and file names that mark a script as plain SCORM plumbing.
const SCORM_MARKERS: [&str; 10] = [
    "lmsinitialize",
    "lmsfinish",
    "lmscommit",
    "lmsgetvalue",
    "lmssetvalue",
    "api_1484_11",
    "apiwrapper",
    "scormfunctions",
    "pipwerks",
    "scorm",
];

#[derive(Clone)]
pub(crate) enum Piece {
    /// `center`: every paragraph of it was centred in the source.
    Text { html: String, height: f64, center: bool },
    Image { src: String, alt: String },
    Media { kind: MediaKind, src: String, captions: Option<BTreeMap<LocaleKey, CaptionSrc>> },
    /// A picture beside its text; `height` is the taller of the two.
    Aside { src: String, alt: String, image_left: bool, image_h: f64, text: Vec<Piece>, height: f64 },
    /// A file to download: its name and asset path.
    Download { name: String, src: String },
    Button { label: String, action: ButtonAction },
}

/// A parsed page, kept so items that share a launch file parse it once.
pub(crate) struct Parsed {
    doc: Html,
    interactive: Option<String>,
}

/// Parsed pages kept at once; older ones are dropped first.
const PARSED_KEPT: usize = 4;

fn parsed(cx: &mut Ctx, path: &str) -> Result<Rc<Parsed>, String> {
    if let Some((_, p)) = cx.parsed.iter().find(|(k, _)| k == path) {
        return Ok(Rc::clone(p));
    }
    let Some(bytes) = cx.pkg.get(path) else {
        return Err(format!("{path} is missing from the package"));
    };
    let text = xml::decode(bytes);
    // The HTML parser's cost grows faster than the page does when elements
    // nest very deeply, so such a page is kept as it is, never parsed.
    if scormcraft_core::html_nests_too_deeply(&text) {
        return Err(format!("{path} nests its elements too deeply to convert"));
    }
    cx.parses += 1;
    let doc = Html::parse_document(&text);
    let interactive = interactive(&doc);
    let p = Rc::new(Parsed { doc, interactive });
    if cx.parsed.len() >= PARSED_KEPT {
        cx.parsed.remove(0);
    }
    cx.parsed.push((path.to_owned(), Rc::clone(&p)));
    Ok(p)
}

pub(crate) fn convert(cx: &mut Ctx, title: &str, path: &str) -> Outcome {
    let parsed = match parsed(cx, path) {
        Ok(p) => p,
        Err(why) => return Outcome::Preserve(why),
    };
    let doc = &parsed.doc;
    if let Some(why) = &parsed.interactive {
        return Outcome::Preserve(why.clone());
    }
    let body = doc.root_element().children().filter_map(ElementRef::wrap).find(|e| e.value().name() == "body").unwrap_or_else(|| doc.root_element());
    let page_title = if title.trim().is_empty() { page_title(doc, body) } else { title.trim().to_owned() };

    let mut w = Walk { cx, path, title: &page_title, html: String::new(), chars: 0, blocks: 0, rows: 0, centered: 0, open: 0, nest: 0, pieces: Vec::new(), notes: Vec::new(), too_long: false };
    w.walk(body);
    w.flush();
    let Walk { pieces, notes, too_long, cx, .. } = w;
    cx.notes.extend(notes);
    if too_long {
        return Outcome::Preserve(format!("{path} has a block of text too long to lay out"));
    }
    if pieces.is_empty() {
        return Outcome::Preserve(format!("{path} has no static content"));
    }
    Outcome::Slides(layout(&cx.locale, &page_title, pieces, Layout::Stage))
}

fn page_title(doc: &Html, body: ElementRef) -> String {
    let from_tag = |name: &str| doc.root_element().descendants().filter_map(ElementRef::wrap).find(|e| e.value().name() == name).map(|e| squash(&e.text().collect::<String>()));
    from_tag("title").filter(|t| !t.is_empty()).or_else(|| from_tag("h1")).filter(|t| !t.is_empty()).unwrap_or_else(|| {
        let _ = body;
        String::new()
    })
}

fn squash(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// `html` without the inline tags, opening or closing, at its end. Text is escaped, so `<` only starts a tag.
fn before_inline_tags(mut html: &str) -> &str {
    while let Some((rest, tag)) = html.strip_suffix('>').and_then(|h| h.rsplit_once('<')) {
        let name = tag.trim_start_matches('/').split(' ').next().unwrap_or("");
        if !matches!(name, "strong" | "em" | "u" | "sub" | "sup" | "a") {
            break;
        }
        html = rest;
    }
    html
}

/// Why the page needs to be kept as is, if it does.
fn interactive(doc: &Html) -> Option<String> {
    for el in doc.root_element().descendants().filter_map(ElementRef::wrap) {
        let v = el.value();
        match v.name() {
            "iframe" | "frame" | "frameset" | "object" | "embed" | "applet" | "canvas" | "select" | "textarea" | "button" => {
                return Some(format!("the page uses <{}>", v.name()));
            }
            "input" if !v.attr("type").is_some_and(|t| t.eq_ignore_ascii_case("hidden")) => {
                return Some("the page has form controls".into());
            }
            "script" => {
                let code = if let Some(src) = v.attr("src") { src.to_lowercase() } else { el.text().collect::<String>().to_lowercase() };
                if !code.trim().is_empty() && !SCORM_MARKERS.iter().any(|m| code.contains(m)) {
                    return Some("the page runs its own scripts".into());
                }
            }
            _ => {}
        }
    }
    None
}

/// Pages nested deeper than this are cut off.
const MAX_HTML_NEST: usize = 64;

struct Walk<'c, 'a> {
    cx: &'c mut Ctx<'a>,
    path: &'c str,
    title: &'c str,
    html: String,
    chars: usize,
    /// Paragraphs, headings, lists and tables so far, which carry margins.
    blocks: usize,
    /// List items and table rows so far: a line each, however short.
    rows: usize,
    /// How many of the `blocks` were centred in the source.
    centered: usize,
    /// Depth inside lists and tables, where a text block must not be split.
    open: usize,
    /// Elements being walked right now; bounded so hostile nesting stays shallow.
    nest: usize,
    pieces: Vec<Piece>,
    notes: Vec<String>,
    too_long: bool,
}

impl Walk<'_, '_> {
    fn height(&self) -> f64 {
        ((self.chars / CHARS_PER_LINE + self.rows) as f64 * LINE_H + self.blocks as f64 * BLOCK_H + GAP).max(48.0)
    }

    fn flush(&mut self) {
        let html = std::mem::take(&mut self.html);
        let height = self.height().min(model::BODY_END - model::BODY_Y);
        let center = self.centered > 0 && self.centered >= self.blocks;
        (self.chars, self.blocks, self.rows, self.centered) = (0, 0, 0, 0);
        if html.trim().is_empty() || html.trim() == "<br>" {
            return;
        }
        if html.len() > MAX_TEXT_HTML {
            self.too_long = true;
            return;
        }
        self.pieces.push(Piece::Text { html, height, center });
    }

    /// Called after a paragraph-level element: close the block if it is full.
    fn end_block(&mut self) {
        self.blocks += 1;
        if self.open == 0 && (self.height() > MAX_TEXT_H || self.html.len() > MAX_TEXT_HTML * 3 / 4) {
            self.flush();
        }
    }

    fn line_break(&mut self) {
        let ends_block = ["</p>", "</ul>", "</ol>", "</table>", "<br>"].iter().any(|t| self.html.ends_with(t));
        if !self.html.is_empty() && !ends_block {
            self.html.push_str("<br>");
        }
    }

    /// Run `f` on a fresh buffer and return what it wrote.
    fn capture(&mut self, f: impl FnOnce(&mut Self)) -> String {
        let saved = std::mem::take(&mut self.html);
        f(self);
        std::mem::replace(&mut self.html, saved)
    }

    fn walk(&mut self, el: ElementRef) {
        if self.nest >= MAX_HTML_NEST {
            return;
        }
        self.nest += 1;
        self.walk_level(el);
        self.nest -= 1;
    }

    fn walk_level(&mut self, el: ElementRef) {
        for child in el.children() {
            match child.value() {
                Node::Text(t) => self.text(t),
                Node::Element(_) => {
                    if let Some(e) = ElementRef::wrap(child) {
                        self.element(e);
                    }
                }
                _ => {}
            }
        }
    }

    fn text(&mut self, t: &str) {
        let s = squash(t);
        // A space stays when words come before it on the same line, whatever inline tags sit in between.
        let before = before_inline_tags(&self.html);
        let gap_before = t.starts_with(char::is_whitespace) && !before.is_empty() && !before.ends_with([' ', '>']);
        if s.is_empty() {
            if gap_before {
                self.html.push(' ');
            }
            return;
        }
        if gap_before {
            self.html.push(' ');
        }
        self.chars += s.chars().count();
        self.html.push_str(&model::escape(&s));
        if t.ends_with(char::is_whitespace) {
            self.html.push(' ');
        }
    }

    fn element(&mut self, el: ElementRef) {
        let v = el.value();
        let hidden = v.attr("hidden").is_some()
            || v.attr("style").is_some_and(|s| {
                let s: String = s.chars().filter(|c| !c.is_whitespace()).collect::<String>().to_lowercase();
                s.contains("display:none") || s.contains("visibility:hidden")
            });
        let name = v.name();
        if hidden || matches!(name, "script" | "style" | "head" | "noscript" | "template" | "svg" | "title" | "meta" | "link" | "map" | "area") {
            return;
        }
        match name {
            "br" => self.html.push_str("<br>"),
            "p" => {
                self.line_break_if_inline();
                self.centered += usize::from(v.attr("style").is_some_and(centered));
                self.html.push_str("<p>");
                self.walk(el);
                self.html.push_str("</p>");
                self.end_block();
            }
            "h1" | "h2" | "h3" | "h4" | "h5" | "h6" => {
                let text = squash(&el.text().collect::<String>());
                if text.is_empty() || text.eq_ignore_ascii_case(self.title) {
                    return;
                }
                self.line_break_if_inline();
                self.centered += usize::from(v.attr("style").is_some_and(centered));
                let inner = self.capture(|w| w.walk(el));
                self.html.push_str(&format!("<p><strong>{}</strong></p>", strip_strong(&inner)));
                self.end_block();
            }
            "ul" | "ol" => {
                self.line_break_if_inline();
                self.open += 1;
                self.html.push_str(&format!("<{name}>"));
                self.walk(el);
                self.html.push_str(&format!("</{name}>"));
                self.open -= 1;
                self.end_block();
            }
            "li" => {
                self.html.push_str("<li>");
                self.walk(el);
                self.html.push_str("</li>");
                self.rows += 1;
            }
            "table" => {
                self.line_break_if_inline();
                self.open += 1;
                self.html.push_str("<table>");
                self.walk(el);
                self.html.push_str("</table>");
                self.open -= 1;
                self.end_block();
            }
            "thead" | "tbody" | "tfoot" | "tr" | "td" | "th" => {
                let tag = if name == "tfoot" { "tbody" } else { name };
                self.html.push_str(&format!("<{tag}>"));
                self.walk(el);
                self.html.push_str(&format!("</{tag}>"));
                if name == "tr" {
                    self.rows += 1;
                }
            }
            "strong" | "b" => self.wrap(el, "strong"),
            "em" | "i" => self.wrap(el, "em"),
            "u" => self.wrap(el, "u"),
            "sub" | "sup" => self.wrap(el, name),
            "a" => match v.attr("href").map(str::trim).filter(|h| is_safe_link(h)) {
                Some(href) => {
                    self.html.push_str(&format!("<a href=\"{}\">", model::escape(href).replace('"', "&quot;")));
                    self.walk(el);
                    self.html.push_str("</a>");
                }
                None => self.walk(el),
            },
            "img" => self.image(el),
            "video" | "audio" => self.media(el),
            "div" | "section" | "article" | "main" | "header" | "footer" | "aside" | "nav" | "center" | "blockquote" | "figure" | "figcaption" | "pre" | "dl" | "dt" | "dd" | "form" | "body" | "html" => {
                self.line_break();
                self.walk(el);
                self.line_break();
            }
            _ => self.walk(el),
        }
    }

    fn line_break_if_inline(&mut self) {
        // A `<p>` after loose inline text starts on its own line already.
        if self.html.ends_with("<br>") {
            self.html.truncate(self.html.len() - 4);
        }
    }

    fn wrap(&mut self, el: ElementRef, tag: &str) {
        self.html.push_str(&format!("<{tag}>"));
        self.walk(el);
        self.html.push_str(&format!("</{tag}>"));
    }

    fn resolve(&mut self, reference: &str, what: &str) -> Option<String> {
        let reference = reference.trim();
        match Package::resolve_ref(self.path, reference) {
            Some(p) => match self.cx.assets.intern(self.cx.pkg, &p) {
                Some(ph) => Some(ph),
                None => {
                    self.notes.push(format!("{what} {reference} is not in the package and was left out."));
                    None
                }
            },
            None => {
                if !reference.is_empty() {
                    self.notes.push(format!("{what} {} is not part of the package and was left out.", model::clip(reference, 80)));
                }
                None
            }
        }
    }

    fn image(&mut self, el: ElementRef) {
        let Some(src) = el.value().attr("src") else { return };
        if let Some(src) = self.resolve(src, "Image") {
            self.flush();
            self.pieces.push(Piece::Image { src, alt: el.value().attr("alt").unwrap_or("").to_owned() });
        }
    }

    fn media(&mut self, el: ElementRef) {
        let v = el.value();
        let src = v.attr("src").map(str::to_owned).or_else(|| {
            el.descendants().filter_map(ElementRef::wrap).find(|s| s.value().name() == "source" && s.value().attr("src").is_some()).and_then(|s| s.value().attr("src").map(str::to_owned))
        });
        let Some(src) = src else { return };
        if let Some(src) = self.resolve(&src, "Media file") {
            self.flush();
            let kind = if v.name() == "video" { MediaKind::Video } else { MediaKind::Audio };
            self.pieces.push(Piece::Media { kind, src, captions: None });
        }
    }
}

/// Text pieces for a loose HTML fragment (a Rise text block), cleaned to the
/// same allow-list as a page; `from` is the file its references are relative to. Nesting that deep is left out, with a note.
/// The flag is set when a block of text was too long to keep (it is not in the pieces); the caller says so or splits it.
pub(crate) fn fragment(cx: &mut Ctx, from: &str, src: &str) -> (Vec<Piece>, bool) {
    if scormcraft_core::html_nests_too_deeply(src) {
        cx.notes.push("A text block nests its elements too deeply and was left out.".into());
        return (Vec::new(), false);
    }
    let doc = Html::parse_fragment(src);
    let mut w = Walk { cx, path: from, title: "", html: String::new(), chars: 0, blocks: 0, rows: 0, centered: 0, open: 0, nest: 0, pieces: Vec::new(), notes: Vec::new(), too_long: false };
    w.walk(doc.root_element());
    w.flush();
    let Walk { pieces, notes, too_long, cx, .. } = w;
    cx.notes.extend(notes);
    (pieces, too_long)
}

/// Whether an inline style centres the text.
pub(crate) fn centered(style: &str) -> bool {
    style.chars().filter(|c| !c.is_whitespace()).collect::<String>().to_lowercase().contains("text-align:center")
}

pub(crate) fn is_safe_link(href: &str) -> bool {
    let lower = href.to_ascii_lowercase();
    lower.starts_with("https://") || lower.starts_with("http://") || lower.starts_with("mailto:")
}

/// Headings are already bold; avoid `<strong><strong>`.
fn strip_strong(s: &str) -> String {
    s.replace("<strong>", "").replace("</strong>", "")
}

fn piece_h(p: &Piece) -> f64 {
    match p {
        Piece::Text { height, .. } => *height,
        Piece::Image { .. } => IMAGE_H,
        Piece::Media { kind: MediaKind::Video, .. } => VIDEO_H,
        Piece::Media { kind: MediaKind::Audio, .. } => AUDIO_H,
        Piece::Download { .. } | Piece::Button { .. } => model::FILE_BUTTON_H,
        Piece::Aside { height, .. } => *height,
    }
}

/// A picture followed by its text, as one row; `aspect` is the picture's width over height.
/// Gives the pieces back when that is not what they are, or the row would not fit a slide.
pub(crate) fn beside(pieces: Vec<Piece>, aspect: f64, image_left: bool) -> Result<Piece, Vec<Piece>> {
    let [Piece::Image { src, alt }, rest @ ..] = pieces.as_slice() else { return Err(pieces) };
    let room = model::BODY_END - model::BODY_Y;
    let image_h = (ASIDE_IMAGE_W / aspect).min(room).round();
    let mut text = rest.to_vec();
    let mut text_h = -GAP;
    for p in &mut text {
        let Piece::Text { html, height, .. } = p else { return Err(pieces) };
        let mut tag = false;
        let letters = html.chars().filter(|&c| { tag = c == '<' || (tag && c != '>'); !tag && c != '>' }).count() as f64;
        // The narrower column takes more lines than the full width the height was made for.
        *height += ((letters / ASIDE_CHARS - letters / CHARS_PER_LINE as f64).max(0.0)).ceil() * LINE_H;
        text_h += *height + GAP;
    }
    if text.is_empty() || text_h > room {
        return Err(pieces);
    }
    Ok(Piece::Aside { src: src.clone(), alt: alt.clone(), image_left, image_h, text, height: image_h.max(text_h) })
}

/// The block of one piece at `y`, `h` tall (media keep their own width).
fn piece_block(locale: &str, piece: Piece, y: f64, h: f64) -> Option<Block> {
    match piece {
        Piece::Text { html, center, .. } => {
            let b = model::body_block(locale, &html, y, h);
            Some(if center { model::centered(b) } else { b })
        }
        Piece::Image { src, alt } => model::image_block(locale, &src, &alt, y, IMAGE_W * h / IMAGE_H, h),
        Piece::Download { name, src } => model::file_button(locale, &name, &src, y),
        Piece::Button { label, action } => Some(model::row_button(locale, &label, action, y)),
        Piece::Media { kind, src, captions } => {
            // With subtitles the player shows their transcript beside the video: the block is wider by that much.
            let video_w = if captions.is_some() { model::CONTENT_W } else { VIDEO_W * h / VIDEO_H };
            let (w, mh) = if matches!(kind, MediaKind::Video) { (video_w, h) } else { (AUDIO_W, AUDIO_H) };
            model::media_block(kind, &src, captions, y, w, mh)
        }
        Piece::Aside { src, alt, image_left, image_h, text, .. } => {
            let image = model::image_block(locale, &src, &alt, 0.0, ASIDE_IMAGE_W, image_h)?;
            let mut text = place(locale, text, 0.0, MAX_SCROLL_H)?;
            hug(&mut text, false);
            Some(model::beside(image, text, ASIDE_TEXT_W, image_left, y, h))
        }
    }
}

/// Lay pieces out in one column from `y` down to `end`, on a single slide or layer; `None` if they do not fit.
/// A picture or video that would run off is shrunk to what is left (down to 120 px).
pub(crate) fn place(locale: &str, pieces: Vec<Piece>, mut y: f64, end: f64) -> Option<Vec<Block>> {
    let mut blocks = Vec::new();
    for piece in pieces {
        let mut h = piece_h(&piece);
        if matches!(piece, Piece::Image { .. } | Piece::Media { kind: MediaKind::Video, .. }) {
            h = h.min(end - y).max(120.0).min(piece_h(&piece));
        }
        if y + h > end {
            return None;
        }
        blocks.extend(piece_block(locale, piece, y, h));
        y += h + GAP;
    }
    Some(blocks)
}

/// The tallest column a scrolling panel takes; past it the text is too much to read in a layer.
pub(crate) const MAX_SCROLL_H: f64 = 2400.0;
/// The tallest a full-width picture is drawn.
const WIDE_IMAGE_H: f64 = 630.0;

/// Text takes its real height in a flow column; `wide` pictures take the column's width and their own shape.
pub(crate) fn hug(blocks: &mut [Block], wide: bool) {
    for b in blocks {
        let image = wide && matches!(b.kind, BlockKind::Image { .. });
        if image {
            (b.base.position.x, b.base.size.width, b.base.size.height) = (model::MARGIN, model::CONTENT_W, WIDE_IMAGE_H);
        }
        if image || matches!(b.kind, BlockKind::Text { .. }) {
            b.base.flow = Some(FlowItem { height: Some(Sizing::Hug), max_height: image.then_some(WIDE_IMAGE_H), ..Default::default() });
        }
    }
}

/// The picture's and the text's columns when a tab shows them side by side.
const TAB_IMAGE_W: f64 = 400.0;
const TAB_TEXT_W: f64 = model::CONTENT_W - TAB_IMAGE_W - GAP;

/// [`place`], but a column too tall for the room goes into a scroll panel that fills it,
/// unless it is huge (then `None`, and the caller keeps the text as plain sections).
/// `beside`: text and one picture that do not fit one under the other go side by side,
/// so the picture is not left out of sight below the fold.
pub(crate) fn place_or_scroll(locale: &str, pieces: Vec<Piece>, y: f64, end: f64, beside: bool) -> Option<Vec<Block>> {
    if let Some(mut blocks) = place(locale, pieces.clone(), y, end) {
        // A picture shrunk to a strip to fit is no better than one out of sight.
        if !beside || blocks.iter().all(|b| !matches!(b.kind, BlockKind::Image { .. }) || b.base.size.height >= IMAGE_H / 2.0) {
            hug(&mut blocks, false);
            return Some(blocks);
        }
    }
    let (images, texts): (Vec<Piece>, Vec<Piece>) = pieces.clone().into_iter().partition(|p| matches!(p, Piece::Image { .. }));
    let size = Size { width: model::CONTENT_W, height: end - y };
    if let (true, [Piece::Image { src, alt }], false) = (beside, images.as_slice(), texts.is_empty()) {
        let image = model::image_block(locale, src, alt, 0.0, TAB_IMAGE_W, (end - y).min(TAB_IMAGE_W * 0.75))?;
        let mut text = place(locale, texts, 0.0, MAX_SCROLL_H)?;
        hug(&mut text, false);
        // Lines at the narrower width: about 10.5 px a letter.
        let tall = text.iter().map(|b| b.base.size.height * model::CONTENT_W / TAB_TEXT_W).sum::<f64>() > end - y;
        let mut row = model::beside(image, text, TAB_TEXT_W, false, y, end - y);
        row.base.flow = Some(FlowItem { height: Some(Sizing::Hug), ..Default::default() });
        if !tall {
            return Some(vec![row]);
        }
        row.base.position = Position { x: 0.0, y: 0.0 };
        return Some(vec![model::scrolled(vec![row], Position { x: model::MARGIN, y }, size)]);
    }
    let mut blocks = place(locale, pieces, y, y + MAX_SCROLL_H)?;
    hug(&mut blocks, false);
    Some(vec![model::scrolled(blocks, Position { x: model::MARGIN, y }, size)])
}

/// How [`layout`] draws its slides.
#[derive(Clone, Copy, PartialEq)]
pub(crate) enum Layout {
    /// Every slide headed by the title, "(2)", "(3)"... on the ones it runs on to.
    Stage,
    /// Flow pages, which reflow on a phone. The title heads the first one, if `titled`;
    /// no heading is repeated or made up on the others.
    Page { titled: bool },
}

pub(crate) fn layout(locale: &str, title: &str, pieces: Vec<Piece>, style: Layout) -> Vec<Value> {
    let flow = style != Layout::Stage;
    let titled = style != Layout::Page { titled: false };
    let mut slides = Vec::new();
    let mut blocks = Vec::new();
    let mut y = if titled { model::BODY_Y } else { model::TITLE_Y };
    let mut part = 1;
    let heading = |part: usize| {
        let t = if title.is_empty() { "Page".to_owned() } else { title.to_owned() };
        if part == 1 || flow {
            t
        } else {
            format!("{t} ({part})")
        }
    };
    if titled {
        blocks.push(model::title_block(locale, &heading(1)));
    }
    // A slide with a picture beside its text is a flow page, so a phone puts one under the other.
    let mut aside = false;
    let finish = |part: usize, mut blocks: Vec<Block>, aside: bool| {
        if flow || aside {
            let headed = titled && (part == 1 || !flow);
            // A heading alone, or a page without one, sits in the middle.
            let middle = flow && (!headed || blocks.len() == 1);
            hug(&mut blocks, false);
            if headed {
                let room = model::BODY_Y - model::TITLE_Y - GAP;
                blocks[0].base.size.height = room;
                blocks[0].base.flow = Some(FlowItem { height: Some(Sizing::Hug), min_height: (blocks.len() > 1).then_some(room), ..Default::default() });
            }
            let mut page = model::page(blocks);
            if let BlockKind::Container { justify, .. } = &mut page.kind {
                *justify = middle.then_some(FlowJustify::Center);
            }
            blocks = vec![page];
        }
        model::content_slide(&heading(part), &blocks, None)
    };
    let heights: Vec<f64> = pieces.iter().map(piece_h).collect();
    for (i, piece) in pieces.into_iter().enumerate() {
        let h = heights[i];
        // A bold item title stays with what follows it, never alone at a slide's foot.
        let need = match (&piece, heights.get(i + 1)) {
            (Piece::Text { html, .. }, Some(next)) if html.starts_with("<p><strong>") => h + GAP + *next,
            _ => h,
        };
        if y + need > model::BODY_END && blocks.len() > usize::from(titled && (part == 1 || !flow)) {
            slides.push(finish(part, std::mem::take(&mut blocks), std::mem::take(&mut aside)));
            part += 1;
            (blocks, y) = if flow { (Vec::new(), model::TITLE_Y) } else { (vec![model::title_block(locale, &heading(part))], model::BODY_Y) };
        }
        aside |= matches!(piece, Piece::Aside { .. });
        let block = piece_block(locale, piece, y, h);
        if let Some(b) = block {
            blocks.push(b);
            y += h + GAP;
        }
    }
    slides.push(finish(part, blocks, aside));
    slides
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::archive::testing::zip_of;
    use crate::manifest::Manifest;
    use scormcraft_core::schema::{BlockKind, SlideKind};

    fn run(files: &[(&str, &str)], page: &str, title: &str) -> (Outcome, Ctx<'static>) {
        let mut owned: Vec<(&str, &[u8])> = files.iter().map(|(n, c)| (*n, c.as_bytes())).collect();
        owned.push(("imsmanifest.xml", b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>"));
        let pkg: &'static Package = Box::leak(Box::new(Package::read(&zip_of(&owned)).unwrap()));
        let manifest: &'static Manifest = Box::leak(Box::new(crate::manifest::read(pkg).unwrap()));
        let mut cx = Ctx::for_tests(pkg, manifest);
        let out = convert(&mut cx, title, page);
        (out, cx)
    }

    fn slides(o: Outcome) -> Vec<Value> {
        match o {
            Outcome::Slides(s) => s,
            Outcome::Preserve(why) => panic!("unexpected preserve: {why}"),
        }
    }

    #[test]
    fn spaces_around_inline_tags_never_glue_words() {
        let (_, mut cx) = run(&[("p/page.html", "<p>x</p>")], "p/page.html", "T");
        let shown = |html: &str| Html::parse_fragment(html).root_element().text().collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ");
        for source in [
            "uno<strong> </strong>due",
            "uno<strong>&nbsp;</strong>due",
            "uno<em> </em>due",
            "uno<strong><em>&nbsp;</em></strong>due",
            "uno<span> </span>due",
            "uno<strong> due</strong>",
            "uno<em>&nbsp;due</em>",
            "uno<a href=\"https://x.test/\"> due</a>",
            "<strong>uno</strong><u> </u>due",
            "uno <strong> </strong> due",
        ] {
            let (pieces, _) = fragment(&mut cx, "p/page.html", &format!("<p>{source}</p>"));
            let [Piece::Text { html, .. }] = &pieces[..] else { panic!("{source}: one text block") };
            assert_eq!(shown(html), "uno due", "{source} -> {html}");
            assert!(!html.contains("  "), "{source} -> {html}");
        }
        // No space appears where the source has none, nor at the start of a paragraph.
        for (source, want) in [("u<strong>no</strong>", "<p>u<strong>no</strong></p>"), ("<strong> uno</strong>", "<p><strong>uno</strong></p>")] {
            let (pieces, _) = fragment(&mut cx, "p/page.html", &format!("<p>{source}</p>"));
            let [Piece::Text { html, .. }] = &pieces[..] else { panic!("{source}: one text block") };
            assert_eq!(html, want, "{source}");
        }
    }

    #[test]
    fn static_page_becomes_text_and_image_blocks() {
        let page = r#"<html><head><title>T</title><script src="SCORM_API_wrapper.js"></script><script>doLMSInitialize()</script></head>
          <body onload="x()"><h1>Welcome</h1><h2>Why</h2><p>Hello <b>bold</b> <a href="javascript:alert(1)">bad</a> <a href="https://x.test/">ok</a></p>
          <ul><li>One</li><li>Two</li></ul><img src="img/a.png" alt="A"><img src="https://evil.test/x.png"><p onclick="x()">After</p></body></html>"#;
        let (out, cx) = run(&[("p/page.html", page), ("p/img/a.png", "png")], "p/page.html", "Welcome");
        let s = slides(out);
        assert_eq!(s.len(), 2, "text, image and a closing line overflow one slide");
        let json = serde_json::to_string(&s).unwrap();
        assert!(!json.contains("javascript:") && !json.contains("onclick") && !json.contains("<script"), "{json}");
        assert!(json.contains("<strong>Why</strong>") && json.contains("<li>One</li>") && json.contains("https://x.test/"));
        assert!(!json.contains("<strong>Welcome"), "duplicate title heading is dropped from the body");
        assert!(json.contains("scorm-import/1/a.png"));
        assert!(cx.notes.iter().any(|n| n.contains("evil.test")));
        assert_eq!(cx.assets.len(), 1);
    }

    #[test]
    fn long_pages_split_across_slides_that_validate() {
        let paras: String = (0..40).map(|i| format!("<p>Paragraph {i} {}</p>", "word ".repeat(40))).collect();
        let (out, _) = run(&[("a.html", &format!("<body>{paras}</body>"))], "a.html", "Long");
        let s = slides(out);
        assert!(s.len() > 1);
        let course = crate::model::course(crate::model::Draft {
            title: "T".into(),
            description: None,
            locale: "en".into(),
            scenes: vec![crate::model::scene("S", s)],
            pools: vec![],
            pass_percent: None,
            has_quiz: false,
        });
        let c = scormcraft_core::schema::Course::from_value(course).unwrap_or_else(|e| panic!("{e}"));
        assert!(c.slides().all(|s| matches!(s.kind, SlideKind::Content)));
        assert!(c.slides().flat_map(|s| s.base.blocks.iter()).any(|b| matches!(b.kind, BlockKind::Text { .. })));
    }

    #[test]
    fn interactive_or_empty_pages_are_preserved() {
        for body in [
            "<script>document.write('x')</script><p>hi</p>",
            "<iframe src='x.html'></iframe>",
            "<p>q</p><input type='text'>",
            "<canvas></canvas><p>hi</p>",
            "<div></div>",
        ] {
            let (out, _) = run(&[("a.html", &format!("<body>{body}</body>"))], "a.html", "T");
            assert!(matches!(out, Outcome::Preserve(_)), "{body}");
        }
        let (out, _) = run(&[], "gone.html", "T");
        assert!(matches!(out, Outcome::Preserve(_)));
    }

    #[test]
    fn text_height_counts_paragraph_margins_and_list_rows() {
        let (_, mut cx) = run(&[("a.html", "<body><p>x</p></body>")], "a.html", "T");
        let height = |cx: &mut Ctx, html: &str| match fragment(cx, "a.html", html).0.as_slice() {
            [Piece::Text { height, .. }] => *height,
            other => panic!("{} pieces", other.len()),
        };
        // Margins are not merged in the text box: each paragraph is about 44 px on top of its lines.
        assert!(height(&mut cx, "<p>a</p><p>b</p><p>c</p><p>d</p>") >= 4.0 * BLOCK_H);
        assert!(height(&mut cx, "<ul><li>a</li><li>b</li><li>c</li></ul>") >= 3.0 * LINE_H + BLOCK_H);
        // A long paragraph adds its lines to the margin.
        assert!(height(&mut cx, &format!("<p>{}</p>", "parola ".repeat(60))) >= 4.0 * LINE_H + BLOCK_H);
    }

    #[test]
    fn a_fully_centred_block_stays_centred() {
        let (_, mut cx) = run(&[("a.html", "<body><p>x</p></body>")], "a.html", "T");
        let centre = |cx: &mut Ctx, html: &str| match fragment(cx, "a.html", html).0.as_slice() {
            [Piece::Text { center, .. }] => *center,
            _ => panic!(),
        };
        assert!(centre(&mut cx, "<p style=\"text-align: center\">a</p><h2 style=\"TEXT-ALIGN:CENTER\">b</h2>"));
        assert!(!centre(&mut cx, "<p style=\"text-align:center\">a</p><p>b</p>"));
    }

    #[test]
    fn media_pieces_and_hidden_content() {
        let page = r#"<body><p style="display: none">secret</p><video><source src="m.mp4"></video><audio src="s.mp3"></audio></body>"#;
        let (out, _) = run(&[("a.html", page), ("m.mp4", "v"), ("s.mp3", "a")], "a.html", "T");
        let json = serde_json::to_string(&slides(out)).unwrap();
        assert!(!json.contains("secret"));
        assert!(json.contains("\"video\"") && json.contains("\"audio\""));
    }
}
