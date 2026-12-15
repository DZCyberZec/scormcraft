//! End to end through the public API only: a package in, a course out, the
//! uploaded assets swapped in with `resolve`.

use std::collections::BTreeMap;
use std::io::{Cursor, Write};

use scormcraft_scorm::{import, resolve, ImportError, ImportKind, ScormVersion};

fn zip(files: &[(&str, &[u8])]) -> Vec<u8> {
    let mut w = zip::ZipWriter::new(Cursor::new(Vec::new()));
    let opts = zip::write::SimpleFileOptions::default();
    for (name, data) in files {
        w.start_file(*name, opts).unwrap();
        w.write_all(data).unwrap();
    }
    w.finish().unwrap().into_inner()
}

const MANIFEST_2004: &str = r#"<?xml version="1.0"?>
<manifest xmlns="http://www.imsglobal.org/xsd/imscp_v1p1" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3" xmlns:imsss="http://www.imsglobal.org/xsd/imsss">
 <metadata><schema>ADL SCORM</schema><schemaversion>2004 4th Edition</schemaversion></metadata>
 <organizations default="org"><organization identifier="org"><title>Onboarding</title>
  <item identifier="i1" identifierref="r1"><title>Welcome</title></item>
  <item identifier="i2" identifierref="r2"><title>Interactive demo</title></item>
  <item identifier="i3" identifierref="r3"><title>Check</title></item>
 </organization></organizations>
 <resources>
  <resource identifier="r1" type="webcontent" adlcp:scormType="sco" href="content/welcome.html"><file href="content/welcome.html"/></resource>
  <resource identifier="r2" type="webcontent" adlcp:scormType="sco" href="content/demo/index.html"><file href="content/demo/index.html"/></resource>
  <resource identifier="r3" type="imsqti_item_xmlv2p1" href="quiz/q1.xml"><file href="quiz/q1.xml"/></resource>
 </resources>
</manifest>"#;

const QUESTION: &str = r#"<assessmentItem identifier="q1" title="Safety">
 <responseDeclaration identifier="R" cardinality="single"><correctResponse><value>yes</value></correctResponse></responseDeclaration>
 <itemBody><choiceInteraction responseIdentifier="R"><prompt>Wear a helmet?</prompt>
  <simpleChoice identifier="yes">Yes</simpleChoice><simpleChoice identifier="no">No</simpleChoice></choiceInteraction></itemBody></assessmentItem>"#;

fn package() -> Vec<u8> {
    zip(&[
        ("imsmanifest.xml", MANIFEST_2004.as_bytes()),
        ("content/welcome.html", b"<html><body><h1>Welcome</h1><p>Glad you are here.</p><img src=\"../img/logo.png\" alt=\"Logo\"></body></html>"),
        ("content/demo/index.html", b"<html><head><script src=\"app.js\"></script></head><body><div id=\"app\"></div></body></html>"),
        ("content/demo/app.js", b"document.getElementById('app').textContent='hi'"),
        ("img/logo.png", b"\x89PNG"),
        ("quiz/q1.xml", QUESTION.as_bytes()),
    ])
}

#[test]
fn converts_a_mixed_package_and_resolves_assets() {
    let mut imported = import(&package()).unwrap();
    assert_eq!(imported.kind, ImportKind::Converted);
    assert_eq!(imported.scorm_version, Some(ScormVersion::V2004));
    assert_eq!(imported.course.scenes.len(), 1);
    assert_eq!(imported.course.slides().count(), 3);

    let names: Vec<&str> = imported.assets.iter().map(|a| a.name.as_str()).collect();
    assert!(names.contains(&"logo.png") && names.contains(&"app.js"), "{names:?}");

    let mut media = BTreeMap::new();
    let mut urls = BTreeMap::new();
    for (i, a) in imported.assets.iter().enumerate() {
        media.insert(a.placeholder.clone(), format!("uploads/{i}/{}", a.name));
        urls.insert(a.placeholder.clone(), format!("https://cdn.example/{i}/{}", a.name));
    }
    resolve(&mut imported.course, &media, &urls).unwrap();

    let json = serde_json::to_string(&imported.course).unwrap();
    assert!(!json.contains("scorm-import/"), "every placeholder is replaced");
    assert!(json.contains("uploads/") && json.contains("https://cdn.example/"));
}

#[test]
fn rejects_what_is_not_a_package() {
    assert!(matches!(import(b"plain text"), Err(ImportError::NotAZip(_))));
    assert!(matches!(import(&zip(&[("readme.txt", b"hi")])), Err(ImportError::NoManifest)));
    assert!(matches!(import(&zip(&[("../evil.txt", b"x")])), Err(ImportError::UnsafePath(_))));
}

/// The course `import` makes of a restricted Rise package with a video slide, then a quiz.
fn rise_restricted() -> std::sync::Arc<scormcraft_core::schema::Course> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let block = |ty: &str, variant: &str, items: serde_json::Value| serde_json::json!({ "id": "b", "type": ty, "family": ty, "variant": variant, "items": items });
    let data = serde_json::json!({ "course": { "title": "C", "navigationMode": "restricted", "exportSettings": { "completionPercentage": 100 }, "lessons": [{ "type": "blocks", "title": "L", "items": [
        block("multimedia", "video", serde_json::json!([{ "media": { "video": { "key": "v.mp4" } } }])),
        block("divider", "continue", serde_json::json!([])),
        block("text", "paragraph", serde_json::json!([{ "paragraph": "<p>Plain</p>" }])),
    ] }] } });
    let runtime = format!("__jsonp(\"runtime-data.js\",\"{}\")", STANDARD.encode(serde_json::to_vec(&data).unwrap()));
    let manifest = b"<manifest><organizations><organization><title>T</title></organization></organizations></manifest>";
    let pkg = zip(&[("scormcontent/runtime-data.js", runtime.as_bytes()), ("imsmanifest.xml", manifest), ("scormcontent/assets/v.mp4", b"video")]);
    std::sync::Arc::new(import(&pkg).unwrap().course)
}

/// The id the player puts on a video's `ended`: that of the block it draws (`data-id` and `MediaEnded`).
fn video_id(p: &scormcraft_player::Player) -> scormcraft_core::Id {
    use scormcraft_core::schema::BlockKind;
    p.current_slide().all_blocks().into_iter().find(|b| matches!(b.kind, BlockKind::Video { .. })).expect("a video on the slide").id().clone()
}

#[test]
fn a_rise_video_unlocks_next_when_it_ends_in_the_player() {
    use scormcraft_player::{Effect, Input, Player, Refusal};
    let mut p = Player::new(rise_restricted(), 1);
    p.set_wall_clock(0.0);
    p.handle(Input::Start);
    p.handle(Input::Next); // past the cover
    let refused = |fx: &[Effect]| fx.iter().find_map(|e| if let Effect::Refused { reason } = e { Some(*reason) } else { None });
    // The guard is on for every device, not only a phone: Next waits for the video's length on the clock.
    assert_eq!(refused(&p.handle(Input::Next)), Some(Refusal::VideoGuard), "held until the video has run its length");
    let id = video_id(&p);
    p.set_wall_clock(1_000.0);
    p.handle(Input::MediaSeen { block_id: id.clone(), duration_sec: 10.0 });
    p.set_wall_clock(12_000.0);
    p.handle(Input::MediaEnded { block_id: id });
    assert_eq!(refused(&p.handle(Input::Next)), None, "ended video, after its length, unlocks Next");
}

#[test]
fn a_rise_video_on_a_phone_unlocks_next_after_its_timer() {
    use scormcraft_player::{Effect, Input, Player, Refusal};
    let mut p = Player::new(rise_restricted(), 1);
    p.set_mobile_device(true);
    p.set_wall_clock(0.0);
    p.handle(Input::Start);
    p.handle(Input::Next); // past the cover
    let id = video_id(&p);
    p.set_wall_clock(1_000.0);
    p.handle(Input::MediaSeen { block_id: id.clone(), duration_sec: 10.0 });
    // Ended early (a seek to the end): held until the timer has run out.
    p.set_wall_clock(2_000.0);
    p.handle(Input::MediaEnded { block_id: id });
    let refused = |fx: &[Effect]| fx.iter().find_map(|e| if let Effect::Refused { reason } = e { Some(*reason) } else { None });
    p.set_wall_clock(3_000.0);
    assert_eq!(refused(&p.handle(Input::Next)), Some(Refusal::VideoGuard));
    p.set_wall_clock(12_000.0);
    assert_eq!(refused(&p.handle(Input::Next)), None, "the held end counts once the timer is out");
}
