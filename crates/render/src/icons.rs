//! The bundled icon registry: a button's `icon` and a shape's `iconId` are keys into it.
//! Each icon is the inside of a 24x24 `<svg>` drawn with a 2px `currentColor` stroke.

/// The icon's SVG shapes, or `None` for a key this build does not know (nothing is drawn).
pub fn markup(id: &str) -> Option<&'static str> {
    Some(match id {
        "check" => r#"<path d="M20 6 9 17l-5-5"/>"#,
        "chevron-right" => r#"<path d="m9 18 6-6-6-6"/>"#,
        "chevron-down" => r#"<path d="m6 9 6 6 6-6"/>"#,
        "play" => r#"<path d="M6 3 20 12 6 21Z"/>"#,
        "info" => r#"<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>"#,
        "plus" => r#"<path d="M5 12h14M12 5v14"/>"#,
        "download" => r#"<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>"#,
        "external-link" => r#"<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>"#,
        "document" => r#"<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8M16 17H8M10 9H8"/>"#,
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::markup;

    #[test]
    fn known_and_unknown_keys() {
        for id in ["check", "chevron-right", "chevron-down", "play", "info", "plus", "download", "external-link", "document"] {
            assert!(markup(id).is_some(), "{id}");
        }
        assert!(markup("nope").is_none());
    }
}
