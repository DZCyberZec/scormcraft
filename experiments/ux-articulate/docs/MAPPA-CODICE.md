# Mappa del codice verificata sullo SHA 7fb80cd (sola lettura)

Verifica statica: i simboli esistono; il significato di ogni riga è dedotto da nome e contesto, non ho eseguito test. Percorsi relativi alla radice del repository.

| Area | File:riga | Simbolo | Cosa fa oggi |
|---|---|---|---|
| Modalità | apps/studio/src/editor/interface.rs:32, :109 | `simple()`, `tab_visible(id, simple)` | Interfaccia Semplice/Avanzata e schede del nastro visibili |
| Comandi | apps/studio/src/editor/ribbon/commands.rs:37, :136-138 | `enum Cmd`, `Cmd::Preview/Present/Export` | Comandi di nastro e menu |
| Comandi | ribbon/commands.rs:59, :278, :321, :495, :523 | `Cmd::CourseSettings`, `Widget::CourseSettings`, `TabId::Course` | NUOVO: scheda Corso del nastro |
| Comandi | ribbon/office.rs:57, :83, :100-108, :526-532 | `run()`, bracci Preview/Present/Export, `VideoGuardSetting { ribbon }` | Esecuzione comandi e widget impostazioni nel nastro |
| Proprietà | apps/studio/src/editor/inspector/block.rs:85-92, :111, :205 | `ArrangeSection` (prima di `KindPanel`), `LayoutSection`, `SizingSection`, `BlockA11ySection` | Pannello blocco; Layout/Sizing solo in Avanzata |
| Quiz/video | inspector/slide.rs:87, :435, :477, :532 | `QuestionPanel`, `VIDEO_GUARDS`, `CourseSettings`, `VideoGuardSetting` | Pannello domanda, tre modalità guardia (off/mobile/always) |
| Quiz/video | crates/core/src/schema/course.rs:94 | `enum VideoGuard` | Schema 1.6.0 (icone bottone: 1.7.0) |
| Quiz/video | crates/player/src/guard.rs:19; crates/player-ui/src/guard.rs:79 | `active(mode, mobile)`, `use_video_guard` | Timer a tempo reale (logica pura + lato UI) |
| Navigazione | apps/studio/src/editor/thumbnails.rs:92, :175 | `Thumbnails`, `Thumb` | Miniature (rendering differito) |
| Navigazione | apps/studio/src/editor/statusbar.rs:13, :59-79 | `StatusBar`, toggle Desktop/Phone, zoom | Barra di stato |
| Navigazione | apps/studio/src/editor/phone_view.rs:28; apps/studio/src/studio.css | `PhoneCanvas` | Vista telefono dell'editor |
| Mobile | crates/render/src/flow.rs:75, :82 | `is_reflow_root`, `reflows(slide)` | Slide a flusso vs coordinate fisse |
| Mobile | crates/player-ui/src/app.rs:961, :1074 | `Viewport`, `PhonePage` | Viewport telefono del player |
| Interazioni | crates/scorm/src/rise.rs:876, :882 | `tabs()`, `(2..=8).contains(len)` | Importa schede/fisarmonica di Rise (gruppi 2-8) — NON in model.rs |
| Interazioni | crates/scorm/src/model.rs:157, :285, :308, :318, :350, :412, :422, :430 | `TAB_LABEL_MAX=28`, `tab_row`, `tab_label`, `tabs_per_row`, `tabs_slide`, `marker_prefix`, `is_tab_name`, `labeled_graphic_slide` | Slide a schede con un livello per voce; ripete titolo e pulsanti nei livelli; punti sull'immagine |
| Rendering | crates/render/src/components.rs:33, :454, :487 | `Reflow`, `layer_boxes`, `BlockView` | Render blocchi e livelli |
| Rendering | crates/core/src/schema/a11y.rs:65 | `BlockA11y.selected` | NUOVO: `aria-selected` |
| Rendering | crates/render/src/icons.rs | registro icone SVG | NUOVO: icone sui pulsanti. File aggiunto dopo lo SHA di partenza 7fb80cd, commit 4bd952c (non c'era a 7fb80cd) |
| Rendering | crates/player-ui/src/player.css | stili del player | (selettori non verificati) |

## Discrepanze con docs/SPEC.md
1. I percorsi di `ribbon/`, `inspector/`, `thumbnails.rs`, `statusbar.rs`, `phone_view.rs` vanno prefissati con `apps/studio/src/editor/`.
2. `tabs()` e il vincolo 2-8 stanno in `rise.rs`, non in `model.rs`. (`MAX_GROUP_DEPTH = 8` in core/limits.rs è un'altra cosa: profondità di annidamento.)
3. Mancanti nella SPEC: `player-ui/src/guard.rs`, `VideoGuard` in core, `Icon` in studio/icons.rs:129, `BlockA11y.selected`, `labeled_graphic_slide`, `Cmd::CourseSettings`, `TabId::Course`.
4. Confermati: `ArrangeSection` precede `KindPanel`, `reflows()` in flow.rs, `simple()`, `Cmd::Preview/Present/Export`, taglio etichette a 28 caratteri.
