//! A Rise package in, played by the real player: what the learner can do and what
//! the LMS is told. All content here is made up.

use std::io::{Cursor, Write};
use std::sync::Arc;

use base64::{engine::general_purpose::STANDARD, Engine};
use scormcraft_core::schema::{Block, BlockKind, Course, CourseCompletionRule, QuestionKind, Slide, SlideKind, TriggerAction, TriggerEvent};
use scormcraft_core::Id;
use scormcraft_player::lms::{cmi_values, decode_state, encode_state, Api, Progress};
use scormcraft_player::{Answer, Input, Player, Refusal};
use scormcraft_scorm::{import, Imported};
use serde_json::{json, Value};

fn block(ty: &str, variant: &str, items: Value) -> Value {
    json!({ "id": format!("b-{ty}-{variant}"), "type": ty, "family": ty, "variant": variant, "items": items })
}

fn go_on(kind: &str) -> Value {
    block("divider", "continue", json!([{ "type": kind }]))
}

fn text(words: &str) -> Value {
    block("text", "paragraph", json!([{ "paragraph": format!("<p>{words}</p>") }]))
}

fn video(key: &str) -> Value {
    block("multimedia", "video", json!([{ "media": { "video": { "key": key } } }]))
}

fn audio(key: &str) -> Value {
    block("multimedia", "audio", json!([{ "media": { "audio": { "key": key } } }]))
}

fn kc(require_correct: bool) -> Value {
    let mut b = block(
        "knowledgeCheck",
        "multiple choice",
        json!([{ "type": "MULTIPLE_CHOICE", "title": "<p>Which one?</p>", "answers": [{ "title": "Wrong", "correct": false }, { "title": "Right", "correct": true }] }]),
    );
    b["settings"] = json!({ "requireCorrectAnswer": require_correct });
    b
}

fn interactive(variant: &str) -> Value {
    let items = match variant {
        "flashcard" => json!([{ "front": { "description": "<p>F1</p>" }, "back": { "description": "<p>B1</p>" } }, { "front": { "description": "<p>F2</p>" }, "back": { "description": "<p>B2</p>" } }]),
        _ => json!([{ "title": "One", "description": "<p>First</p>" }, { "title": "Two", "description": "<p>Second</p>" }, { "title": "Three", "description": "<p>Third</p>" }]),
    };
    let family = if variant == "flashcard" { "flashcard" } else { "interactive" };
    let mut b = block("interactive", variant, items);
    b["family"] = json!(family);
    b
}

/// A package with these lessons (each a list of blocks) and these extra course keys.
fn rise(lessons: Vec<Value>, extra: Value) -> Imported {
    let mut course = json!({ "title": "Demo", "navigationMode": "restricted", "theme": { "hideCoverPage": true },
        "exportSettings": { "completionPercentage": 100, "reporting": "passed-incomplete", "completeWith": "reporting", "quizId": null } });
    course.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
    course["lessons"] = lessons
        .into_iter()
        .enumerate()
        .map(|(i, l)| if l.is_array() { json!({ "id": format!("l{i}"), "type": "blocks", "title": format!("Lesson {i}"), "items": l }) } else { l })
        .collect();
    let data = format!("__jsonp(\"runtime-data.js\",\"{}\")", STANDARD.encode(serde_json::to_vec(&json!({ "course": course })).unwrap()));
    let mut w = zip::ZipWriter::new(Cursor::new(Vec::new()));
    let opts = zip::write::SimpleFileOptions::default();
    for (name, bytes) in [("runtime-data.js", data.as_bytes()), ("assets/a.mp4", b"v"), ("assets/b.mp4", b"w"), ("assets/a.mp3", b"a"), ("assets/b.mp3", b"b")] {
        w.start_file(format!("scormcontent/{name}"), opts).unwrap();
        w.write_all(bytes).unwrap();
    }
    import(&w.finish().unwrap().into_inner()).unwrap()
}

fn one(blocks: Vec<Value>) -> Imported {
    rise(vec![Value::Array(blocks)], json!({}))
}

struct Learner {
    course: Arc<Course>,
    p: Player,
}

impl Learner {
    fn new(course: &Course) -> Self {
        let course = Arc::new(course.clone());
        let mut p = Player::new(course.clone(), 7);
        p.handle(Input::Start);
        Learner { course, p }
    }

    /// Close and reopen the course, as the LMS does with SCORM 1.2 suspend data.
    fn relaunch(&mut self, limit: usize) {
        let saved = encode_state(self.p.state(), &self.course, limit);
        self.p = Player::resume(self.course.clone(), decode_state(&saved, &self.course).expect("resume data"));
        self.p.handle(Input::Start);
    }

    fn slide(&self) -> Slide {
        self.p.current_slide().clone()
    }

    fn next(&mut self) -> Result<(), Refusal> {
        match self.p.next_refusal() {
            Some(r) => Err(r),
            None => {
                self.p.handle(Input::Next);
                Ok(())
            }
        }
    }

    fn media(&self) -> Vec<Id> {
        self.slide().all_blocks().into_iter().filter(|b| matches!(b.kind, BlockKind::Video { .. } | BlockKind::Audio { .. })).map(|b: &Block| b.id().clone()).collect()
    }

    fn end(&mut self, id: &Id) {
        self.p.handle(Input::MediaEnded { block_id: id.clone() });
    }

    /// The clicks that open each layer, or turn each card, of the current slide.
    fn openers(&self) -> Vec<Id> {
        let slide = self.slide();
        let mut shown = Vec::new();
        let mut out = Vec::new();
        for t in &slide.base.triggers {
            match (&t.event, t.actions.first()) {
                (TriggerEvent::Click { target_id }, Some(TriggerAction::ShowLayer { layer_id })) if !shown.contains(layer_id) => {
                    shown.push(layer_id.clone());
                    out.push(target_id.clone());
                }
                (TriggerEvent::StateChange { target_id, state }, _) if state.as_deref() == Some("selected") && !out.contains(target_id) => out.push(target_id.clone()),
                _ => {}
            }
        }
        out
    }

    fn click(&mut self, id: &Id) {
        self.p.handle(Input::Click { block_id: id.clone() });
    }

    fn answer(&mut self, right: bool) {
        let slide = self.slide();
        let SlideKind::Quiz { question } = &slide.kind else { panic!("not a quiz: {}", slide.base.name) };
        let QuestionKind::MultipleChoice { choices, .. } = &question.kind else { panic!("not multiple choice") };
        let choice = choices.iter().find(|c| c.correct == right).unwrap().id.clone();
        self.p.handle(Input::Submit { id: question.base.id.clone(), answer: Answer::Choices(vec![choice]) });
    }

    /// The SCORM 1.2 values the player's web layer would send now.
    fn lms(&self) -> Vec<(&'static str, String)> {
        let s = self.p.state();
        let suspend = encode_state(s, &self.course, Api::Scorm12.suspend_limit());
        let location = self.p.current_slide().id().to_string();
        cmi_values(Api::Scorm12, &Progress {
            completed: s.completed,
            passed: s.passed,
            score: self.p.score().filter(|_| self.p.has_scored_answers()),
            location: &location,
            suspend_data: &suspend,
            session_ms: 0.0,
        })
    }

    fn get(&self, key: &str) -> Option<String> {
        self.lms().into_iter().find(|(k, _)| *k == key).map(|(_, v)| v)
    }

    fn status(&self) -> String {
        self.get("cmi.core.lesson_status").unwrap()
    }
}

/// The `origine` entries that describe a rule the importer applied.
fn rules<'a>(got: &'a Imported, rule: &str) -> Vec<&'a Value> {
    got.origin.iter().filter(|o| o["rule"] == rule).collect()
}

// --- Several media on one page -------------------------------------------------

#[test]
fn every_media_of_a_page_must_end_before_next_even_across_a_relaunch() {
    for limit in [Api::Scorm12.suspend_limit(), 0] {
        let got = one(vec![audio("a.mp3"), audio("b.mp3"), go_on("completeBlock"), text("after")]);
        let mut l = Learner::new(&got.course);
        let m = l.media();
        assert_eq!(m.len(), 2, "both audios on one page");
        assert_eq!(l.next(), Err(Refusal::Locked));
        l.end(&m[0]);
        l.end(&m[0]);
        assert_eq!(l.next(), Err(Refusal::Locked), "the short one played twice is still one of two");
        // Back after closing: the lock and what was already heard are kept (limit 0: the most trimmed state).
        l.relaunch(limit);
        assert_eq!(l.next(), Err(Refusal::Locked), "still locked after relaunch, limit {limit}");
        assert_eq!(l.status(), "incomplete");
        l.end(&m[1]);
        assert_eq!(l.next(), Ok(()), "both heard, limit {limit}");
        assert_eq!(l.status(), "completed");
    }
}

#[test]
fn time_passing_is_not_the_video_ending() {
    // Two videos don't share a page (the importer splits it): a video and an audio do.
    let got = one(vec![video("a.mp4"), audio("a.mp3"), go_on("completeBlock"), text("after")]);
    let mut l = Learner::new(&got.course);
    let m = l.media();
    assert_eq!(m.len(), 2, "video and audio on one page");
    l.p.set_wall_clock(1.0);
    l.p.handle(Input::MediaSeen { block_id: m[0].clone(), duration_sec: 60.0 });
    l.end(&m[1]);
    l.p.set_wall_clock(120_000.0);
    l.p.handle(Input::Tick { ms: 100.0 });
    assert_eq!(l.next(), Err(Refusal::Locked), "the video's time ran out, but it never played to its end");
    l.end(&m[0]);
    assert_eq!(l.next(), Ok(()));
}

#[test]
fn free_navigation_gets_no_locks() {
    let got = rise(vec![json!([audio("a.mp3"), audio("b.mp3"), go_on("completeBlock"), interactive("tabs"), go_on("completeBlock"), text("after")])], json!({ "navigationMode": "free" }));
    assert!(got.course.slides().flat_map(|s| &s.base.triggers).all(|t| !t.actions.iter().any(|a| matches!(a, TriggerAction::LockNavigation { .. }))));
    assert!(got.course.variables.is_empty());
    let notes = rules(&got, "continue");
    assert_eq!(notes.len(), 2, "each conditional Continue Rise would keep locked is pointed out: {notes:?}");
    assert!(notes.iter().all(|n| n["applied"] == false && n["page"].is_string() && n["block"].is_u64() && n["choice"].is_string()));
}

// --- Conditional "Continue" dividers --------------------------------------------

#[test]
fn a_conditional_continue_waits_for_the_whole_interaction_above_it() {
    for variant in ["tabs", "accordion", "process", "flashcard"] {
        let got = one(vec![interactive(variant), go_on("completeBlock"), text("after")]);
        let mut l = Learner::new(&got.course);
        let open = l.openers();
        assert!(open.len() >= 2, "{variant}: {open:?}");
        // Tabs and a process open on their first item; an accordion and cards on none.
        let seen_at_start = usize::from(matches!(variant, "tabs" | "process"));
        for id in open.iter().skip(seen_at_start).take(open.len() - seen_at_start - 1) {
            l.click(id);
            assert_eq!(l.next(), Err(Refusal::Locked), "{variant}: partial");
        }
        l.relaunch(Api::Scorm12.suspend_limit());
        assert_eq!(l.next(), Err(Refusal::Locked), "{variant}: partial after relaunch");
        l.click(open.last().unwrap());
        assert_eq!(l.next(), Ok(()), "{variant}: all seen");
    }
}

#[test]
fn a_labeled_picture_needs_every_point_opened() {
    let mut b = interactive("labeledgraphic");
    b["media"] = json!({ "image": { "key": "p.png", "dimensions": { "originalWidth": 100, "originalHeight": 50 } } });
    for (i, it) in b["items"].as_array_mut().unwrap().iter_mut().enumerate() {
        (it["x"], it["y"]) = (json!(20 + i * 20), json!(50));
    }
    // Without its picture in the package the block falls back to buttons and layers: either way, three to open.
    let got = one(vec![b, go_on("completeBlock"), text("after")]);
    let mut l = Learner::new(&got.course);
    let open = l.openers();
    assert_eq!(open.len(), 3);
    let first_shown = l.p.state().layers.len();
    for id in open.iter().skip(first_shown) {
        assert_eq!(l.next(), Err(Refusal::Locked));
        l.click(id);
    }
    assert_eq!(l.next(), Ok(()));
}

#[test]
fn a_plain_continue_waits_for_nothing_and_complete_all_reaches_back() {
    let got = one(vec![interactive("accordion"), go_on(""), text("after")]);
    assert_eq!(Learner::new(&got.course).next(), Ok(()), "Rise does not hold a plain Continue");

    let got = one(vec![interactive("accordion"), go_on(""), text("mid"), go_on("completeAll"), text("after")]);
    assert_eq!(Learner::new(&got.course).next(), Err(Refusal::Locked), "complete all covers the blocks of earlier pages");

    // The course-wide default applies to a divider that says nothing.
    let got = rise(vec![json!([interactive("accordion"), block("divider", "continue", json!([{}])), text("after")])], json!({ "theme": { "hideCoverPage": true, "blockContinueCompletionType": "completeBlock" } }));
    assert_eq!(Learner::new(&got.course).next(), Err(Refusal::Locked));
}

#[test]
fn a_condition_with_no_equivalent_is_pointed_out() {
    let got = one(vec![text("intro"), block("interactive", "sorting", json!([{ "title": "Pile" }])), go_on("completeBlock"), text("after")]);
    let notes = rules(&got, "continue");
    let [n] = notes.as_slice() else { panic!("{notes:?}") };
    assert_eq!((n["applied"].as_bool(), n["lesson"].as_u64(), n["block"].as_u64()), (Some(false), Some(1), Some(2)), "{n}");
    assert_eq!(n["page"].as_str(), got.course.slides().next().map(|s| s.id().as_str()));
    assert!(n["choice"].as_str().is_some_and(|c| !c.is_empty()) && n["effect"].is_string(), "{n}");
}

// --- Tracking, score and completion ----------------------------------------------

#[test]
fn wrong_then_right_then_leave_and_come_back() {
    let got = one(vec![kc(true), go_on("completeBlock"), text("middle"), go_on(""), text("end")]);
    let mut l = Learner::new(&got.course);
    assert_eq!(l.next(), Err(Refusal::Locked));
    l.answer(false);
    assert_eq!((l.next(), l.status().as_str(), l.get("cmi.core.score.raw").as_deref()), (Err(Refusal::Locked), "incomplete", Some("0")));
    l.p.handle(Input::Retry); // refused outside a results page: must change nothing
    l.answer(true);
    assert_eq!(l.get("cmi.core.score.raw").as_deref(), Some("100"));
    assert_eq!(l.next(), Ok(()));
    let here = l.get("cmi.core.lesson_location").unwrap();
    for limit in [Api::Scorm12.suspend_limit(), 0] {
        l.relaunch(limit);
        assert_eq!(l.get("cmi.core.lesson_location").as_ref(), Some(&here), "limit {limit}");
        assert_eq!((l.status().as_str(), l.get("cmi.core.score.raw").as_deref(), l.get("cmi.core.exit").as_deref()), ("incomplete", Some("100"), Some("suspend")), "limit {limit}");
        assert_eq!(l.p.next_refusal(), None, "limit {limit}");
    }
    l.next().unwrap();
    assert_eq!((l.status().as_str(), l.get("cmi.core.exit").as_deref()), ("passed", Some("")));
}

#[test]
fn a_question_that_takes_any_answer_lets_a_wrong_one_through() {
    let got = one(vec![kc(false), go_on("completeBlock"), text("after")]);
    let mut l = Learner::new(&got.course);
    assert_eq!(l.next(), Err(Refusal::Locked), "it must be answered");
    l.answer(false);
    assert_eq!(l.next(), Ok(()));
    assert_eq!(l.status(), "passed", "Rise tracks completion here: the score never fails the learner");
}

#[test]
fn the_course_is_not_complete_while_its_last_page_still_holds_next() {
    for last in [kc(true), interactive("tabs"), audio("a.mp3")] {
        let got = one(vec![text("start"), go_on(""), last, go_on("completeBlock")]);
        let mut l = Learner::new(&got.course);
        l.next().unwrap();
        assert_eq!(l.status(), "incomplete", "{}", l.slide().base.name);
        l.relaunch(Api::Scorm12.suspend_limit());
        assert_eq!(l.status(), "incomplete", "after relaunch");
    }
}

#[test]
fn course_tracking_never_reports_a_failure() {
    for (reporting, status) in [("passed-incomplete", "passed"), ("passed-failed", "passed"), ("completed-incomplete", "completed")] {
        let got = rise(vec![json!([kc(true), go_on(""), text("after")])], json!({ "navigationMode": "free",
            "exportSettings": { "completionPercentage": 100, "reporting": reporting } }));
        let mut l = Learner::new(&got.course);
        l.answer(false);
        l.next().unwrap();
        assert_eq!(l.status(), status, "{reporting}");
        let [n] = rules(&got, "tracking")[..] else { panic!("one tracking rule") };
        assert_eq!(n["reporting"], reporting);
        assert!(["applied", "effect", "choice"].iter().all(|k| !n[k].is_null()), "{n}");
    }
}

#[test]
fn quiz_tracking_carries_the_quiz_pass_mark() {
    let quiz = json!({ "id": "final", "type": "quiz", "title": "Final", "settings": { "passingScore": 60 }, "items": [] });
    let got = rise(vec![json!([kc(true), go_on(""), text("after")]), quiz], json!({ "exportSettings": { "quizId": "final", "reporting": "passed-failed" } }));
    assert_eq!(got.course.scoring.passing_score, 60.0);
    let [n] = rules(&got, "tracking")[..] else { panic!("one tracking rule") };
    assert_eq!((n["mode"].as_str(), n["passingScore"].as_f64(), n["approximate"].as_bool()), (Some("quiz"), Some(60.0), Some(true)), "the quiz itself is not imported: {n}");
}

#[test]
fn a_percentage_counts_rise_lessons_not_slides() {
    // Lesson 1 becomes 4 slides, lesson 2 one: half the course is lesson 1, not 2 slides (or 3).
    let long = json!([text("1"), go_on(""), text("2"), go_on(""), text("3"), go_on(""), text("4")]);
    let short = json!([text("5")]);
    let settings = json!({ "theme": {}, "exportSettings": { "completionPercentage": 50, "reporting": "passed-incomplete" } });
    let got = rise(vec![long.clone(), short.clone()], settings.clone());
    let mut l = Learner::new(&got.course);
    let total = got.course.slides().count();
    assert_eq!(total, 6, "presentation, 4 slides, 1 slide");
    for at in 1..5 {
        l.next().unwrap();
        assert_eq!(l.status(), "incomplete", "slide {at}: lesson 1 not finished");
    }
    l.next().unwrap();
    assert_eq!(l.status(), "completed", "lesson 1 finished");
    let [n] = rules(&got, "completion")[..] else { panic!("one completion rule") };
    assert_eq!((n["lessonsRequired"].as_u64(), n["lessons"].as_u64(), n["approximate"].as_bool()), (Some(1), Some(2), Some(false)), "{n}");

    // One lesson: half of one lesson is the whole of it.
    let got = rise(vec![long.clone()], settings.clone());
    assert_eq!(got.course.completion.unwrap().course_rules, [CourseCompletionRule::AllSlides]);

    // Free navigation cannot count lessons: said to be approximate, and never fewer slides than the lesson count asks.
    let mut free = settings;
    free["navigationMode"] = "free".into();
    let got = rise(vec![short, long], free);
    assert_eq!(got.course.completion.clone().unwrap().course_rules, [CourseCompletionRule::SlidesVisited { minimum: 5 }]);
    assert_eq!(rules(&got, "completion")[0]["approximate"], true);
}

// --- Quiz lessons and buttons -------------------------------------------------
// Shapes read from the schema inside the Rise runtime; no authentic package has either.

fn quiz_lesson(id: &str, settings: Value) -> Value {
    let q = |n: u32| json!({ "id": format!("q{n}"), "title": format!("<p>Question {n}?</p>"), "correct": format!("a{n}-right"),
        "answers": [{ "id": format!("a{n}-wrong"), "title": "Wrong" }, { "id": format!("a{n}-right"), "title": "Right" }], "feedbackType": "ANY" });
    let several = json!({ "id": "q3", "type": "MULTIPLE_RESPONSE", "title": "<p>Both?</p>", "corrects": ["x", "y"],
        "answers": [{ "id": "x", "title": "X" }, { "id": "y", "title": "Y" }, { "id": "z", "title": "Z" }] });
    json!({ "id": id, "type": "quiz", "title": "Final check", "settings": settings, "items": [q(1), q(2), several] })
}

impl Learner {
    /// Answer every choice marked right (`right`), or the first wrong one.
    fn choose(&mut self, right: bool) {
        let slide = self.slide();
        let SlideKind::Quiz { question } = &slide.kind else { panic!("not a quiz: {}", slide.base.name) };
        let QuestionKind::MultipleChoice { choices, .. } = &question.kind else { panic!("not multiple choice") };
        let mut picked: Vec<Id> = choices.iter().filter(|c| c.correct == right).map(|c| c.id.clone()).collect();
        picked.truncate(if right { picked.len() } else { 1 });
        self.p.handle(Input::Submit { id: question.base.id.clone(), answer: Answer::Choices(picked) });
    }
}

#[test]
fn a_tracked_quiz_lesson_passes_at_its_own_mark_and_can_be_taken_again() {
    let got = rise(
        vec![json!([kc(true), go_on("completeBlock"), text("lesson")]), quiz_lesson("final", json!({ "passingScore": 60, "retryCount": 1 }))],
        json!({ "exportSettings": { "quizId": "final", "reporting": "passed-incomplete", "completionPercentage": 100 } }),
    );
    assert_eq!(got.course.scoring.passing_score, 60.0);
    let mut l = Learner::new(&got.course);
    l.answer(true);
    l.next().unwrap();
    l.next().unwrap();
    assert_eq!(l.next(), Err(Refusal::SlideIncomplete), "a quiz question must be answered");
    // One right of three: below 60. The knowledge check does not count.
    l.choose(true);
    l.next().unwrap();
    l.choose(false);
    assert_eq!(l.next(), Ok(()), "any answer lets the learner go on in a quiz lesson");
    l.choose(false);
    l.next().unwrap();
    assert!(matches!(l.slide().kind, SlideKind::Results { passing_score, retry_allowed: true, max_retries: 1, .. } if passing_score == 60.0));
    assert_eq!((l.status().as_str(), l.get("cmi.core.score.raw").as_deref()), ("incomplete", Some("33.33")), "passed-incomplete never says failed");
    l.relaunch(Api::Scorm12.suspend_limit());
    assert_eq!((l.status().as_str(), l.get("cmi.core.score.raw").as_deref()), ("incomplete", Some("33.33")));
    l.p.handle(Input::Retry);
    let first = l.slide();
    assert!(serde_json::to_string(&first).unwrap().contains("Question 1?"), "retry starts at the quiz, not at the knowledge check: {}", first.base.name);
    for i in 0..3 {
        l.choose(i < 2);
        l.next().unwrap();
    }
    assert_eq!((l.status().as_str(), l.get("cmi.core.score.raw").as_deref()), ("passed", Some("66.67")));
    let [t] = rules(&got, "tracking")[..] else { panic!("one tracking rule") };
    assert_eq!((t["mode"].as_str(), t["approximate"].as_bool()), (Some("quiz"), Some(false)), "{t}");
    let [q] = rules(&got, "quiz")[..] else { panic!("one quiz rule") };
    assert_eq!((q["passingScore"].as_f64(), q["retryCount"].as_i64(), q["questions"].as_u64(), q["converted"].as_u64()), (Some(60.0), Some(1), Some(3), Some(3)), "{q}");
}

#[test]
fn passed_failed_quiz_tracking_reports_the_failure() {
    let got = rise(vec![quiz_lesson("final", json!({ "passingScore": 90 }))], json!({ "exportSettings": { "quizId": "final", "reporting": "passed-failed" } }));
    let mut l = Learner::new(&got.course);
    for _ in 0..3 {
        l.choose(false);
        l.next().unwrap();
    }
    assert_eq!(l.status(), "failed");
    assert!(matches!(l.slide().kind, SlideKind::Results { retry_allowed: true, max_retries: 100, .. }), "no retryCount is unlimited in Rise");
}

fn buttons(items: Value) -> Value {
    let mut b = block("interactive", "button stack", items);
    b["family"] = json!("buttons");
    b
}

fn button_named<'a>(slide: &'a Slide, label: &str) -> &'a Block {
    slide.all_blocks().into_iter().find(|b| matches!(&b.kind, BlockKind::Button { label: l, .. } if l.0.values().any(|v| v == label))).unwrap_or_else(|| panic!("no button {label}"))
}

#[test]
fn a_button_to_another_lesson_goes_there_but_not_past_a_closed_one() {
    let jump = |label: &str, to: &str| json!({ "type": "lesson", "destination": to, "label": label, "description": "<p>See it</p>" });
    let link = json!({ "type": "link", "destination": "https://example.com/doc", "label": "Open the page" });
    let lessons = vec![
        json!([buttons(json!([jump("Skip ahead", "l2"), jump("Next lesson", "l1"), link]))]),
        json!([buttons(json!([jump("Back to the start", "l0")]))]),
        json!([text("last")]),
    ];
    let got = rise(lessons.clone(), json!({}));
    let slides: Vec<Slide> = got.course.slides().cloned().collect();
    assert!(serde_json::to_string(button_named(&slides[0], "Open the page")).unwrap().contains("https://example.com/doc"));
    let mut l = Learner::new(&got.course);
    let at = |l: &Learner, i: usize| assert_eq!(l.slide().id(), slides[i].id(), "expected slide {i}");
    // Restricted navigation: a lesson two ahead is closed, the next one is not.
    l.click(button_named(&slides[0], "Skip ahead").id());
    at(&l, 0);
    l.click(button_named(&slides[0], "Next lesson").id());
    at(&l, 1);
    l.next().unwrap();
    l.p.handle(Input::GoToSlide { slide_id: slides[1].id().clone() });
    l.click(button_named(&slides[1], "Back to the start").id());
    at(&l, 0);
    l.relaunch(Api::Scorm12.suspend_limit());
    l.click(button_named(&slides[0], "Skip ahead").id());
    at(&l, 2);

    let got = rise(lessons, json!({ "navigationMode": "free" }));
    let slides: Vec<Slide> = got.course.slides().cloned().collect();
    let mut l = Learner::new(&got.course);
    l.click(button_named(&slides[0], "Skip ahead").id());
    assert_eq!(l.slide().id(), slides[2].id());
}

#[test]
fn a_next_lesson_button_does_not_skip_the_lock_on_its_page() {
    let next = json!({ "type": "lesson", "destination": "l1", "label": "Next lesson" });
    let got = rise(vec![json!([audio("a.mp3"), buttons(json!([next]))]), json!([text("second")])], json!({}));
    let slides: Vec<Slide> = got.course.slides().cloned().collect();
    assert_eq!(slides.len(), 2);
    let mut l = Learner::new(&got.course);
    let button = button_named(&slides[0], "Next lesson").id().clone();
    l.click(&button);
    assert_eq!(l.slide().id(), slides[0].id(), "the audio has not ended");
    let m = l.media();
    l.end(&m[0]);
    l.click(&button);
    assert_eq!(l.slide().id(), slides[1].id());
}

// --- A course larger than SCORM 1.2 can remember ------------------------------

impl Learner {
    /// Do everything the current slide asks.
    fn finish_slide(&mut self) {
        for b in self.openers() {
            self.click(&b);
        }
        self.p.set_wall_clock(1.0);
        for b in self.slide().all_blocks().into_iter().filter(|b| matches!(b.kind, BlockKind::Video { .. })) {
            self.p.handle(Input::MediaSeen { block_id: b.id().clone(), duration_sec: 5.0 });
        }
        for m in self.media() {
            self.end(&m);
        }
        self.p.set_wall_clock(120_000.0);
        self.p.handle(Input::Tick { ms: 100.0 });
        if matches!(self.slide().kind, SlideKind::Quiz { .. }) {
            self.answer(true);
        }
    }
}

fn large(lessons: usize) -> Imported {
    let lesson = || json!([text("intro"), video("a.mp4"), go_on("completeBlock"), interactive("tabs"), go_on("completeBlock"), kc(true), go_on("completeBlock"), audio("a.mp3"), audio("b.mp3"), go_on("completeBlock"), text("end")]);
    rise((0..lessons).map(|_| lesson()).collect(), json!({}))
}

#[test]
fn a_large_course_resumes_within_scorm_1_2() {
    // 3 times and 7 times the largest package seen: the second is warned about, and both resume with the result and their place.
    for (lessons, warned) in [(12, false), (30, true)] {
        let got = large(lessons);
        let slides = got.course.slides().count();
        assert!(slides >= 60, "{slides}");
        let mut l = Learner::new(&got.course);
        for i in 0..slides {
            if i > 0 {
                l.next().unwrap_or_else(|r| panic!("slide {i}: {r:?}"));
            }
            l.finish_slide();
        }
        let before = (l.status(), l.get("cmi.core.score.raw"), l.slide().id().clone());
        assert_eq!(before.0, "passed");
        let full = encode_state(l.p.state(), &l.course, usize::MAX);
        assert!(full.starts_with("p1.") && full.len() > 4096, "{}", full.len());
        let sent = encode_state(l.p.state(), &l.course, Api::Scorm12.suspend_limit());
        assert!(sent.starts_with("p2.") && sent.len() <= 4096, "{}", sent.len());
        let (answers, visited) = (l.p.state().answers.len(), l.p.state().visited.len());
        l.relaunch(Api::Scorm12.suspend_limit());
        assert_eq!((l.status(), l.get("cmi.core.score.raw"), l.slide().id().clone()), before);
        assert_eq!(l.p.state().answers.len(), answers);
        assert_eq!(l.p.state().visited.len(), visited, "{slides} slides");
        assert_eq!(got.notes.iter().any(|n| n.contains("SCORM 1.2")), warned, "{slides} slides: {:?}", got.notes);
    }
}

#[test]
fn a_trimmed_resume_does_not_count_the_same_tab_twice() {
    let got = one(vec![interactive("tabs"), go_on("completeBlock"), text("after")]);
    let mut l = Learner::new(&got.course);
    let tabs = l.openers();
    assert_eq!(tabs.len(), 3);
    l.click(&tabs[0]);
    l.click(&tabs[1]);
    // The smallest form of the resume data, as a course too large for SCORM 1.2 gets.
    l.relaunch(0);
    l.click(&tabs[0]);
    assert_eq!(l.next(), Err(Refusal::Locked), "the third tab was never opened");
    for t in &tabs {
        l.click(t);
    }
    assert_eq!(l.next(), Ok(()));
}
