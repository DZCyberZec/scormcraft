//! A course saved by the fork before it was aligned with upstream: both had
//! numbered their format 1.7.0, with different new fields.

use scormcraft_core::schema::Course;

#[test]
fn a_course_saved_by_the_fork_still_opens_with_nothing_lost() {
    // Written by the Rise importer as it was at fork commit 4bd952c: tabs with
    // button icons and `aria-selected`, a guarded video, a file to download.
    let saved = include_str!("fixtures/fork-course-1.7.0.json");
    let course = Course::from_json(saved).expect("opens and validates");
    let written = serde_json::to_value(&course).unwrap();
    assert_eq!(
        written,
        serde_json::from_str::<serde_json::Value>(saved).unwrap()
    );
    for part in [
        r#""schemaVersion":"1.7.0""#,
        r#""icon":"check""#,
        r#""selected":true"#,
        r#""videoGuard":"always""#,
    ] {
        assert!(saved.contains(part), "the fixture lost {part}");
    }
}
