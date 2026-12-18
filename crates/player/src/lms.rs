//! What an LMS is told about a learner, and the resume data it keeps.
//!
//! Pure: no browser and no I/O, so the mapping is tested natively. The
//! player's web layer finds the LMS's SCORM API and passes these values to
//! it.
//!
//! # Resume data
//!
//! A [`PlayerState`] is stored in `suspend_data` as a format prefix followed
//! by the state's JSON, deflated and written as unpadded URL-safe base64. The
//! text is plain ASCII with no quotes, so no LMS has to escape it. SCORM 1.2
//! allows only 4096 characters and SCORM 2004 64000.
//!
//! - `p1.`: the state as it is. Used whenever it fits.
//! - `p2.`: for a state that doesn't. Each id of the course is written as `~`
//!   and its last 8 characters, and variables still at their default are left
//!   out; the course gives both back. If that isn't enough it is trimmed in
//!   stages (see [`encode_state`]) rather than cut off, because a cut-off
//!   string can't be decoded at all.
//!
//! A later format gets a new prefix, and [`decode_state`] refuses what it
//! doesn't know, so a learner starts over rather than resuming from a misread
//! state.

use std::collections::{BTreeSet, HashMap, HashSet};
use std::io::{Read, Write};

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine as _;
use flate2::read::DeflateDecoder;
use flate2::write::DeflateEncoder;
use flate2::Compression;
use scormcraft_core::schema::{BlockKind, Course, ScalarValue, SetOperator, SlideKind, TriggerAction};
use scormcraft_core::Id;
use serde::Serialize;
use serde_json::Value;

use crate::engine::{AnswerRecord, PlayerState};

/// Which SCORM data model the LMS speaks.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Api {
    /// SCORM 1.2 (`API`, `cmi.core.*`).
    Scorm12,
    /// SCORM 2004 (`API_1484_11`, `cmi.*`).
    Scorm2004,
}

impl Api {
    /// Characters `cmi.suspend_data` holds.
    pub const fn suspend_limit(self) -> usize {
        match self {
            Api::Scorm12 => 4096,
            Api::Scorm2004 => 64_000,
        }
    }
}

const PREFIX: &str = "p1.";
const COMPACT: &str = "p2.";

/// Most a stored state may inflate to. Resume data comes from the LMS, so
/// it is not trusted to be small.
const MAX_INFLATED: u64 = 4 * 1024 * 1024;

/// The state as text for `suspend_data`, within `limit` characters when it
/// can be. A state that is too long is written compactly (`p2`, nothing lost),
/// and then each stage drops more:
/// 1. what rebuilds itself: block states, classes, layer timing and
///    memory, which triggers fired, which media finished, the visible layers,
///    and the answers' feedback;
/// 2. the back-button history;
/// 3. everything but progress: where the learner is, what they visited,
///    completed and answered, their variables, quiz draws, and the score;
/// 4. yes/no variables only triggers read, except those guarding a counter
///    (a page done before may ask to be done again);
/// 5. once the course is complete, which slides were visited and completed.
///
/// Completion, pass or fail, answers (the score and the attempts used) and
/// retries are never dropped. The last stage is returned even if it is still
/// over the limit.
pub fn encode_state(state: &PlayerState, course: &Course, limit: usize) -> String {
    let text = pack(PREFIX, state);
    if text.len() <= limit {
        return text;
    }
    // shortcut: the course is walked on every save that needs `p2`; keep the table if that ever shows.
    let json = serde_json::to_value(course).unwrap_or_default();
    let ids = Ids::of(&json);
    let mut s = state.clone();
    let defaults: HashMap<&Id, &ScalarValue> = course.variables.iter().map(|v| (&v.id, &v.default_value)).collect();
    s.variables.drop_if(|id, v| defaults.get(id) == Some(&v));
    let mut text = ids.pack(&s);
    for stage in 1..=5 {
        if text.len() <= limit {
            break;
        }
        match stage {
            1 => {
                s.block_states.clear();
                s.classes.clear();
                s.layers.clear();
                s.layer_ms.clear();
                s.layer_memory.clear();
                s.fired_once.clear();
                s.media_done.clear();
                // Shown when the answer is given, never read back from saved data.
                s.answers.values_mut().for_each(|a| a.grade.feedback = None);
            }
            2 => s.history.clear(),
            3 => {
                s = PlayerState {
                    started: true,
                    position: s.position,
                    visited: s.visited,
                    completed_slides: s.completed_slides,
                    variables: s.variables,
                    answers: s.answers,
                    draws: s.draws,
                    retries: s.retries,
                    completed: s.completed,
                    passed: s.passed,
                    total_ms: s.total_ms,
                    // Without these a relaunch would open a locked Next, or wait for videos already watched.
                    nav_lock: s.nav_lock,
                    guard_cleared: s.guard_cleared,
                    review_return: s.review_return,
                    rng: s.rng,
                    ..Default::default()
                }
            }
            4 => {
                // A variable read anywhere but in triggers can steer the path, and so the score.
                let mut read = HashSet::new();
                variables_read(&json, &mut read);
                // A flag that keeps a counter from counting a thing twice stays with its count.
                let guards: HashSet<&Id> = course
                    .slides()
                    .flat_map(|slide| &slide.base.triggers)
                    .filter(|t| t.actions.iter().any(|a| matches!(a, TriggerAction::SetVariable { operator: SetOperator::Add, .. })))
                    .flat_map(|t| &t.conditions)
                    .map(|c| &c.variable_id)
                    .collect();
                s.variables.drop_if(|id, v| matches!(v, ScalarValue::Bool(_)) && !guards.contains(id) && !read.contains(id.to_string().as_str()));
            }
            // The result is kept; the menu loses its marks.
            _ if s.completed => {
                s.visited.clear();
                s.completed_slides.clear();
            }
            _ => {}
        }
        text = ids.pack(&s);
    }
    text
}

/// Every variable id `v` names outside a slide's triggers.
fn variables_read<'a>(v: &'a Value, out: &mut HashSet<&'a str>) {
    match v {
        Value::Array(a) => a.iter().for_each(|x| variables_read(x, out)),
        Value::Object(o) => {
            for (k, x) in o {
                match (k.as_str(), x) {
                    ("triggers", _) => {}
                    ("variableId", Value::String(id)) => {
                        out.insert(id);
                    }
                    _ => variables_read(x, out),
                }
            }
        }
        _ => {}
    }
}

/// How long the resume data of a learner who has done everything gets: with
/// every detail kept (compactly), and with only what is never dropped.
pub fn resume_sizes(course: &Course) -> (usize, usize) {
    let mut s = PlayerState { started: true, completed: true, passed: Some(true), total_ms: 3_600_000.0, rng: u64::MAX, ..Default::default() };
    for (pos, slide) in course.slides().enumerate() {
        s.position = pos;
        s.history.push(pos);
        s.visited.insert(slide.id().clone());
        s.completed_slides.insert(slide.id().clone());
        if slide.all_blocks().iter().any(|b| matches!(b.kind, BlockKind::Video { .. })) {
            s.guard_cleared.insert(slide.id().clone());
        }
        if let SlideKind::Quiz { question } = &slide.kind {
            let points = question.base.points;
            let grade = crate::grade::Grade { correct: true, earned: points, possible: points, feedback: None };
            s.answers.insert(question.base.id.clone(), AnswerRecord { attempts: 1, grade });
        }
    }
    // Set to something other than the default, so each one is written.
    s.variables = crate::vars::Variables::new(&course.variables);
    for v in &course.variables {
        let other = match &v.default_value {
            ScalarValue::Bool(b) => ScalarValue::Bool(!b),
            ScalarValue::Number(n) => ScalarValue::Number(n + 1.0),
            ScalarValue::String(t) => ScalarValue::String(format!("{t}.")),
        };
        s.variables.apply(&v.id, SetOperator::Set, &other);
    }
    let all = Ids::of(&serde_json::to_value(course).unwrap_or_default()).pack(&s).len();
    (all, encode_state(&s, course, 0).len())
}

/// The course's ids and the short forms `p2` writes them as.
struct Ids {
    short: HashMap<String, String>,
    long: HashMap<String, String>,
}

impl Ids {
    fn of(course: &Value) -> Self {
        fn collect<'a>(v: &'a Value, out: &mut BTreeSet<&'a str>) {
            match v {
                Value::Array(a) => a.iter().for_each(|x| collect(x, out)),
                Value::Object(o) => {
                    if let Some(id) = o.get("id").and_then(Value::as_str).filter(|id| id.len() >= 36 && id.is_ascii()) {
                        out.insert(id);
                    }
                    o.values().for_each(|x| collect(x, out));
                }
                _ => {}
            }
        }
        let mut all = BTreeSet::new();
        collect(course, &mut all);
        let token = |id: &str| format!("~{}", &id[id.len() - 8..]);
        let mut count = HashMap::new();
        all.iter().for_each(|id| *count.entry(token(id)).or_insert(0) += 1);
        // Two ids ending alike are both written in full.
        let short: HashMap<String, String> = all.iter().filter(|id| count[&token(id)] == 1).map(|id| (id.to_string(), token(id))).collect();
        let long = short.iter().map(|(l, s)| (s.clone(), l.clone())).collect();
        Ids { short, long }
    }

    fn pack(&self, state: &PlayerState) -> String {
        let mut v = serde_json::to_value(state).unwrap_or_default();
        translate(&mut v, &|s| self.short.get(s).map(|t| Some(t.clone())));
        pack(COMPACT, &v)
    }

    /// Short forms back to ids. One the course no longer has is dropped with its entry.
    fn expand(&self, v: &mut Value) {
        translate(v, &|s| (s.len() == 9 && s.starts_with('~')).then(|| self.long.get(s).cloned()));
    }
}

/// Rewrite every string and key `swap` knows: `None` leaves it, `Some(None)`
/// drops what holds it. Returns whether `v` itself stays.
fn translate(v: &mut Value, swap: &dyn Fn(&str) -> Option<Option<String>>) -> bool {
    match v {
        Value::String(s) => match swap(s) {
            None => true,
            Some(Some(new)) => {
                *s = new;
                true
            }
            Some(None) => false,
        },
        Value::Array(a) => {
            a.retain_mut(|x| translate(x, swap));
            true
        }
        Value::Object(o) => {
            for (k, mut x) in std::mem::take(o) {
                let k = match swap(&k) {
                    None => k,
                    Some(Some(new)) => new,
                    Some(None) => continue,
                };
                if translate(&mut x, swap) {
                    o.insert(k, x);
                }
            }
            true
        }
        _ => true,
    }
}

fn pack<T: Serialize>(prefix: &str, state: &T) -> String {
    // Serializing plain data into memory can't fail.
    let json = serde_json::to_vec(state).unwrap_or_default();
    let mut enc = DeflateEncoder::new(Vec::new(), Compression::best());
    let _ = enc.write_all(&json);
    let packed = enc.finish().unwrap_or_default();
    format!("{prefix}{}", URL_SAFE_NO_PAD.encode(packed))
}

fn unpack(packed: &str) -> Option<Vec<u8>> {
    let packed = URL_SAFE_NO_PAD.decode(packed).ok()?;
    let mut json = Vec::new();
    DeflateDecoder::new(packed.as_slice()).take(MAX_INFLATED).read_to_end(&mut json).ok()?;
    Some(json)
}

/// The state [`encode_state`] stored, or `None` for empty, foreign or
/// damaged data.
pub fn decode_state(text: &str, course: &Course) -> Option<PlayerState> {
    let text = text.trim();
    if let Some(packed) = text.strip_prefix(PREFIX) {
        return serde_json::from_slice(&unpack(packed)?).ok();
    }
    let mut v: Value = serde_json::from_slice(&unpack(text.strip_prefix(COMPACT)?)?).ok()?;
    Ids::of(&serde_json::to_value(course).ok()?).expand(&mut v);
    serde_json::from_value(v).ok()
}

/// What the learner has achieved, as the player knows it.
#[derive(Debug, Clone, PartialEq)]
pub struct Progress<'a> {
    pub completed: bool,
    /// `None` until the course has a pass/fail result.
    pub passed: Option<bool>,
    /// 0 to 100, if anything is assessed.
    pub score: Option<f64>,
    /// The current slide's id.
    pub location: &'a str,
    /// From [`encode_state`].
    pub suspend_data: &'a str,
    /// How long this launch has run.
    pub session_ms: f64,
}

/// The CMI elements to set for `progress`, in order. All are write-only or
/// settable in both data models; the API's own status elements aren't read.
pub fn cmi_values(api: Api, p: &Progress) -> Vec<(&'static str, String)> {
    let mut out = Vec::new();
    match api {
        Api::Scorm12 => {
            // 1.2 has one status for completion and success; passing or
            // failing wins over completing.
            let status = match (p.completed, p.passed) {
                (_, Some(true)) => "passed",
                (_, Some(false)) => "failed",
                (true, None) => "completed",
                (false, None) => "incomplete",
            };
            out.push(("cmi.core.lesson_status", status.into()));
            if let Some(score) = p.score {
                out.push(("cmi.core.score.raw", number(score)));
                out.push(("cmi.core.score.min", "0".into()));
                out.push(("cmi.core.score.max", "100".into()));
            }
            out.push(("cmi.core.lesson_location", p.location.into()));
            out.push(("cmi.suspend_data", p.suspend_data.into()));
            out.push(("cmi.core.session_time", session_time(api, p.session_ms)));
            out.push(("cmi.core.exit", if p.completed { "" } else { "suspend" }.into()));
        }
        Api::Scorm2004 => {
            out.push(("cmi.completion_status", if p.completed { "completed" } else { "incomplete" }.into()));
            let success = match p.passed {
                Some(true) => "passed",
                Some(false) => "failed",
                None => "unknown",
            };
            out.push(("cmi.success_status", success.into()));
            if let Some(score) = p.score {
                out.push(("cmi.score.raw", number(score)));
                out.push(("cmi.score.min", "0".into()));
                out.push(("cmi.score.max", "100".into()));
                out.push(("cmi.score.scaled", number_to(score / 100.0, 4)));
            }
            out.push(("cmi.location", p.location.into()));
            out.push(("cmi.suspend_data", p.suspend_data.into()));
            out.push(("cmi.session_time", session_time(api, p.session_ms)));
            out.push(("cmi.exit", if p.completed { "normal" } else { "suspend" }.into()));
        }
    }
    out
}

/// The elements a launch reads to resume: location and suspend data.
pub const fn resume_elements(api: Api) -> (&'static str, &'static str) {
    match api {
        Api::Scorm12 => ("cmi.core.lesson_location", "cmi.suspend_data"),
        Api::Scorm2004 => ("cmi.location", "cmi.suspend_data"),
    }
}

/// The API's calls, by name: initialize, finish, get, set, commit.
pub const fn api_calls(api: Api) -> [&'static str; 5] {
    match api {
        Api::Scorm12 => ["LMSInitialize", "LMSFinish", "LMSGetValue", "LMSSetValue", "LMSCommit"],
        Api::Scorm2004 => ["Initialize", "Terminate", "GetValue", "SetValue", "Commit"],
    }
}

/// The global the LMS provides.
pub const fn api_object(api: Api) -> &'static str {
    match api {
        Api::Scorm12 => "API",
        Api::Scorm2004 => "API_1484_11",
    }
}

fn number(n: f64) -> String {
    number_to(n, 2)
}

/// `n` to at most `places` decimals, without trailing zeros.
fn number_to(n: f64, places: usize) -> String {
    // Adding 0.0 turns -0.0 into 0.0, so nothing is ever reported as "-0".
    let s = format!("{:.places$}", n + 0.0);
    if s.contains('.') { s.trim_end_matches('0').trim_end_matches('.').to_owned() } else { s }
}

/// A session length: `HHHH:MM:SS.SS` for 1.2, an ISO 8601 duration for 2004.
pub fn session_time(api: Api, ms: f64) -> String {
    let cs = (ms.max(0.0) / 10.0).round() as u64;
    let (h, m, s, c) = (cs / 360_000, cs / 6000 % 60, cs / 100 % 60, cs % 100);
    match api {
        Api::Scorm12 => format!("{h:04}:{m:02}:{s:02}.{c:02}"),
        Api::Scorm2004 => format!("PT{h}H{m}M{s}.{c:02}S"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use scormcraft_core::Id;

    fn id(n: u128) -> Id {
        Id::try_from(uuid_str(n)).unwrap()
    }

    fn uuid_str(n: u128) -> String {
        // Spread the bits so the ids look random and don't compress well.
        let x = n.wrapping_mul(0x9E37_79B9_7F4A_7C15_F39C_C060_5CED_C835) ^ (n << 64);
        let h = format!("{x:032x}");
        format!("{}-{}-4{}-a{}-{}", &h[..8], &h[8..12], &h[13..16], &h[17..20], &h[20..32])
    }

    fn state(slides: usize) -> PlayerState {
        let mut s = PlayerState { started: true, position: slides / 2, rng: u64::MAX - 12345, total_ms: 91_234.5, ..Default::default() };
        for n in 0..slides as u128 {
            s.visited.insert(id(n));
            s.completed_slides.insert(id(n));
            s.history.push(n as usize);
            s.block_states.insert(id(1000 + n), "hover".into());
            s.fired_once.insert(id(2000 + n));
        }
        s
    }

    /// A course with `slides` content slides, ids `id(0..slides)`.
    fn course(slides: usize) -> Course {
        let slides: Vec<_> = (0..slides as u128).map(|n| serde_json::json!({ "id": uuid_str(n), "name": "s", "type": "content" })).collect();
        serde_json::from_value(serde_json::json!({ "id": uuid_str(9000), "metadata": { "title": { "en": "t" } },
            "scenes": [{ "id": uuid_str(9001), "name": "s", "slides": slides }],
            "variables": [{ "id": uuid_str(9002), "name": "lock", "type": "boolean", "defaultValue": false },
                          { "id": uuid_str(9003), "name": "read by a rule", "type": "boolean", "defaultValue": false },
                          { "id": uuid_str(9004), "name": "untouched", "type": "number", "defaultValue": 3 }],
            "completion": { "courseRules": [{ "type": "custom", "variableId": uuid_str(9003), "operator": "==", "value": true }] } }))
        .unwrap()
    }

    fn answered(s: &mut PlayerState, n: u128) {
        let grade = crate::grade::Grade { correct: true, earned: 1.0, possible: 1.0, feedback: Some(serde_json::from_value(serde_json::json!({ "en": "Well done" })).unwrap()) };
        s.answers.insert(id(n), crate::engine::AnswerRecord { attempts: 2, grade });
    }

    #[test]
    fn state_round_trips_exactly() {
        let (s, c) = (state(10), course(10));
        let text = encode_state(&s, &c, Api::Scorm12.suspend_limit());
        assert!(text.starts_with("p1."));
        assert!(text.is_ascii() && !text.contains(['"', '\\']));
        // Not trimmed, and the full-range rng survives (JavaScript could not hold it as a number).
        assert_eq!(decode_state(&text, &c), Some(s));
    }

    #[test]
    fn a_state_too_long_is_written_compactly_and_loses_nothing() {
        let c = course(150);
        let mut s = state(150);
        (s.block_states, s.fired_once) = Default::default();
        s.variables = crate::vars::Variables::new(&c.variables);
        for n in (0..150).step_by(5) {
            answered(&mut s, n);
        }
        assert!(encode_state(&s, &c, usize::MAX).len() > 4096);
        let text = encode_state(&s, &c, Api::Scorm12.suspend_limit());
        assert!(text.starts_with("p2.") && text.len() <= 4096, "{}", text.len());
        let mut got = decode_state(&text, &c).unwrap();
        // Variables at their default are left out: the course gives them back on resume.
        let mut vars = crate::vars::Variables::new(&c.variables);
        vars.restore(got.variables);
        got.variables = vars;
        assert_eq!(got, s);
    }

    #[test]
    fn the_last_stage_keeps_the_result_the_attempts_and_what_can_steer_it() {
        let c = course(20);
        let mut s = state(20);
        answered(&mut s, 3);
        (s.completed, s.passed, s.retries, s.nav_lock.forward) = (true, Some(false), 2, true);
        s.guard_cleared.insert(id(1));
        s.variables = crate::vars::Variables::new(&c.variables);
        for n in [9002, 9003] {
            s.variables.apply(&id(n), SetOperator::Set, &ScalarValue::Bool(true));
        }
        let got = decode_state(&encode_state(&s, &c, 0), &c).unwrap();
        assert_eq!((got.completed, got.passed, got.retries, got.position, got.nav_lock), (true, Some(false), 2, s.position, s.nav_lock.clone()));
        assert_eq!((&got.guard_cleared, got.answers.len()), (&s.guard_cleared, 1));
        let kept = &got.answers[&id(3)];
        assert_eq!((kept.attempts, kept.grade.earned, kept.grade.feedback.is_none()), (2, 1.0, true));
        assert_eq!((got.variables.get(&id(9002)), got.variables.get(&id(9003))), (None, Some(&ScalarValue::Bool(true))));
        assert!(got.visited.is_empty() && got.history.is_empty() && got.block_states.is_empty());
        // Not yet complete: where the learner has been still counts.
        s.completed = false;
        assert_eq!(decode_state(&encode_state(&s, &c, 0), &c).unwrap().visited, s.visited);
    }

    #[test]
    fn a_save_from_an_older_player_still_resumes() {
        let old = "p1.jVDLbsMgEPyXPUOFg22M_yGnHqMe1rBOUYmxALeqIv97wVLSa247-5iZnTukjDGThTHHjRisIbnswgJjw-DTpRziL4wX8cHg25VR3byAJqmUnjRXc4u8NU3LUWrDjehFZ8iaQXbAQJqeZqlOfCbd8nY4aY5Kaj4IIyZtJy16hMJswm31VLjfvbOUXlaopjA6nHw9uhfgt6Padwa4pB-KR_8lH2UPc6bbmsvNicE1oqXaNSFGMvmREGFcagqNeBNHXskV_QeeieyE5gvGZfN-r0ae3z0zxpT-UQ4Z_bloNp04KOJyhVHtfw";
        let got = decode_state(old, &course(3)).unwrap();
        assert_eq!((got.position, got.completed, got.passed, got.rng), (1, true, Some(true), 7));
        assert_eq!((got.visited.len(), got.answers[&id(2)].attempts, got.answers[&id(2)].grade.earned), (2, 2, 10.0));
    }

    #[test]
    fn a_compact_save_survives_slides_removed_from_the_course() {
        let (s, c) = (state(20), course(20));
        let mut s2 = s.clone();
        answered(&mut s2, 15);
        s2.review_return = Some(id(15));
        let got = decode_state(&encode_state(&s2, &c, 0), &course(10)).unwrap();
        assert_eq!((got.visited.len(), got.answers.len(), got.review_return), (10, 0, None));
    }

    #[test]
    fn ids_that_end_alike_are_written_in_full() {
        let twins = ["00000000-0000-4000-8000-00000000abcd", "11111111-0000-4000-8000-00000000abcd"];
        let ids = Ids::of(&serde_json::json!([{ "id": twins[0] }, { "id": twins[1] }]));
        assert!(ids.short.is_empty() && ids.long.is_empty());
    }

    #[test]
    fn foreign_or_damaged_data_is_refused() {
        for bad in ["", "{}", "p3.AAAA", "p2.AAAA", "p2.", "p1.", "p1.!!!", "p1.AAAA"] {
            assert_eq!(decode_state(bad, &course(1)), None, "{bad}");
        }
    }

    #[test]
    fn inflated_size_is_capped() {
        let mut enc = DeflateEncoder::new(Vec::new(), Compression::best());
        enc.write_all(&vec![b' '; (MAX_INFLATED as usize) * 2]).unwrap();
        let text = format!("{PREFIX}{}", URL_SAFE_NO_PAD.encode(enc.finish().unwrap()));
        assert_eq!(decode_state(&text, &course(1)), None);
    }

    fn progress(completed: bool, passed: Option<bool>, score: Option<f64>) -> Progress<'static> {
        Progress { completed, passed, score, location: "slide-1", suspend_data: "p1.abc", session_ms: 65_430.0 }
    }

    fn get<'a>(v: &'a [(&'static str, String)], k: &str) -> Option<&'a str> {
        v.iter().find(|(key, _)| *key == k).map(|(_, v)| v.as_str())
    }

    #[test]
    fn scorm_12_values() {
        let v = cmi_values(Api::Scorm12, &progress(false, None, None));
        assert_eq!(get(&v, "cmi.core.lesson_status"), Some("incomplete"));
        assert_eq!(get(&v, "cmi.core.score.raw"), None);
        assert_eq!(get(&v, "cmi.core.exit"), Some("suspend"));
        assert_eq!(get(&v, "cmi.core.lesson_location"), Some("slide-1"));
        assert_eq!(get(&v, "cmi.suspend_data"), Some("p1.abc"));
        assert_eq!(get(&v, "cmi.core.session_time"), Some("0000:01:05.43"));

        let v = cmi_values(Api::Scorm12, &progress(true, None, None));
        assert_eq!(get(&v, "cmi.core.lesson_status"), Some("completed"));
        assert_eq!(get(&v, "cmi.core.exit"), Some(""));

        let v = cmi_values(Api::Scorm12, &progress(true, Some(true), Some(86.666)));
        assert_eq!(get(&v, "cmi.core.lesson_status"), Some("passed"));
        assert_eq!(get(&v, "cmi.core.score.raw"), Some("86.67"));
        assert_eq!((get(&v, "cmi.core.score.min"), get(&v, "cmi.core.score.max")), (Some("0"), Some("100")));

        let v = cmi_values(Api::Scorm12, &progress(true, Some(false), Some(40.0)));
        assert_eq!(get(&v, "cmi.core.lesson_status"), Some("failed"));
        assert_eq!(get(&v, "cmi.core.score.raw"), Some("40"));
    }

    #[test]
    fn scorm_2004_values() {
        let v = cmi_values(Api::Scorm2004, &progress(false, None, Some(50.0)));
        assert_eq!(get(&v, "cmi.completion_status"), Some("incomplete"));
        assert_eq!(get(&v, "cmi.success_status"), Some("unknown"));
        assert_eq!(get(&v, "cmi.score.scaled"), Some("0.5"));
        assert_eq!(get(&v, "cmi.exit"), Some("suspend"));
        assert_eq!(get(&v, "cmi.session_time"), Some("PT0H1M5.43S"));

        let v = cmi_values(Api::Scorm2004, &progress(true, Some(true), Some(86.666)));
        assert_eq!(get(&v, "cmi.completion_status"), Some("completed"));
        assert_eq!(get(&v, "cmi.success_status"), Some("passed"));
        assert_eq!(get(&v, "cmi.score.raw"), Some("86.67"));
        assert_eq!(get(&v, "cmi.score.scaled"), Some("0.8667"));
        assert_eq!(get(&v, "cmi.exit"), Some("normal"));

        let v = cmi_values(Api::Scorm2004, &progress(true, Some(false), Some(0.0)));
        assert_eq!(get(&v, "cmi.success_status"), Some("failed"));
        assert_eq!(get(&v, "cmi.score.scaled"), Some("0"));
        let v = cmi_values(Api::Scorm12, &progress(false, None, Some(-0.0)));
        assert_eq!(get(&v, "cmi.core.score.raw"), Some("0"), "never -0");
    }

    #[test]
    fn session_time_formats() {
        assert_eq!(session_time(Api::Scorm12, 0.0), "0000:00:00.00");
        assert_eq!(session_time(Api::Scorm12, 3_723_450.0), "0001:02:03.45");
        assert_eq!(session_time(Api::Scorm2004, 3_723_450.0), "PT1H2M3.45S");
        assert_eq!(session_time(Api::Scorm2004, -5.0), "PT0H0M0.00S");
        assert_eq!(session_time(Api::Scorm2004, f64::NAN), "PT0H0M0.00S");
    }

    #[test]
    fn api_names() {
        assert_eq!(api_object(Api::Scorm12), "API");
        assert_eq!(api_object(Api::Scorm2004), "API_1484_11");
        assert_eq!(api_calls(Api::Scorm12)[0], "LMSInitialize");
        assert_eq!(api_calls(Api::Scorm2004)[1], "Terminate");
        assert_eq!(resume_elements(Api::Scorm12).0, "cmi.core.lesson_location");
    }
}
