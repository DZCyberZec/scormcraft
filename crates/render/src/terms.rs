//! Glossary terms in slide text: each term's first appearance in a text is
//! marked, so a learner can point at it or press it for what it means.

use std::collections::{HashMap, HashSet};

use scormcraft_core::schema::GlossaryEntry;

use crate::html::chars;

/// The glossary, ready to be looked for in text.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct TermIndex {
    terms: Vec<Term>,
    /// The terms that start with a character, longest first.
    by_first: HashMap<String, Vec<usize>>,
}

#[derive(Debug, Clone, PartialEq)]
struct Term {
    /// Its characters as HTML text has them, lower case.
    chars: Vec<String>,
    /// The definition, escaped for an attribute.
    title: String,
}

impl TermIndex {
    pub fn new(entries: &[GlossaryEntry]) -> Self {
        let mut index = Self::default();
        let mut seen = HashSet::new();
        for e in entries {
            let chars: Vec<String> = chars(&escape(e.term.trim())).map(str::to_lowercase).collect();
            let i = index.terms.len();
            // A term without a word or a meaning, or one given twice, marks
            // nothing; it keeps its place, so positions match the glossary's.
            if !chars.is_empty() && !e.definition.trim().is_empty() && seen.insert(chars.clone()) {
                index.by_first.entry(chars[0].clone()).or_default().push(i);
            }
            index.terms.push(Term { chars, title: escape(e.definition.trim()) });
        }
        for list in index.by_first.values_mut() {
            list.sort_by_key(|&i| std::cmp::Reverse(index.terms[i].chars.len()));
        }
        index
    }

    pub fn is_empty(&self) -> bool {
        self.by_first.is_empty()
    }

    /// Sanitized rich text with each term's first appearance made a control
    /// that says which entry it is (`data-term`). Whole words only, in any
    /// case; text that is already a link is left alone.
    pub fn mark(&self, html: &str) -> String {
        if self.is_empty() {
            return html.to_owned();
        }
        let mut out = String::with_capacity(html.len() + 128);
        let mut done = HashSet::new();
        let mut links = 0usize;
        let mut rest = html;
        while !rest.is_empty() {
            // The sanitizer writes `>` in an attribute as `&gt;`, so the next
            // one is always the tag's end.
            if rest.starts_with('<') {
                let end = rest.find('>').map_or(rest.len(), |i| i + 1);
                let tag = &rest[..end];
                if tag.starts_with("<a ") || tag == "<a>" {
                    links += 1;
                } else if tag == "</a>" {
                    links = links.saturating_sub(1);
                }
                out.push_str(tag);
                rest = &rest[end..];
                continue;
            }
            let end = rest.find('<').unwrap_or(rest.len());
            if links > 0 {
                out.push_str(&rest[..end]);
            } else {
                self.mark_run(&rest[..end], &mut done, &mut out);
            }
            rest = &rest[end..];
        }
        out
    }

    fn mark_run(&self, run: &str, done: &mut HashSet<usize>, out: &mut String) {
        let text: Vec<&str> = chars(run).collect();
        let lower: Vec<String> = text.iter().map(|c| c.to_lowercase()).collect();
        let mut at = 0;
        while at < text.len() {
            let found = self.by_first.get(&lower[at]).into_iter().flatten().copied().find(|i| {
                let t = &self.terms[*i].chars;
                let end = at + t.len();
                !done.contains(i)
                    && lower.get(at..end) == Some(t)
                    && !(at > 0 && joined(text[at - 1], text[at]))
                    && !text.get(end).is_some_and(|next| joined(text[end - 1], next))
            });
            let Some(i) = found else {
                out.push_str(text[at]);
                at += 1;
                continue;
            };
            done.insert(i);
            let end = at + self.terms[i].chars.len();
            out.push_str(&format!(
                "<span class=\"scormcraft-term\" role=\"button\" tabindex=\"0\" data-term=\"{i}\" title=\"{}\">{}</span>",
                self.terms[i].title,
                text[at..end].concat()
            ));
            at = end;
        }
    }
}

/// Whether two neighbouring characters are in one word. Thai, Chinese,
/// Japanese and Korean words aren't reliably set apart by spaces, so there a
/// term counts wherever it stands.
fn joined(a: &str, b: &str) -> bool {
    let word = |s: &str| {
        let mut cs = s.chars();
        let c = cs.next().unwrap_or(' ');
        // More than one character is an entity such as `&amp;`.
        cs.next().is_none() && c.is_alphanumeric() && !matches!(c as u32, 0x0E00..=0x0EFF | 0x2E80..)
    };
    word(a) && word(b)
}

fn escape(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn index(entries: &[(&str, &str)]) -> TermIndex {
        let e: Vec<_> = entries.iter().map(|(t, d)| GlossaryEntry { term: (*t).into(), definition: (*d).into() }).collect();
        TermIndex::new(&e)
    }

    /// The marked words, with the entry each one is.
    fn marked(i: &TermIndex, html: &str) -> Vec<String> {
        let out = i.mark(html);
        out.split("data-term=\"").skip(1).map(|s| {
            let n = &s[..s.find('"').unwrap()];
            let word = &s[s.find('>').unwrap() + 1..s.find("</span>").unwrap()];
            format!("{n}:{word}")
        }).collect()
    }

    #[test]
    fn the_first_whole_word_is_marked_in_any_case() {
        let i = index(&[("PPE", "Protective equipment"), ("hazard", "Something that can harm")]);
        assert_eq!(marked(&i, "<p>Wear ppe. A <b>Hazard</b> needs PPE; hazards are not marked.</p>"), ["0:ppe", "1:Hazard"]);
        assert_eq!(i.mark("<p>Nothing here</p>"), "<p>Nothing here</p>");
        assert_eq!(
            i.mark("PPE"),
            "<span class=\"scormcraft-term\" role=\"button\" tabindex=\"0\" data-term=\"0\" title=\"Protective equipment\">PPE</span>"
        );
    }

    #[test]
    fn the_longest_term_wins_and_positions_match_the_glossary() {
        let i = index(&[("risk", "Chance of harm"), ("risk", "Again"), ("empty", " "), ("risk assessment", "Finding risks")]);
        assert_eq!(marked(&i, "A risk assessment lists each risk. Empty."), ["3:risk assessment", "0:risk"]);
    }

    #[test]
    fn links_entities_and_markup_are_left_whole() {
        let i = index(&[("amp", "Amplifier"), ("R&D", "Research"), ("span", "Width"), ("example", "One of many")]);
        let html = "<p><span style=\"color:#fff\">Fish &amp; chips</span> <a href=\"https://example.com\">example</a></p>";
        assert_eq!(i.mark(html), html);
        assert_eq!(marked(&i, "Our R&amp;D amp"), ["1:R&amp;D", "0:amp"]);
    }

    #[test]
    fn a_definition_stays_inside_its_attribute() {
        let i = index(&[("x", "\"><img src=x onerror=alert(1)>")]);
        let out = i.mark("x");
        assert!(!out.contains("<img") && out.contains("title=\"&quot;&gt;&lt;img"), "{out}");
    }

    #[test]
    fn scripts_without_spaces_match_inside_a_sentence() {
        let i = index(&[("安全", "No harm"), ("안전", "No harm")]);
        assert_eq!(marked(&i, "职业安全第一"), ["0:安全"]);
        assert_eq!(marked(&i, "안전은 중요합니다"), ["1:안전"]);
    }
}
