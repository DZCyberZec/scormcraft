//! Builders for the SCORMCraft course pieces the converters produce.
//!
//! Courses are assembled as JSON and decoded by `scormcraft-core`, so every
//! import goes through the same parsing and validation as a hand-edited
//! file. Blocks and questions are built as typed values first, which keeps
//! their shapes checked by the compiler.

use std::collections::BTreeMap;

use scormcraft_core::schema::{
    AcceptedAnswer, AnswerChoice, Block, BlockA11y, BlockKind, ButtonAction, ButtonActionType, ContainerLayout, FlowAlign, FlowItem, FontWeight, ImageBlockFit, Localized,
    FlowJustify, MatchPair, ObjectState, PlacedBox, Position, Question, QuestionBase, QuestionFeedback, QuestionKind, QuestionPlacement, Sides, Size, TextAlign, TextOverflow, TextStyle, TextTransform,
    VerticalAlign, Border, ScrollDirection, Shadow, Sizing,
};
use scormcraft_core::{CaptionSrc, Id, LocaleKey, MediaSrc};
use serde_json::{json, Value};

use crate::html::{CHARS_PER_LINE, GAP, LINE_H};

pub const STAGE_W: f64 = 1280.0;
pub const STAGE_H: f64 = 720.0;
pub const MARGIN: f64 = 80.0;
pub const CONTENT_W: f64 = STAGE_W - 2.0 * MARGIN;
/// Where the title block sits and how tall it is.
pub const TITLE_Y: f64 = 48.0;
pub const TITLE_H: f64 = 90.0;
/// First y available to body content below a title.
pub const BODY_Y: f64 = 160.0;
/// Content must end above this y.
pub const BODY_END: f64 = STAGE_H - 40.0;

pub const TITLE_FONT: f64 = 40.0;
pub const BODY_FONT: f64 = 22.0;

pub fn new_id(prefix: &str) -> String {
    Id::with_prefix(prefix).to_string()
}

/// A valid locale key for `raw` (`en_US` becomes `en-US`), or `en`.
pub fn locale_or_en(raw: &str) -> String {
    let fixed = raw.trim().replace('_', "-");
    LocaleKey::try_from(fixed.as_str()).map(|_| fixed).unwrap_or_else(|_| "en".into())
}

/// A localized string with one entry. `locale` must come from [`locale_or_en`].
pub fn loc<const MAX: usize>(locale: &str, text: impl Into<String>) -> Localized<MAX> {
    let map = LocaleKey::try_from(locale).map(|k| BTreeMap::from([(k, text.into())])).unwrap_or_default();
    Localized(map)
}

/// Truncate to at most `max` characters.
pub fn clip(s: &str, max: usize) -> String {
    s.chars().take(max).collect()
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

fn at(x: f64, y: f64, w: f64, h: f64) -> (Position, Size) {
    (Position { x, y }, Size { width: w, height: h })
}

fn text_block(locale: &str, html: &str, font: f64, bold: bool, (pos, size): (Position, Size)) -> Block {
    let kind = BlockKind::Text { content: loc(locale, html), style: Default::default() };
    let mut b = Block::new(pos, size, kind);
    if let BlockKind::Text { style, .. } = &mut b.kind {
        style.font_size = font;
        style.color = scormcraft_core::Color::hex("#333333");
        if bold {
            style.font_weight = scormcraft_core::schema::FontWeight::W700;
        }
    }
    b
}

/// A slide title: a bold paragraph, as the editor's own layouts do.
pub fn title_block(locale: &str, title: &str) -> Block {
    let html = format!("<p>{}</p>", escape(&clip(title, 300)));
    text_block(locale, &html, TITLE_FONT, true, at(MARGIN, TITLE_Y, CONTENT_W, TITLE_H))
}

/// Body text of the given height at `y`. `html` must already be sanitised.
pub fn body_block(locale: &str, html: &str, y: f64, h: f64) -> Block {
    let mut b = text_block(locale, html, BODY_FONT, false, at(MARGIN, y, CONTENT_W, h));
    // The height is an estimate: an import cannot measure, so a last line past the box is shown, not cut.
    if let BlockKind::Text { style, .. } = &mut b.kind {
        style.overflow = Some(TextOverflow::ExpandY);
    }
    b
}

/// A centred title for a slide that is only a heading.
pub fn centered(mut b: Block) -> Block {
    if let BlockKind::Text { style, .. } = &mut b.kind {
        style.text_align = TextAlign::Center;
    }
    b
}

pub fn image_block(locale: &str, src: &str, alt: &str, y: f64, w: f64, h: f64) -> Option<Block> {
    let src = MediaSrc::try_from(src).ok()?;
    let kind = BlockKind::Image { src, alt: loc(locale, clip(alt, 1000)), fit: ImageBlockFit::Contain, filter: None, crop: None };
    Some(Block::new(Position { x: ((STAGE_W - w) / 2.0).round(), y }, Size { width: w, height: h }, kind))
}

#[derive(Clone, Copy)]
pub enum MediaKind {
    Video,
    Audio,
}

pub fn media_block(kind: MediaKind, src: &str, captions: Option<BTreeMap<LocaleKey, CaptionSrc>>, y: f64, w: f64, h: f64) -> Option<Block> {
    let src = MediaSrc::try_from(src).ok()?;
    let kind = match kind {
        MediaKind::Video => BlockKind::Video { src, provider: Default::default(), autoplay: false, captions, chapters: Vec::new() },
        MediaKind::Audio => BlockKind::Audio { src, autoplay: false, voiceover: None, captions, show_on_canvas: Some(true) },
    };
    Some(Block::new(Position { x: ((STAGE_W - w) / 2.0).round(), y }, Size { width: w, height: h }, kind))
}

/// Height of a download button.
pub const FILE_BUTTON_H: f64 = 56.0;

/// A button "Download: <name>" that opens a course file (`src`, an asset path) in a new tab.
/// Its target is the bare asset path, so the export packages the file with the course.
pub fn file_button(locale: &str, name: &str, src: &str, y: f64) -> Option<Block> {
    let target = MediaSrc::try_from(src).ok()?.to_string();
    let label = format!("{}{}", tr(locale, "Scarica: ", "Download: "), clip(name, 60));
    Some(row_button(locale, &label, ButtonAction { kind: ButtonActionType::OpenUrl, target: Some(target) }, y))
}

/// A button on a line of its own, centred and as wide as its label.
pub fn row_button(locale: &str, label: &str, action: ButtonAction, y: f64) -> Block {
    let w = (label.chars().count() as f64 * 14.0 + 48.0).clamp(240.0, CONTENT_W).round();
    wide_button(locale, label, action, (Position { x: ((STAGE_W - w) / 2.0).round(), y }, Size { width: w, height: FILE_BUTTON_H }))
}

fn wide_button(locale: &str, label: &str, action: ButtonAction, place: (Position, Size)) -> Block {
    let mut b = button(locale, label, label, Some(action), place);
    // Reflowed on a phone a button is as tall as its label unless told.
    b.base.flow = Some(FlowItem { min_height: Some(FILE_BUTTON_H), ..Default::default() });
    b
}

/// A full-width sandboxed HTML embed.
pub fn embed_block(html: &str, y: f64, h: f64) -> Block {
    Block::new(Position { x: 0.0, y }, Size { width: STAGE_W, height: h }, BlockKind::Embed { html: html.to_owned() })
}

pub fn escape(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

// ---------------------------------------------------------------------------
// Quiz and tab slides
// ---------------------------------------------------------------------------

/// Width of a placed answer's box, and how many characters of text fit a line of it.
const ANSWER_W: f64 = 900.0;
const ANSWER_CHARS: usize = 70;
const ANSWER_GAP: f64 = 12.0;
const BUTTON_H: f64 = 48.0;
/// Tab buttons' row, and the y where a tab's content starts. At least 44 px, a finger's size.
const TAB_H: f64 = 56.0;
pub const TAB_CONTENT_Y: f64 = BODY_Y + TAB_H + 2.0 * GAP;
/// A tab's label shows at most this many characters; the whole of it is the button's accessible name.
pub const TAB_LABEL_MAX: usize = 28;
/// An accordion header's icon: open or closed (the button's own icon).
const ACCORDION_ICON_OPEN: &str = "chevron-down";
const ACCORDION_ICON_CLOSED: &str = "plus";
/// The bubble a point of a picture opens, and the space inside it.
const BUBBLE_W: f64 = 440.0;
const BUBBLE_PAD: f64 = 16.0;
/// Flip cards: the widest one (a phone's page, 480 wide, still holds it) and the space inside it.
const CARD_MAX_W: f64 = 360.0;
const CARD_PAD: f64 = 12.0;

fn lines(text: &str, per_line: usize) -> f64 {
    text.chars().count().div_ceil(per_line).max(1) as f64
}

/// A button. Colours are the importer's to set from the course theme, by `name`.
pub fn button(locale: &str, label: &str, name: &str, action: Option<ButtonAction>, (pos, size): (Position, Size)) -> Block {
    let style = TextStyle {
        font_family: "var(--pd-font-body)".into(),
        // 22 stage px stay 16 px or more on a phone's page, laid out 480 wide.
        font_size: 22.0,
        font_weight: FontWeight::W700,
        text_align: TextAlign::Center,
        vertical_align: VerticalAlign::Center,
        color: scormcraft_core::Color::hex("#ffffff"),
        ..Default::default()
    };
    let mut b = Block::new(pos, size, BlockKind::Button { label: loc(locale, clip(label, 200)), style: Some(style), action, icon: None });
    b.base.name = Some(name.into());
    b
}

/// Italian for an `it` locale, English otherwise: the names the author sees in the editor.
pub fn tr<'a>(locale: &str, it: &'a str, en: &'a str) -> &'a str {
    if is_italian(locale) { it } else { en }
}

pub fn is_italian(locale: &str) -> bool {
    locale.split('-').next() == Some("it")
}

/// Visible name of a tab button; the importer paints idle tabs by this prefix (see `idle_tab`).
fn tab_name(locale: &str, label: &str, active: bool) -> String {
    let p = if active { tr(locale, "Scheda attiva: ", "Active tab: ") } else { idle_tab_prefix(locale) };
    clip(&format!("{p}{label}"), 255)
}

pub fn idle_tab_prefix(locale: &str) -> &'static str {
    tr(locale, "Scheda: ", "Tab: ")
}

fn submit_label(locale: &str) -> &'static str {
    match locale.split('-').next().unwrap_or("") {
        "it" => "Invia",
        "es" => "Enviar",
        "fr" => "Valider",
        "de" => "Absenden",
        "pt" => "Enviar",
        "nl" => "Indienen",
        "id" => "Kirim",
        "pl" => "Wyślij",
        "tr" => "Gönder",
        "ja" => "送信",
        "ko" => "제출",
        "zh" => "提交",
        "vi" => "Gửi",
        "th" => "ส่ง",
        _ => "Submit",
    }
}

/// A multiple-choice quiz slide that asks its question on the slide: the
/// title (if any), the `intro` blocks and the prompt as text blocks, each answer in a box under
/// them, and a Submit button. `None` when it would not fit the stage, even with the answers
/// across its whole width.
pub fn placed_quiz_slide(locale: &str, name: &str, title: Option<&str>, intro: Vec<Block>, prompt: &str, answers: &[String], question: &Question) -> Option<Value> {
    // Tighter the second time: wider answers, and less room under a title of one line.
    let close = if title.is_some_and(|t| t.chars().count() <= 50) { TITLE_Y + 72.0 } else { BODY_Y };
    [(ANSWER_W, ANSWER_CHARS, BODY_Y), (CONTENT_W, CHARS_PER_LINE, close)].into_iter().find_map(|fit| quiz_at(locale, name, title, intro.clone(), prompt, answers, question, fit))
}

#[allow(clippy::too_many_arguments)]
fn quiz_at(locale: &str, name: &str, title: Option<&str>, intro: Vec<Block>, prompt: &str, answers: &[String], question: &Question, (answer_w, answer_chars, body_y): (f64, usize, f64)) -> Option<Value> {
    let mut blocks = Vec::new();
    let mut y = TITLE_Y;
    if let Some(t) = title {
        let mut heading = title_block(locale, t);
        heading.base.size.height = heading.base.size.height.min(body_y - TITLE_Y - 8.0);
        blocks.push(heading);
        y = body_y;
    }
    for mut b in intro {
        b.base.position.y = y;
        y += b.base.size.height + GAP;
        blocks.push(b);
    }
    let h = lines(prompt, CHARS_PER_LINE) * LINE_H + GAP;
    blocks.push(body_block(locale, &format!("<p>{}</p>", escape(&clip(prompt, 4000))), y, h));
    y += h + GAP;
    let mut boxes = Vec::new();
    for a in answers {
        let h = (lines(a, answer_chars) * LINE_H + 16.0).max(BUTTON_H);
        boxes.push(PlacedBox { position: Position { x: MARGIN, y }, size: Size { width: answer_w, height: h } });
        y += h + ANSWER_GAP;
    }
    y += GAP - ANSWER_GAP;
    if y + BUTTON_H > BODY_END {
        return None;
    }
    let action = ButtonAction { kind: ButtonActionType::Submit, target: None };
    blocks.push(button(locale, submit_label(locale), tr(locale, "Pulsante Invia", "Submit button"), Some(action), at(MARGIN, y, 180.0, BUTTON_H)));
    let style = TextStyle { font_family: "var(--pd-font-body)".into(), font_size: BODY_FONT, color: scormcraft_core::Color::hex("#333333"), ..Default::default() };
    let mut q = question.clone();
    q.base.placement = Some(Box::new(QuestionPlacement { choices: boxes, style: Some(style), accent: None }));
    let mut slide = quiz_slide(name, &q);
    slide["blocks"] = json!(blocks);
    Some(slide)
}

/// One tab: the button's label and the blocks its layer shows.
pub struct Tab {
    pub label: String,
    pub blocks: Vec<Block>,
}

/// A flow column at the stage's corner holding `children` one under the other, as
/// the title sits on a slide. Being a flow root, it makes the slide, or the layer, reflow
/// on a phone held upright (decision 0004), where absolutely placed blocks would be tiny.
pub fn page(children: Vec<Block>) -> Block {
    let mut b = column(children, Position { x: 0.0, y: 0.0 }, Size { width: STAGE_W, height: STAGE_H });
    if let BlockKind::Container { padding_sides, .. } = &mut b.kind {
        *padding_sides = Some(Sides { top: TITLE_Y, right: MARGIN, bottom: 0.0, left: MARGIN });
    }
    b
}

/// A flow column: `children` one under the other, centred.
pub fn column(children: Vec<Block>, position: Position, size: Size) -> Block {
    flow(ContainerLayout::Column, children, position, size, GAP)
}

fn flow(layout: ContainerLayout, children: Vec<Block>, position: Position, size: Size, gap: f64) -> Block {
    let kind = BlockKind::Container {
        layout,
        cols: 12,
        gutter: 16.0,
        padding: 0.0,
        children,
        gap: Some(gap),
        row_gap: None,
        column_gap: None,
        padding_sides: None,
        align: (layout == ContainerLayout::Column).then_some(FlowAlign::Center),
        justify: None,
        wrap: layout == ContainerLayout::Row,
        columns: None,
        clip_content: false,
    };
    Block::new(position, size, kind)
}

/// A picture and a column of text side by side, the shape the builder calls "image and text":
/// a wrapping row, so on a phone one goes under the other.
pub fn beside(image: Block, mut text: Vec<Block>, text_w: f64, image_left: bool, y: f64, h: f64) -> Block {
    // The pieces were placed for the full width.
    for b in &mut text {
        (b.base.position.x, b.base.size.width) = (0.0, text_w);
    }
    let mut text = column(text, Position { x: 0.0, y: 0.0 }, Size { width: text_w, height: h });
    text.base.flow = Some(FlowItem { height: Some(Sizing::Hug), ..Default::default() });
    let children = if image_left { vec![image, text] } else { vec![text, image] };
    flow(ContainerLayout::Row, children, Position { x: MARGIN, y }, Size { width: CONTENT_W, height: h }, GAP)
}

/// Tab buttons (a wrapping row, edge to edge) or accordion headers (a column): a `tablist`.
fn tab_list(buttons: Vec<Block>, label: &str, accordion: bool, rows: usize) -> Block {
    let (layout, under) = if accordion { (ContainerLayout::Column, 0.0) } else { (ContainerLayout::Row, GAP) };
    let size = Size { width: CONTENT_W, height: rows as f64 * TAB_H + under };
    let mut b = flow(layout, buttons, Position { x: 0.0, y: 0.0 }, size, 0.0);
    if let BlockKind::Container { padding_sides, .. } = &mut b.kind {
        *padding_sides = Some(Sides { top: 0.0, right: 0.0, bottom: under, left: 0.0 });
    }
    b.base.a11y = Some(BlockA11y { role: Some("tablist".into()), aria_label: Some(clip(label, 255)), ..Default::default() });
    b
}

/// A tab label as its button shows it: cut to 28 characters with an ellipsis.
fn tab_label(label: &str) -> String {
    let label = label.trim();
    if label.chars().count() <= TAB_LABEL_MAX {
        label.to_owned()
    } else {
        format!("{}\u{2026}", clip(label, TAB_LABEL_MAX - 1).trim_end())
    }
}

/// Buttons per row: as many as leave the longest label two lines, with the rows of equal length.
fn tabs_per_row(labels: &[String]) -> usize {
    let n = labels.len().max(1);
    // A label is bigger than 10 px a letter at 22 px: room for two lines of 12.
    let longest = labels.iter().map(|l| tab_label(l).chars().count() + 2).max().unwrap_or(0);
    let need = longest.div_ceil(2) as f64 * 12.0 + 16.0;
    let fit = (((CONTENT_W + GAP) / (need + GAP)) as usize).clamp(1, n);
    n.div_ceil(n.div_ceil(fit))
}

/// The y where a tab's content starts under the rows of buttons that `labels` need.
pub fn tab_content_y(labels: &[String]) -> f64 {
    let rows = labels.len().max(1).div_ceil(tabs_per_row(labels));
    TAB_CONTENT_Y + (rows - 1) as f64 * (TAB_H + GAP)
}

/// A tab's button or accordion header: role `tab`, `aria-selected` when it is the one shown,
/// the whole label as its name. A tab is in capitals and at least `min_w` wide.
fn tab_button(locale: &str, label: &str, selected: bool, accordion: bool, (w, min_w): (f64, f64)) -> Block {
    let shown = if accordion { label.trim().to_owned() } else { tab_label(label) };
    let mut b = button(locale, &shown, &tab_name(locale, label, selected), None, (Position { x: 0.0, y: 0.0 }, Size { width: w, height: TAB_H }));
    if let BlockKind::Button { icon, style: Some(style), .. } = &mut b.kind {
        style.font_family = "var(--pd-font-heading)".into();
        // Two lines of a long label fit the row's height.
        style.line_height = 1.2;
        if accordion {
            *icon = Some(if selected { ACCORDION_ICON_OPEN } else { ACCORDION_ICON_CLOSED }.into());
            style.text_align = TextAlign::Left;
            style.inset = Some(Sides { top: 10.0, right: GAP, bottom: 10.0, left: GAP });
        } else {
            style.text_transform = TextTransform::Uppercase;
        }
    }
    b.base.a11y = Some(BlockA11y { role: Some("tab".into()), selected: Some(selected), aria_label: Some(clip(label, 255)), ..Default::default() });
    // Reflowed on a phone a button is as tall as its label unless told: a tab keeps a finger's height.
    b.base.flow = Some(FlowItem { width: Some(Sizing::Fill), min_width: (!accordion).then_some(min_w), min_height: Some(TAB_H), ..Default::default() });
    b
}

/// A slide with tabs (a bar across the top) or an accordion (headers one under the other,
/// all closed at first), and a layer per item that its button shows (hiding the others).
/// Each layer repeats the title and all the buttons with its own marked, and hides the
/// slide's own, so it can reflow on a phone; an accordion's open header closes it again.
/// A long label is cut on a tab (the whole of it is the button's name).
pub fn tabs_slide(locale: &str, name: &str, title: &str, tabs: Vec<Tab>, accordion: bool) -> Value {
    let labels: Vec<String> = tabs.iter().map(|t| t.label.clone()).collect();
    let n = labels.len();
    let per_row = if accordion { 1 } else { tabs_per_row(&labels) };
    let w = (CONTENT_W / per_row as f64).floor();
    // A single row may break on a phone (four tabs make two rows of two); rows stay as laid out.
    let min_w = if per_row < n { w } else { w.min(200.0) };
    let heading = || {
        let mut t = title_block(locale, title);
        t.base.size.height = BODY_Y - TITLE_Y - GAP;
        t
    };
    let layer_ids: Vec<String> = labels.iter().map(|_| new_id("layer")).collect();
    let (mut layers, mut triggers) = (Vec::new(), Vec::new());
    // The buttons of `range`, with `open` marked; each shows its layer, or closes the open one.
    let mut buttons = |open: Option<usize>, range: std::ops::Range<usize>| -> Block {
        let rows = range.len().div_ceil(per_row);
        let list = range
            .map(|j| {
                let b = tab_button(locale, &labels[j], open == Some(j), accordion, (w, min_w));
                let action = match (open == Some(j), accordion) {
                    (false, _) => Some(("showLayer", tr(locale, "Mostra scheda: ", "Show tab: "))),
                    (true, true) => Some(("hideLayer", tr(locale, "Chiudi scheda: ", "Close tab: "))),
                    (true, false) => None,
                };
                if let Some((kind, verb)) = action {
                    triggers.push(json!({
                        "id": new_id("trigger"),
                        "name": clip(&format!("{verb}{}", labels[j]), 255),
                        "event": { "type": "click", "targetId": b.id() },
                        "actions": [{ "type": kind, "layerId": layer_ids[j] }],
                    }));
                }
                b
            })
            .collect();
        tab_list(list, title, accordion, rows)
    };
    let base = page(vec![heading(), buttons(None, 0..n)]);
    // A layer covers the slide and takes the clicks, so it carries the whole page
    // itself; triggers live on the slide.
    for (i, tab) in tabs.into_iter().enumerate() {
        let mut body = vec![buttons(Some(i), 0..if accordion { i + 1 } else { n })];
        body.extend(tab.blocks);
        if accordion {
            if i + 1 < n {
                body.push(buttons(Some(i), i + 1..n));
            }
            // Headers and content too tall for the slide scroll together, as the Rise page does.
            if body.iter().map(|b| b.base.size.height + GAP).sum::<f64>() > BODY_END - BODY_Y {
                body = vec![scrolled(body, Position { x: MARGIN, y: BODY_Y }, Size { width: CONTENT_W, height: BODY_END - BODY_Y })];
            }
        }
        body.insert(0, heading());
        layers.push(json!({ "id": layer_ids[i], "name": slide_name(&labels[i]), "blocks": [page(body)], "visible": !accordion && i == 0, "hideOtherLayers": true, "hideBaseObjects": true }));
    }
    let mut slide = content_slide(name, &[base], None);
    slide["layers"] = json!(layers);
    slide["triggers"] = json!(triggers);
    slide
}

/// One flip card: the blocks of each face, one under the other.
pub struct Card {
    pub front: Vec<Block>,
    pub back: Vec<Block>,
}

/// A text block's height in a box `width` wide, from its words (an import can't measure).
fn text_height(b: &Block, width: f64) -> f64 {
    let BlockKind::Text { content, .. } = &b.kind else { return b.base.size.height };
    let mut tag = false;
    let chars = content.0.values().next().map_or(0, |html| {
        html.chars().filter(|&c| { tag = c == '<' || (tag && c != '>'); !tag && c != '>' }).count()
    });
    // Paragraphs and list rows each start a line of their own.
    let rows = content.0.values().next().map_or(1, |h| h.matches("<p").count() + h.matches("<li").count()).max(1);
    ((chars as f64 / (width / 10.5)).ceil() + rows as f64 - 1.0).max(1.0) * LINE_H + GAP / 2.0
}

/// Stack `blocks` in a column `width` wide from `(x, y)`: text at its estimated height,
/// pictures and video 16:9. The y under the last one.
fn stack(blocks: &mut [Block], x: f64, mut y: f64, width: f64) -> f64 {
    for b in blocks {
        let h = match b.kind {
            BlockKind::Image { .. } | BlockKind::Video { .. } => (width * 9.0 / 16.0).round(),
            BlockKind::Text { .. } => text_height(b, width),
            _ => b.base.size.height,
        };
        b.base.position = Position { x, y };
        b.base.size = Size { width, height: h };
        y += h + GAP / 2.0;
    }
    y
}

/// A vertical scroll panel holding `blocks` in a flow column, so they reflow on a phone.
pub fn scrolled(blocks: Vec<Block>, position: Position, size: Size) -> Block {
    let inner = column(blocks, Position { x: 0.0, y: 0.0 }, size);
    let kind = BlockKind::ScrollPanel { inner_blocks: vec![inner], scroll_direction: ScrollDirection::Vertical, show_scrollbar: true };
    Block::new(position, size, kind)
}

/// Name prefix of a card's flip button; the importer leaves these see-through (see `Look::style`).
pub fn flip_prefix(locale: &str) -> &'static str {
    tr(locale, "Gira carta ", "Flip card ")
}

/// A slide of cards side by side, each showing its front until clicked: the whole card is a
/// button (its "selected" state toggles on every click) that swaps the faces. Also returns
/// the cards' ids, in order.
pub fn cards_slide(locale: &str, name: &str, title: &str, cards: Vec<Card>) -> (Value, Vec<String>) {
    let cols = cards.len().clamp(1, 4) as f64;
    let w = ((CONTENT_W - (cols - 1.0) * GAP) / cols).floor().min(CARD_MAX_W);
    let mut cards = cards;
    let mut h: f64 = 0.0;
    for c in &mut cards {
        for face in [&mut c.front, &mut c.back] {
            h = h.max(stack(face, CARD_PAD, CARD_PAD, w - 2.0 * CARD_PAD));
        }
    }
    let h = (h + TAB_H).max(320.0).round();
    // A face that is only a picture is covered by it, down to the flip label.
    for face in cards.iter_mut().flat_map(|c| [&mut c.front, &mut c.back]) {
        if let [b] = face.as_mut_slice() {
            if let BlockKind::Image { fit, .. } = &mut b.kind {
                *fit = ImageBlockFit::Cover;
                (b.base.position, b.base.size) = (Position { x: 0.0, y: 0.0 }, Size { width: w, height: h - TAB_H });
                b.base.flow = None;
            }
        }
    }
    let (mut triggers, mut ids, mut boxes) = (Vec::new(), Vec::new(), Vec::new());
    for (i, card) in cards.into_iter().enumerate() {
        let n = i + 1;
        let flip_name = format!("{}{n}", flip_prefix(locale));
        // Over a player the button keeps to the foot of the card, so its controls stay reachable.
        let player = card.front.iter().chain(&card.back).any(|b| matches!(b.kind, BlockKind::Video { .. } | BlockKind::Audio { .. }));
        let top = if player { h - TAB_H } else { 0.0 };
        let mut flip = button(locale, &format!("\u{21bb} {flip_name}"), &flip_name, None, at(0.0, top, w, h - top));
        if let BlockKind::Button { style: Some(style), .. } = &mut flip.kind {
            (style.font_size, style.vertical_align) = (18.0, VerticalAlign::Bottom);
            style.inset = Some(Sides { top: 0.0, right: 0.0, bottom: CARD_PAD, left: 0.0 });
        }
        let back_label = format!("\u{21bb} {}", tr(locale, "Torna al fronte", "Back to the front"));
        flip.base.states = vec![ObjectState { name: "selected".into(), overrides: Some(BTreeMap::from([("label".to_owned(), json!(back_label))])), enter_animation: None, exit_animation: None }];
        let (front, mut back) = (card.front, card.back);
        back.iter_mut().for_each(|b| b.base.initial_state = "hidden".into());
        for (state, shown, hidden) in [("selected", &back, &front), ("normal", &front, &back)] {
            let actions: Vec<Value> = hidden
                .iter()
                .map(|b| (b, "hidden"))
                .chain(shown.iter().map(|b| (b, "normal")))
                .map(|(b, s)| json!({ "type": "setState", "targetId": b.id(), "state": s }))
                .collect();
            triggers.push(json!({ "id": new_id("trigger"), "name": clip(&format!("{flip_name}: {state}"), 255), "event": { "type": "stateChange", "targetId": flip.id(), "state": state }, "actions": actions }));
        }
        let kind = BlockKind::Container {
            layout: ContainerLayout::Free,
            cols: 12,
            gutter: 0.0,
            padding: 0.0,
            children: front.into_iter().chain(back).chain([flip]).collect(),
            gap: None,
            row_gap: None,
            column_gap: None,
            padding_sides: None,
            align: None,
            justify: None,
            wrap: false,
            columns: None,
            clip_content: true,
        };
        let mut b = Block::new(Position { x: 0.0, y: 0.0 }, Size { width: w, height: h }, kind);
        b.base.name = Some(format!("{}{n}", tr(locale, "Carta ", "Card ")));
        b.base.fill = Some(scormcraft_core::Color::hex("#ffffff"));
        b.base.border = Some(Border { width: 1.0, color: scormcraft_core::Color::hex("#d5dbe4"), style: Default::default(), radius: 12.0, radii: None });
        // Its children sit at fixed places: reflowed, the card keeps its size.
        b.base.flow = Some(FlowItem { width: Some(Sizing::Fixed(w)), height: Some(Sizing::Fixed(h)), ..Default::default() });
        ids.push(b.id().to_string());
        boxes.push(b);
    }
    let rows = (boxes.len() as f64 / cols).ceil();
    let size = Size { width: CONTENT_W, height: rows * h + (rows - 1.0) * GAP };
    let mut grid = flow(ContainerLayout::Row, boxes, Position { x: MARGIN, y: BODY_Y }, size, GAP);
    if let BlockKind::Container { justify, .. } = &mut grid.kind {
        *justify = Some(FlowJustify::Center);
    }
    if size.height > BODY_END - BODY_Y {
        grid.base.position = Position { x: 0.0, y: 0.0 };
        grid = scrolled(vec![grid], Position { x: MARGIN, y: BODY_Y }, Size { width: CONTENT_W, height: BODY_END - BODY_Y });
    }
    let mut heading = title_block(locale, title);
    heading.base.size.height = BODY_Y - TITLE_Y - GAP;
    let mut slide = content_slide(name, &[page(vec![heading, grid])], None);
    slide["triggers"] = json!(triggers);
    (slide, ids)
}

/// A slide with its text on a picture: the picture behind, a veil of `veil` colour at
/// `alpha` over it, and the text (white, see `Look::apply`) in the middle.
pub fn picture_slide(locale: &str, name: &str, title: Option<&str>, mut blocks: Vec<Block>, src: &str, veil: &str, alpha: f64) -> Value {
    let y = if title.is_some() { BODY_Y } else { TITLE_Y };
    let fits = blocks.iter().map(|b| b.base.size.height + GAP).sum::<f64>() <= BODY_END - y;
    if !fits {
        blocks = vec![scrolled(blocks, Position { x: MARGIN, y }, Size { width: CONTENT_W, height: BODY_END - y })];
    }
    if let Some(t) = title {
        let mut t = title_block(locale, t);
        t.base.size.height = BODY_Y - TITLE_Y - GAP;
        blocks.insert(0, t);
    }
    let mut root = page(blocks);
    if let BlockKind::Container { justify, .. } = &mut root.kind {
        *justify = fits.then_some(FlowJustify::Center);
    }
    let mut slide = content_slide(name, &[root], None);
    slide["backgroundStack"] = json!({ "layers": [{ "kind": "image", "src": src, "fit": "cover" }, { "kind": "color", "value": veil, "opacity": alpha }], "mode": "replace" });
    slide
}

/// A point on a picture: where it is (percent of the picture), its name and what its layer shows.
pub struct Point {
    pub x: f64,
    pub y: f64,
    pub label: String,
    pub blocks: Vec<Block>,
}

/// Round numbered markers' diameter, a finger's size at least.
const MARKER_D: f64 = 48.0;

/// Name prefix of a marker button; the importer paints these round (see `Look::style`).
pub fn marker_prefix(locale: &str) -> &'static str {
    tr(locale, "Punto ", "Point ")
}

/// Name of a layer's Close button.
pub fn close_prefix(locale: &str) -> &'static str {
    tr(locale, "Chiudi", "Close")
}

/// Whether a button's `name` is a tab's.
pub fn is_tab_name(locale: &str, name: &str) -> bool {
    name.starts_with(idle_tab_prefix(locale)) || name.starts_with(tr(locale, "Scheda attiva: ", "Active tab: "))
}

/// A slide with a picture and a round numbered marker on each point (at its percent of the
/// picture), and a layer per point that its marker shows: a bubble beside the point with the
/// point's blocks and a Close button, over the picture. `aspect` is the picture's width over height.
/// `None` when the picture's source is not safe.
pub fn labeled_graphic_slide(locale: &str, name: &str, title: &str, (src, aspect): (&str, f64), points: Vec<Point>) -> Option<Value> {
    let h = (BODY_END - BODY_Y).min(CONTENT_W / aspect);
    let w = (h * aspect).round();
    let mut picture = image_block(locale, src, "", BODY_Y, w, h)?;
    let left = picture.base.position.x;
    // The picture and its markers are one drawing, which a phone shrinks whole under the title.
    picture.base.position = Position { x: 0.0, y: 0.0 };
    let mut base = vec![picture];
    let (mut layers, mut triggers) = (Vec::new(), Vec::new());
    let mut on_click = |target: &Block, action: Value, label: String| {
        triggers.push(json!({ "id": new_id("trigger"), "name": clip(&label, 255), "event": { "type": "click", "targetId": target.id() }, "actions": [action] }));
    };
    for (i, p) in points.into_iter().enumerate() {
        let (x, y) = (left + p.x / 100.0 * w - MARKER_D / 2.0, BODY_Y + p.y / 100.0 * h - MARKER_D / 2.0);
        let place = at((x - left).clamp(0.0, w - MARKER_D).round(), (y - BODY_Y).clamp(0.0, h - MARKER_D).round(), MARKER_D, MARKER_D);
        let label = if p.label.is_empty() { format!("{}{}", marker_prefix(locale), i + 1) } else { p.label };
        let mut marker = button(locale, &(i + 1).to_string(), &clip(&format!("{}{}: {label}", marker_prefix(locale), i + 1), 255), None, place);
        marker.base.a11y = Some(BlockA11y { aria_label: Some(clip(&label, 255)), ..Default::default() });
        let layer_id = new_id("layer");
        on_click(&marker, json!({ "type": "showLayer", "layerId": layer_id }), format!("{}{label}", tr(locale, "Mostra punto: ", "Show point: ")));
        let mut close = button(locale, close_prefix(locale), close_prefix(locale), None, at(0.0, 0.0, 200.0, TAB_H));
        close.base.flow = Some(FlowItem { min_height: Some(TAB_H), ..Default::default() });
        on_click(&close, json!({ "type": "hideLayer", "layerId": layer_id }), format!("{}{label}", tr(locale, "Chiudi punto: ", "Close point: ")));
        let inner = BUBBLE_W - 2.0 * BUBBLE_PAD;
        let mut shown = p.blocks;
        let room = BODY_END - BODY_Y - 2.0 * BUBBLE_PAD - TAB_H - GAP;
        let text_h = stack(&mut shown, 0.0, 0.0, inner);
        let body_h = text_h.min(room);
        let bh = (body_h + GAP + TAB_H + 2.0 * BUBBLE_PAD).round();
        // Beside the point (clear of its marker), on the side that has room, inside the slide.
        let (cx, cy) = (x + MARKER_D / 2.0, y + MARKER_D / 2.0);
        let bx = if cx + MARKER_D + BUBBLE_W <= STAGE_W - GAP { cx + MARKER_D } else { (cx - MARKER_D - BUBBLE_W).max(GAP) }.round();
        let by = (cy - bh / 2.0).min(BODY_END - bh).max(BODY_Y).round();
        // The builder tells content from the title by y: keep the slide's own coordinates.
        shown.iter_mut().for_each(|b| b.base.position = Position { x: bx + BUBBLE_PAD, y: by + BUBBLE_PAD + b.base.position.y });
        if text_h > room {
            shown = vec![scrolled(shown, Position { x: bx + BUBBLE_PAD, y: by + BUBBLE_PAD }, Size { width: inner, height: room })];
        }
        close.base.position = Position { x: bx + BUBBLE_PAD, y: by + BUBBLE_PAD + body_h + GAP };
        shown.push(close);
        let mut bubble = column(shown, Position { x: bx, y: by }, Size { width: BUBBLE_W, height: bh });
        if let BlockKind::Container { padding, .. } = &mut bubble.kind {
            *padding = BUBBLE_PAD;
        }
        bubble.base.fill = Some(scormcraft_core::Color::hex("#ffffff"));
        bubble.base.border = Some(Border { width: 1.0, color: scormcraft_core::Color::hex("#d5dbe4"), style: Default::default(), radius: 12.0, radii: None });
        bubble.base.shadow = Some(Shadow { offset_x: 0.0, offset_y: 8.0, blur: 24.0, spread: 0.0, color: scormcraft_core::Color::hex("#00000040"), inset: false });
        layers.push(json!({ "id": layer_id, "name": slide_name(&label), "blocks": [bubble], "visible": false, "hideOtherLayers": true, "hideBaseObjects": false }));
        base.push(marker);
    }
    let mut heading = title_block(locale, title);
    heading.base.size.height = BODY_Y - TITLE_Y - GAP;
    let drawing = flow(ContainerLayout::Free, base, Position { x: left, y: BODY_Y }, Size { width: w, height: h }, 0.0);
    let mut slide = content_slide(name, &[page(vec![heading, drawing])], None);
    slide["layers"] = json!(layers);
    slide["triggers"] = json!(triggers);
    Some(slide)
}

// ---------------------------------------------------------------------------
// Slides, scenes, course
// ---------------------------------------------------------------------------

pub fn content_slide(name: &str, blocks: &[Block], notes: Option<String>) -> Value {
    let mut s = json!({ "id": new_id("slide"), "name": slide_name(name), "type": "content", "blocks": blocks });
    if let Some(n) = notes.filter(|n| !n.is_empty()) {
        s["notes"] = json!(clip(&n, 5000));
    }
    s
}

pub fn quiz_slide(name: &str, question: &Question) -> Value {
    json!({ "id": new_id("slide"), "name": slide_name(name), "type": "quiz", "question": question })
}

#[allow(dead_code)] // for quiz pools; QTI tests are not drawn from a pool yet
pub fn pool_slide(name: &str, pool_id: &str) -> Value {
    json!({ "id": new_id("slide"), "name": slide_name(name), "type": "quiz-pool", "poolId": pool_id })
}

pub fn slide_name(name: &str) -> String {
    let n = clip(name.trim(), 255);
    if n.is_empty() {
        "Untitled slide".into()
    } else {
        n
    }
}

pub fn scene(name: &str, slides: Vec<Value>) -> Value {
    json!({ "id": new_id("scene"), "name": slide_name(name), "slides": slides })
}

#[allow(dead_code)] // for quiz pools; QTI tests are not drawn from a pool yet
pub fn pool(name: &str, questions: Vec<Question>) -> (String, Value) {
    let id = Id::new().to_string();
    let draw = questions.len();
    (id.clone(), json!({ "id": id, "name": slide_name(name), "questions": questions, "drawCount": draw }))
}

/// Everything a finished conversion hands to [`course`].
pub struct Draft {
    pub title: String,
    pub description: Option<String>,
    pub locale: String,
    pub scenes: Vec<Value>,
    pub pools: Vec<Value>,
    /// Pass threshold, 0..=100.
    pub pass_percent: Option<f64>,
    pub has_quiz: bool,
}

pub fn course(d: Draft) -> Value {
    let title = if d.title.trim().is_empty() { "Imported SCORM course".to_owned() } else { clip(d.title.trim(), 1000) };
    let mut c = json!({
        "id": Id::new().to_string(),
        "metadata": {
            "title": { (d.locale.clone()): title },
            "language": d.locale,
            "supportedLocales": [d.locale],
        },
        "scenes": d.scenes,
        "questionPools": d.pools,
    });
    if let Some(desc) = d.description.filter(|t| !t.trim().is_empty()) {
        c["metadata"]["description"] = json!({ (d.locale.clone()): clip(desc.trim(), 5000) });
    }
    if let Some(p) = d.pass_percent {
        c["scoring"] = json!({ "passingScore": p.clamp(0.0, 100.0) });
        if d.has_quiz {
            c["completion"] = json!({
                "courseRules": [{ "type": "allSlides" }, { "type": "scoreAtLeast", "minimum": p.clamp(0.0, 100.0) }],
                "logicOperator": "all",
            });
        }
    }
    c
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

/// Settings shared by every question built here.
pub struct Stem<'a> {
    pub locale: &'a str,
    pub prompt: &'a str,
    pub correct_feedback: Option<String>,
    pub incorrect_feedback: Option<String>,
}

fn base(s: &Stem) -> QuestionBase {
    let feedback = (s.correct_feedback.is_some() || s.incorrect_feedback.is_some()).then(|| QuestionFeedback {
        correct: s.correct_feedback.as_deref().map(|t| loc(s.locale, clip(t, 5000))),
        incorrect: s.incorrect_feedback.as_deref().map(|t| loc(s.locale, clip(t, 5000))),
    });
    QuestionBase {
        id: Id::new(),
        prompt: loc(s.locale, clip(s.prompt, 10_000)),
        points: 10.0,
        max_attempts: None,
        incorrect_points: 0.0,
        feedback,
        remediation: None,
        placement: None,
    }
}

/// A choice: text, whether it is correct, optional feedback.
pub struct Choice {
    pub text: String,
    pub correct: bool,
    pub feedback: Option<String>,
}

pub fn multiple_choice(s: &Stem, choices: Vec<Choice>, allow_multiple: bool) -> Question {
    let choices = choices
        .into_iter()
        .map(|c| AnswerChoice {
            id: Id::with_prefix("opt"),
            text: loc(s.locale, clip(&c.text, 2000)),
            correct: c.correct,
            feedback: c.feedback.map(|f| loc(s.locale, clip(&f, 5000))),
        })
        .collect();
    Question { base: base(s), kind: QuestionKind::MultipleChoice { choices, allow_multiple } }
}

pub fn true_false(s: &Stem, correct_answer: bool) -> Question {
    Question { base: base(s), kind: QuestionKind::TrueFalse { correct_answer } }
}

pub fn fill_in_blank(s: &Stem, answers: &[String], case_sensitive: bool) -> Question {
    let accepted_answers = answers.iter().map(|a| AcceptedAnswer { value: clip(a, 255), feedback: None }).collect();
    Question { base: base(s), kind: QuestionKind::FillInBlank { accepted_answers, case_sensitive } }
}

pub fn matching(s: &Stem, pairs: &[(String, String)]) -> Question {
    let pairs = pairs
        .iter()
        .map(|(p, m)| MatchPair {
            id: Id::with_prefix("pair"),
            prompt: loc(s.locale, clip(p, 2000)),
            matches: loc(s.locale, clip(m, 2000)),
            feedback: None,
        })
        .collect();
    Question { base: base(s), kind: QuestionKind::Matching { pairs } }
}

#[cfg(test)]
mod tests {
    use super::*;
    use scormcraft_core::schema::Course;

    fn stem() -> Stem<'static> {
        Stem { locale: "en", prompt: "Pick one", correct_feedback: Some("Yes".into()), incorrect_feedback: None }
    }

    #[test]
    fn builds_a_valid_course_of_every_slide_kind() {
        let choice = |t: &str, c| Choice { text: t.into(), correct: c, feedback: None };
        let mc = multiple_choice(&stem(), vec![choice("a", true), choice("b", false)], false);
        let in_pool = multiple_choice(&stem(), vec![choice("a", true), choice("b", false)], true);
        let (pool_id, pool) = pool("Exam", vec![in_pool, true_false(&stem(), true)]);
        let blocks = [
            title_block("en", "Hello <b>"),
            body_block("en", "<p>Body</p>", BODY_Y, 200.0),
            embed_block("<p>x</p>", 400.0, 200.0),
        ];
        let scene = scene(
            "Intro",
            vec![
                content_slide("Welcome", &blocks, Some("note".into())),
                quiz_slide("Q1", &mc),
                quiz_slide("Q2", &fill_in_blank(&stem(), &["x".into()], false)),
                quiz_slide("Q3", &matching(&stem(), &[("a".into(), "1".into()), ("b".into(), "2".into())])),
                pool_slide("Exam", &pool_id),
            ],
        );
        let v = course(Draft {
            title: "T".into(),
            description: Some("D".into()),
            locale: locale_or_en("en_US"),
            scenes: vec![scene],
            pools: vec![pool],
            pass_percent: Some(80.0),
            has_quiz: true,
        });
        let c = Course::from_value(v).unwrap_or_else(|e| panic!("{e}"));
        assert_eq!(c.metadata.language.as_str(), "en-US");
        assert_eq!(c.scoring.passing_score, 80.0);
        assert!(c.completion.is_some());
    }

    #[test]
    fn locale_fallback() {
        assert_eq!(locale_or_en("fr_CA"), "fr-CA");
        assert_eq!(locale_or_en("<bad>"), "en");
        assert_eq!(locale_or_en(""), "en");
    }

    #[test]
    fn image_src_must_be_safe() {
        assert!(image_block("en", "scorm-import/1/a.png", "", 0.0, 10.0, 10.0).is_some());
        assert!(image_block("en", "javascript:alert(1)", "", 0.0, 10.0, 10.0).is_none());
    }
}
