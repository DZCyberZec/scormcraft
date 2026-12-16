#!/usr/bin/env python3
"""Genera MATRICE-STORYLINE.md da STORYLINE.md e dai giudizi qui sotto.

Si ferma se: un ID manca o è doppio, un codice non è valido, un'ancora di
evidenza non esiste nel codice, un P1 non coperto non ha un posto nell'ordine,
uno stato "si" non ha evidenza.
Uso: python3 matrice.py
"""
import collections
import pathlib
import re

QUI = pathlib.Path(__file__).resolve().parent
RADICE = QUI.parents[2]

PREFISSI = {
    "S": "apps/studio/src/editor/",
    "T": "apps/studio/src/",
    "V": "apps/server/src/",
    "C": "crates/core/src/schema/",
    "P": "crates/player/src/",
    "U": "crates/player-ui/src/",
    "R": "crates/render/src/",
    "I": "crates/story/src/",
    "X": "crates/export/src/",
    "G": "crates/store/src/",
    "A": "crates/a11y/src/",
    "B": "experiments/ux-builder-v2/",
}

# Una riga per ID:  ID ~ stato ~ CRMSE ~ P ~ collocazione ~ dipendenze ~ evidenze ~ nota
# stato: S si, P parziale, N no, Q non verificato
# CRMSE: CREA, RECUPERA, MODIFICA, SALVA, RIESPORTA: s si, p parziale, n no, q ?, - non applicabile
# evidenze: "alias:file@testo" separate da " ; " (il testo viene risolto in file:riga)
DATI = r"""
STR-1~P~ssps s~1~AB: avanzato scene; semplice capitoli/lezioni~-~S:thumbnails.rs@fn new_scene ; S:story/ops.rs@pub fn duplicate_scene ; I:build.rs@scenes.push(Scene~le scene non si riordinano (manca un'operazione di spostamento scena)
STR-2~S~s-s--~3~A: vista mappa~STR-1~S:story/mod.rs@//! Story View~
STR-3~P~p-p ss~3~A: galleria nuova slide; B: '+' tra blocchi~-~S:actions.rs@pub fn new_slide ; S:actions.rs@pub fn duplicate_slide~non esiste il comando "stesso layout"; si duplica
STR-4~N~n-n--~3~A: modulo domanda accanto al canvas; B: la domanda è già un modulo~QUI-2~S:inspector/slide.rs@TriesSetting {}~le impostazioni domanda stanno nel pannello, non è una seconda vista
STR-5~P~s-s ss~3~A: Slide Size~-~S:ribbon/design.rs@Slide sizes offered ; I:build.rs@"stageSize"~dimensione per corso, non un predefinito per i nuovi progetti
STR-6~S~sssss~2~A: proprietà slide~-~S:slide_props.rs@Automatically, after the timeline ends ; I:slide.rs@base.advance_behavior =~
STR-7~S~sssss~3~A: proprietà slide~-~S:slide_props.rs@Reset content slides, resume quiz slides ; I:slide.rs@_ => SlideRevisit::Auto~
STR-8~S~sssss~3~A: proprietà slide~-~S:slide_props.rs@Pick up where they left off ; I:slide.rs@SlideRevisit::Resume~
STR-9~S~sssss~3~A: proprietà slide~-~S:slide_props.rs@Always start over ; I:slide.rs@SlideRevisit::Reset~
STR-10~N~nnnnn~3~A: proprietà slide~QUI-34,QUI-33~P:engine.rs@fn assessable~un solo punteggio per corso
STR-11~P~spsss~2~A: proprietà slide~-~S:slide_props.rs@Player buttons on this slide ; I:slide.rs@fn navigation(n: Node)~il pulsante Submit per slide non viene recuperato
STR-12~P~nnnpp~3~A: proprietà slide~PLY-24~U:app.rs@fn swipe( ; C:slides.rs@pub touch_gestures~interruttore a livello corso nello schema, non per slide; nessuna UI trovata
STR-13~P~spsss~3~A: proprietà slide~PLY-20~S:slide_props.rs@Player buttons on this slide ; I:slide.rs@fn navigation(n: Node)~deroga solo per i pulsanti di navigazione
STR-14~P~spsss~2~A: master~TEM-3~S:masters.rs@pub fn make_master ; C:blocks.rs@pub struct SlideMaster ; I:build.rs@Slide masters were not imported as masters~più master si; all'import diventano oggetti bloccati copiati su ogni slide
STR-15~P~pnpss~3~A: master~STR-14~S:masters.rs@pub fn delete_master ; S:slide_props.rs@Delete this master~mancano rinomina, duplica, preserva, elenco d'uso (non trovati)
STR-16~N~nnnnn~3~A: master~STR-14~C:blocks.rs@pub struct SlideMaster~un solo livello, nessun layout ereditato
STR-17~P~npnpq~3~A: master; B: modelli di lezione~STR-14~C:blocks.rs@pub enum PlaceholderType ; I:slide.rs@pub fn placeholders_of~segnaposto nello schema ma senza UI; l'import li usa solo per impaginare
STR-18~P~pppss~3~A: master~STR-14~S:ribbon/design.rs@Remove this slide's own background ; I:slide.rs@let show = root.attribute("showMasterSp")~sfondo per slide si; grafica master per layout solo all'import
STR-19~P~s-s ss~2~A: Designs; B: modelli~STR-16~S:designs.rs@//! Change design ; B:core/modelli.js@export~cambio impaginazione di una slide, non di più slide insieme
STR-20~P~npnss~3~A: master~STR-14,TRG-1~I:slide.rs@// The layout's own triggers run on every slide~i trigger di layout sono copiati su ogni slide; i master SCORMCraft non hanno trigger
STR-21~P~pnpss~1~A e B: aspetto feedback nel tema~QUI-21~S:player_questions.rs@Questions card ; C:course.rs@pub struct QuestionChrome~aspetto del pannello domanda, non layer di feedback; non recuperato
STR-22~P~sn sss~2~AB: modelli~-~S:actions.rs@pub fn insert_template ; B:core/modelli.js@export~
STR-23~N~nnnnn~3~A: libreria condivisa di slide~STR-22~S:components.rs@//! Components~i componenti si riusano solo dentro il corso
STR-24~S~-p-sq~1~AB: import dalla libreria~-~V:import.rs@scormcraft_story::looks_like_story ; I:lib.rs@pub fn import(~Storyline, PowerPoint e SCORM si; unica esclusione i file Articulate Studio
OBJ-1~S~sssss~2~A~-~S:ribbon/insert.rs@Add a shape ; I:shapes.rs@fn text_or_shape~
OBJ-2~P~pspss~3~A: forme~OBJ-1~I:preset.rs@fn callout~recupero come disegno; nel menu forme non risulta un fumetto
OBJ-3~S~sssss~1~AB: pulsante; semplice con stili da tema~STA-1~S:ribbon/insert.rs@Add a button ; I:shapes.rs@fn button( ; I:import_tests.rs@fn buttons_have_labels_fill_line_and_states~
OBJ-4~N~nnnpp~2~A: proprietà gruppo~STA-4~P:interact.rs@fn clicked_state~selected si alterna sul singolo blocco, senza esclusione
OBJ-5~S~sssss~2~A~-~S:ribbon/insert.rs@Add a hotspot ; I:shapes.rs@fn hotspot( ; I:import_tests.rs@fn a_hotspot_is_an_invisible_clickable_block~hotspot ovali/liberi diventano rettangoli
OBJ-6~P~spps s~2~AB: immagine~MED-7~I:shapes.rs@fn image( ; S:ribbon/insert.rs@Add a picture ; C:blocks.rs@pub struct ImageCrop~nessun editor immagine in Studio; ritaglio recuperato ma non modificabile
OBJ-7~P~pppss~3~A~OBJ-6~S:inspector/block.rs@BlockKind::Image { src, alt, .. }~si cambia il file mantenendo il blocco; segnaposto a forma libera no
OBJ-8~P~nppss~3~A: libreria personaggi~ANI-1~C:blocks.rs@pub struct Character ; I:shapes.rs@A character is a picture of a person in a pose~recuperati come immagine; Studio non crea personaggi
OBJ-9~P~p-pss~3~AB: libreria media~MED-7~T:assets.rs@api::delete_asset~libreria dei propri file, nessun catalogo stock
OBJ-10~N~nnnnn~2~A; B: blocco risposta aperta~VAR-2~I:shapes.rs@objects are not supported and were skipped~nessun blocco campo di testo
OBJ-11~P~nnnnn~2~A~OBJ-10~C:blocks.rs@Dial {~solo slider e dial raccolgono numeri
OBJ-12~N~nnnnn~2~AB: blocco tabella~-~R:html.rs@const TAGS~la sanificazione HTML non ammette table; tabelle Storyline saltate con nota
OBJ-13~N~nnnnn~3~AB: blocco formula~OBJ-12~R:html.rs@const TAGS~
OBJ-14~P~snsss~2~A: Embed; B: blocco incorpora~-~S:ribbon/insert.rs@Embed ; R:components/content.rs@srcdoc: ; I:shapes.rs@objects are not supported and were skipped~codice incorporato in sandbox; il web object Storyline non viene recuperato
OBJ-15~N~nnnnn~3~A: blocco panorama~OBJ-5~I:shapes.rs@objects are not supported and were skipped~
OBJ-16~P~nnpss~2~A; B: pagina già a scorrimento~-~C:blocks.rs@ScrollPanel { ; C:slides.rs@pub struct SlideScroll ; S:slide_props.rs@Scrolling height~scorre la slide intera; il pannello esiste nello schema ma non si inserisce ne si importa
OBJ-17~N~nnnnn~3~A: timeline~TML-1~C:blocks.rs@pub enum BlockKind~
OBJ-18~S~sssss~2~A~-~S:canvas/geom.rs@//! Pure geometry ; S:inspector/block.rs@"Arrange"~
OBJ-19~P~pp pss~3~A~OBJ-1~C:styling.rs@pub struct CornerRadii ; S:inspector/block.rs@"Radius"~raggio numerico si; unione forme no
OBJ-20~P~p-pss~3~A~OBJ-22~S:styles.rs@//! Saved styles~stili salvati al posto del pennello
OBJ-21~N~n-nss~3~A~ANI-14,TRG-32~S:actions.rs@fn paste_blocks~si incolla solo il blocco
OBJ-22~P~snsss~2~AB: stili dal tema~TEM-1~S:styles.rs@//! Saved styles ; C:course.rs@pub struct TextStylePreset ; I:build.rs@fn theme(pkg~stili testo Storyline non recuperati come stili
OBJ-23~P~npnss~3~A~-~C:styling.rs@pub enum TextOverflow ; I:shapes.rs@fn fitted_size~nessun controllo in Studio
OBJ-24~P~s-p ss~2~AB~TEM-4~S:ribbon/design.rs@Font for every text box ; I:fonts.rs@pub fn attach~rilevamento mancanti solo all'import, con font aperto sostitutivo
OBJ-25~P~nppss~3~A~-~I:shapes.rs@impl LinkMap~solo link https; nessuno stato hover/visitato
OBJ-26~P~pppqq~2~AB~TRD-7~I:text.rs@ListKind::Bullet => "<ul>" ; R:html.rs@"letter-spacing"~elenchi e spaziature si; RTL non trovato
STA-1~S~sssss~1~AB~-~S:inspector/states.rs@//! The States section ; I:shapes.rs@fn states_of~
STA-2~P~spsss~2~A; B: dal tema~STA-1~S:inspector/states.rs@//! The States section ; R:states.rs@"hover" ; I:shapes.rs@fn states_of~recuperate solo le differenze di riempimento, bordo, testo, immagine piena
STA-3~P~ppppp~3~A~STA-1~S:inspector/states.rs@//! The States section ; C:blocks.rs@pub const BUILTIN_STATES~down non è uno stato integrato: esiste solo come stato con nome
STA-4~S~sssss~1~AB~STA-1~P:interact.rs@if has("selected") ; I:shapes.rs@fn states_of~
STA-5~S~sssss~1~AB~STA-1~P:interact.rs@(has("visited") ; I:shapes.rs@fn states_of~
STA-6~S~sssss~2~A~STA-1~R:components.rs@if state == "disabled" ; C:blocks.rs@pub const BUILTIN_STATES~
STA-7~S~sssss~2~A~STA-1~R:motion.rs@state == "hidden"~
STA-8~N~ppppn~3~A~INT-1~C:blocks.rs@pub const BUILTIN_STATES~si può creare uno stato con quel nome ma nulla lo attiva
STA-9~P~pppsp~2~A~INT-1,STA-1~C:blocks.rs@"drop-correct"~stati presenti; attivazione automatica al rilascio non trovata
STA-10~N~nnnnn~3~A~STA-9~P:engine.rs@fn submit(~
STA-11~P~npnss~3~A: varianti personaggio~OBJ-8~C:blocks.rs@Character {~recupero solo come stati/immagini, non verificato
STA-12~S~sssss~2~A~STA-1~S:inspector/states.rs@"Starts as" ; I:shapes.rs@block.base.initial_state =~
STA-13~P~s-p ss~2~A~STA-1~S:inspector/states_model.rs@//! The data side of object states~duplica e riordino non trovati
STA-14~P~npnpp~3~A~STA-13~I:shapes.rs@fn state_picture~immagine come stato solo da import
STA-15~P~s-s--~3~A~STA-13~S:inspector/states.rs@Show the object in this state on the slide~anteprima dello stato, senza editor dedicato
LAY-1~S~sssss~1~A; B: generati da schede/fisarmonica~-~S:layers.rs@//! Layers ; C:slides.rs@pub struct SlideLayer ; I:import_tests.rs@fn layers_keep_their_settings~
LAY-2~P~s-p ss~2~A~LAY-1~S:layers.rs@"{} copy" ; S:layers.rs@"Move layer up"~copia tra slide non trovata
LAY-3~N~n-n--~3~A~LAY-2~S:layers.rs@"Layer Properties"~
LAY-4~S~s-s--~2~A~LAY-1~S:layers.rs@Show {name} while editing~
LAY-5~S~sssss~2~A~LAY-1~S:layers.rs@"Hide other layers" ; I:slide.rs@hide_other_layers: flag~
LAY-6~P~snsss~2~A~LAY-1~S:layers.rs@Hide objects on the base layer ; I:slide.rs@hide_base_objects: false~tutti si, singoli no; non recuperato
LAY-7~S~sssss~2~A~LAY-1~S:layers.rs@Hide layer when the timeline ends ; I:slide.rs@hide_on_timeline_end: flag~
LAY-8~N~nnnnn~3~A~PLY-13~C:slides.rs@pub struct SlideLayer~
LAY-9~S~sssss~1~AB~LAY-1~R:components.rs@role: if layer.is_dialog ; S:layers.rs@Modal: dim the slide behind it ; I:slide.rs@let modal = flag~
LAY-10~P~pppss~2~A~LAY-9~R:components.rs@"aria-label": "{layer.name}"~etichetta = nome del layer; nessuna descrizione
LAY-11~S~sssss~2~A~LAY-1~S:layers.rs@Prevent clicking on the base layer ; I:slide.rs@prevent_base_interaction: modal~
LAY-12~S~sssss~2~A~TML-1~S:layers.rs@Pause the base layer's timeline ; I:slide.rs@pause_base_timeline: flag~
LAY-13~P~spsss~3~A~LAY-1~S:layers.rs@Resume where it was left ; I:slide.rs@revisit_behavior: if node.attribute~manca "automatico"
TRG-1~P~spsss~1~A; B: nascosto dietro le interazioni~VAR-1~S:triggers/editor.rs@//! The trigger editor dialog ; I:trigger.rs@pub fn convert ; I:import_tests.rs@fn triggers_become_scormcraft_triggers~modifica dal pannello, non inline; l'import scarta con nota ciò che non mappa
TRG-2~S~sssss~1~A~LAY-1~S:triggers/kinds.rs@A::ShowLayer => ; I:trigger.rs@"showSubSlide" | "hideSubSlide"~
TRG-3~S~sssss~1~AB~STR-1~S:triggers/kinds.rs@A::GoToSlide => ; S:triggers/kinds.rs@A::GoToScene => ; I:trigger.rs@"jumpToSlide"~
TRG-4~P~spsss~1~A~STA-13~S:triggers/kinds.rs@A::SetState => ; I:trigger.rs@fn state_change~recuperato solo "imposta stato" verso stati esistenti
TRG-5~P~pnpss~3~A~TRG-4~S:triggers/kinds.rs@A::ToggleLayer => ; I:trigger.rs@state changes other than~toggle solo per layer e variabili booleane
TRG-6~P~spsss~1~A~VAR-3~S:triggers/kinds.rs@A::SetVariable => ; I:trigger.rs@fn set_variable~niente divisione, assegnazione da altra variabile saltata
TRG-7~S~sssss~2~A~-~S:triggers/kinds.rs@A::OpenLightbox => ; I:trigger.rs@"LightboxSlide"~
TRG-8~P~spsss~1~A; B: automatico nel quiz~QUI-2~S:triggers/kinds.rs@A::SubmitResults => ; S:triggers/kinds.rs@A::ShowFeedback => ; I:trigger.rs@"SubmitQuizSL" | "submitInteraction" =>~mostra risultato come azione propria no
TRG-9~N~nnnnn~3~A~TML-8~S:triggers/kinds.rs@A::RestartTimeline => ; I:trigger.rs@other => {~
TRG-10~N~nnnnn~2~A~ACC-4~I:trigger.rs@other => {~nessuna azione focus
TRG-11~N~nnnnn~3~A~-~I:trigger.rs@other => {~
TRG-12~N~nnnnn~3~A~QUI-44~I:trigger.rs@other => {~
TRG-13~P~pnpss~2~A~PUB-14~S:inspector/completion.rs@A variable has a value~si ottiene con variabile + regola di completamento
TRG-14~N~nnnnn~3~A: xAPI avanzato~PUB-3~P:xapi.rs@//! What an xAPI Learning Record Store~solo statement standard
TRG-15~N~nnnnn~3~A~-~I:trigger.rs@other => {~scelta di sicurezza da decidere prima; Embed in sandbox non parla col corso
TRG-16~P~ppppp~2~A e B~QUI-41~S:inspector/slide.rs@Review slide when wrong ; P:engine.rs@pub fn remediation ; S:triggers/kinds.rs@A::RestartCourse =>~solo ripasso della slide e riavvio corso
TRG-17~P~spsss~2~A~-~S:triggers/kinds.rs@E::Hover => ; I:trigger.rs@fn event(~clic e hover si; destro e clic esterno no
TRG-18~P~snsss~2~A~ACC-8~S:triggers/kinds.rs@E::KeyPress => ; U:app.rs@fn key_input ; I:trigger.rs@(_, other) => {~non recuperato dall'import
TRG-19~P~spsss~2~A~TML-1~S:triggers/kinds.rs@E::TimelineReach => ; I:trigger.rs@(_, "OnTimelineEvent")~i trigger su cue point vengono saltati
TRG-20~S~sssss~2~A~VAR-1~S:triggers/kinds.rs@E::VariableChange => ; I:trigger.rs@(_, "OnVariableValueChange")~
TRG-21~P~spsss~3~A~ANI-7~S:triggers/kinds.rs@E::MotionComplete => ; I:trigger.rs@(_, "OnAnimationComplete")~solo fine motion path
TRG-22~N~npnpp~3~A~TML-1~I:trigger.rs@"OnStart" | "OnEntersSlide"~entrata approssimata a inizio slide; uscita assente
TRG-23~P~snsss~3~A~INT-1~S:triggers/kinds.rs@E::DragDrop => ; R:components.rs@fn is_drag_source~solo rilascio di un oggetto su un altro
TRG-24~P~spsss~2~A~STR-11~S:triggers/kinds.rs@E::NextButton => ; I:trigger.rs@"OnNextButtonClick"~Next e Prev si, Submit no
TRG-25~S~sssss~3~A~INT-3~S:triggers/kinds.rs@E::VariableChange => ; I:trigger.rs@"OnSliderMoves"~tramite cambio della variabile legata
TRG-26~P~spsss~1~A~VAR-8~S:triggers/condition_fields.rs@//! The condition rows ; I:trigger.rs@fn conditions( ; I:import_tests.rs@fn comparisons_in_conditions_keep_their_operator~variabili interne Storyline (tranne punteggio) fanno saltare il trigger
TRG-27~S~sssss~2~A~STA-5~C:interactions.rs@pub struct StateCondition ; I:trigger.rs@dataType") == Some("state")~misto stato + OR saltato
TRG-28~N~nnnnn~3~A~INT-12~I:trigger.rs@fn conditions(~
TRG-29~P~spsss~2~A~TRG-26~C:interactions.rs@pub enum LogicOperator ; S:triggers/model.rs@pub fn~AND/OR si; riordino/duplica della singola condizione non verificato
TRG-30~N~n q nnn~1~A~TRG-26~C:interactions.rs@pub struct Trigger ; I:trigger.rs@pub fn convert~si fa con due trigger; l'import non legge un ramo else: possibile perdita senza nota, da provare
TRG-31~S~sssss~2~A~-~S:triggers/pane.rs@Off: click to switch on ; I:trigger.rs@enabled: flag(data, "enabled")~
TRG-32~P~p-pss~3~A~TRG-1~S:triggers/model.rs@copy.id = Id::new() ; S:triggers/all.rs@//! Every trigger in the course~duplica e elimina; copia tra slide non trovata
TRG-33~S~s-s--~2~A~-~S:triggers/pane.rs@//! The Triggers pane ; S:triggers/all.rs@//! Every trigger in the course~
VAR-1~S~sssss~1~A~-~S:variables.rs@//! The variables manager ; I:build.rs@VarType::Bool => ; I:story.rs@fn reads_variables_scenes_media_and_settings~
VAR-2~P~sspsp~2~A~-~I:build.rs@VarType::Text => ; C:interactions.rs@pub enum VariableType~limite 5000 caratteri contro 32767: troncato
VAR-3~P~spsss~2~A~-~I:build.rs@VarType::Number => ; S:variables.rs@//! The variables manager~numero fisso si, casuale no
VAR-4~P~snsss~3~A~INT-3~S:inspector/block.rs@fn range_section~la variabile si sceglie, non si crea da sola
VAR-5~S~sssss~1~A~VAR-1~R:html.rs@pub fn with_values ; P:engine.rs@pub fn text_values ; I:shapes.rs@text that shows a variable~solo variabili autore e punteggio
VAR-6~S~s-s--~3~A~VAR-1~S:variables.rs@Where {name} is used~
VAR-7~N~nnnnn~3~A~ACC-6~U:prefs.rs@//! What the learner likes~preferenze del discente non esposte come variabili
VAR-8~P~spsss~1~A~QUI-35~C:interactions.rs@pub enum ScoreVariable ; I:build.rs@tested_variables ; I:import_tests.rs@fn triggers_on_the_quiz_score_come_over~solo i 5 valori di punteggio; niente Question.Correct, Passed, Combined; più quiz fusi in uno
VAR-9~N~nnnnn~3~A~PLY-1~C:interactions.rs@pub enum ScoreVariable~
VAR-10~N~nnnnn~3~A~-~C:interactions.rs@pub enum ScoreVariable~
VAR-11~P~nnnss~3~A~PUB-16~C:course.rs@pub fn activity_id~id stabili di corso e slide, non leggibili come variabili
VAR-12~N~nnnnn~3~A~-~C:interactions.rs@pub enum ScoreVariable~
VAR-13~N~nnnnn~3~A~MED-5~C:interactions.rs@pub enum ScoreVariable~
VAR-14~N~nnnnn~3~A~TRD-7~C:interactions.rs@pub enum ScoreVariable~
TML-1~S~sssss~1~A~-~S:timeline.rs@//! The timeline ; I:shapes.rs@fn apply_timing~
TML-2~S~s-s--~3~A~-~S:popout.rs@//! Pop-out panes ; S:splitter.rs@//! A handle that resizes~
TML-3~P~snsss~3~A~-~S:timeline.rs@"Hide block" ; S:timeline.rs@"Lock block"~stato nascosto/bloccato di Storyline non letto dall'import
TML-4~P~pnpss~2~A~ACC-5~S:accessibility.rs@Decorative: screen readers skip it~si fa dal pannello accessibilita, non dalla timeline
TML-5~P~sspss~2~A~-~S:objects.rs@//! The Objects list ; S:group.rs@//! Group and ungroup ; I:shapes.rs@block.base.name = Some~
TML-6~S~sssss~2~A~TML-1~S:timing.rs@"Until the slide ends" ; C:blocks.rs@pub enum TimelineMode ; I:shapes.rs@TimelineMode::Always~
TML-7~P~s-s ss~3~A~TML-8~S:timing.rs@"Start at playhead"~allineamento a cue point non trovato
TML-8~P~snsss~2~A~TML-1~S:cues.rs@//! Cue points ; I:trigger.rs@triggers that run at a cue point~cue point non importati; tasto C non verificato
TML-9~S~s-s--~2~A~-~S:canvas.rs@//! The slide canvas ; S:playback.rs@//! Playing the slide on the canvas~
TML-10~P~spsss~3~A~ANI-1~S:effects.rs@//! Animation effects ; I:shapes.rs@fn animations(~durata nel pannello animazioni; trascinamento in timeline non verificato
TML-11~P~p-pss~3~A~-~S:slide_props.rs@0 uses the length~solo lunghezza automatica dal contenuto
TML-12~S~s-s--~3~A~-~S:timeline.rs@"Zoom in" ; S:preview.rs@//!~
TML-13~P~ppppp~3~A~MED-13~S:voiceover/model.rs@//! Subtitle editing~allinea i sottotitoli alla voce, non oggetti e animazioni
TML-14~N~nnnnn~3~A~TRD-1~C:slides.rs@pub struct SlideBase~una sola timeline per slide
ANI-1~P~spsss~2~A; B: solo preset del tema~TML-1~S:effects.rs@"Fly in from below" ; I:shapes.rs@fn effect_kind ; I:import_tests.rs@fn an_effect_with_no_match_is_still_noted~effetti senza corrispondente scartati con nota
ANI-2~P~spsss~2~A~ANI-1~S:effects.rs@"Fly out to left" ; I:shapes.rs@fn effect_kind~effetti senza corrispondente scartati con nota
ANI-3~P~spsss~3~A~ANI-1~S:effects.rs@Category::Emphasis ; I:shapes.rs@A::Pulse~recuperate solo grow e shake
ANI-4~P~ppppp~3~A~ANI-1~S:effects.rs@"Fly in from below" ; I:shapes.rs@fn effect_kind~solo direzione, come effetti separati
ANI-5~S~snsss~3~A~ANI-1~S:animation_pane.rs@One paragraph or bullet at a time~l'import non lo legge
ANI-6~S~sssss~2~A~ANI-1~S:animation_pane.rs@"Duration" ; I:shapes.rs@let dur = attr(effect, "dur")~
ANI-7~S~sssss~3~A~TML-1~S:canvas/motion_overlay.rs@//! Motion paths drawn ; I:path.rs@pub fn convert ; I:import_tests.rs@fn a_line_path_moves_its_object~5 forme (linea, arco, cerchio, loop, libera) contro 10; massimo 20 per oggetto
ANI-8~N~nnnnn~3~A~ANI-7~C:blocks.rs@pub struct MotionPath~il percorso non ha nome
ANI-9~P~spsss~3~A~ANI-7~S:animation_pane.rs@edit("end" ; I:path.rs@start_position: Some(start)~coordinate numeriche; snap non verificato
ANI-10~P~npnss~3~A~ANI-7~C:blocks.rs@pub struct MotionPath ; I:path.rs@let relative = flag~relative nello schema; controllo in Studio non trovato
ANI-11~P~spsss~3~A~ANI-7~S:animation_pane.rs@"Easing" ; S:animation_pane.rs@path.reverse ; I:path.rs@let easing = match~
ANI-12~P~npnss~3~A~ANI-7~I:path.rs@let relative = flag~
ANI-13~S~sssss~3~A~ANI-7~S:animation_pane.rs@path.orient_to_path ; I:path.rs@orient_to_path: flag~
ANI-14~N~n-nss~3~A~ANI-1~S:effects.rs@//! Animation effects~
ANI-15~P~spsss~2~A~-~S:ribbon/transitions.rs@TransitionType::Morph ; I:slide.rs@fn transition(trans~16 tipi; l'import ne riconosce 8, gli altri si perdono senza nota; transizioni dei layer no
ANI-16~P~s p sss~3~A~ANI-15~S:ribbon/transitions.rs@"Apply To All" ; I:slide.rs@let duration = attr(t, "dur")~niente sui master; direzione non recuperata
ANI-17~P~snsss~3~A~ANI-15~S:ribbon/transitions.rs@TransitionType::Morph ; U:transition.rs@Morph~
ANI-18~P~pnpss~3~A~ANI-1~S:effects.rs@"Custom" ; C:interactions.rs@pub struct PropertyTween~animazione personalizzata a proprietà, senza generazione da testo
INT-1~P~pnpss~2~A; B: blocco abbinamento~TRG-23~S:actions.rs@Layout::DragDrop => question ; S:triggers/kinds.rs@E::DragDrop => ; I:question.rs@multiChoiceIntr~domanda drag and drop e trigger di rilascio si; drag libero di Storyline non importato
INT-2~P~pnpss~3~A~INT-1~U:board.rs@anyone who can't drag~nella domanda i pezzi si agganciano alle zone; nel drag libero non verificato
INT-3~P~spsss~2~A; B: blocco cursore~VAR-3~S:ribbon/insert.rs@Add a slider, dial, info marker or embed ; I:shapes.rs@fn slider( ; I:import_tests.rs@fn a_slider_keeps_its_variable_range_and_step~il valore iniziale non è recuperato (diventa il minimo); limiti -9999..9999 non verificati
INT-4~P~nnnss~3~A~INT-3~R:components/content.rs@oninput: move |e|~sempre durante il trascinamento
INT-5~P~pppss~3~A~INT-3~S:inspector/block.rs@fn range_section~ridimensionabile; verticale e stile da tema non trovati
INT-6~N~nnnnn~3~A~INT-3~C:blocks.rs@Slider {~
INT-7~P~snsss~3~A~VAR-3~S:ribbon/insert.rs@tr("Dial") ; C:blocks.rs@Dial {~i dial Storyline sono saltati dall'import
INT-8~P~spsss~2~A; B: blocco immagine con punti~-~S:inspector/block.rs@Pop-up text (HTML) ; I:shapes.rs@fn marker( ; I:import_tests.rs@fn a_marker_keeps_where_its_label_sits~niente media dentro l'etichetta
INT-9~Q~qqqqq~3~A~INT-8~C:blocks.rs@Marker {~apertura al passaggio non verificata
INT-10~N~nnnnn~3~A~INT-8~C:blocks.rs@Marker {~
INT-11~N~nnnnn~3~A~INT-8~C:blocks.rs@Marker {~animazione pulsante non trovata
INT-12~P~spsss~2~A~TRG-7~P:engine.rs@CloseLightbox, ; I:trigger.rs@"LightboxSlide"~solo chiusura, niente Prev/Next
INT-13~P~--- -p~2~AB~PLY-24~U:app.rs@let swipe_down ; C:slides.rs@pub struct SlideScroll~swipe e scorrimento si; pinch dipende dal browser, non verificato
QUI-1~P~sqsss~1~AB~-~S:actions.rs@Layout::TrueFalse => question ; P:grade.rs@pub fn grade_question ; I:question.rs@const CHOICE_TAGS~import: solo come scelta multipla se l'oggetto è multiChoiceIntr; nessun campione vero/falso provato
QUI-2~S~sssss~1~AB: B ha il blocco quiz~-~S:actions.rs@Layout::MultipleChoice => question ; I:question.rs@pub fn build ; I:import_tests.rs@fn a_question_slide_becomes_a_quiz ; B:core/tipi-blocco.js@id: 'quiz'~
QUI-3~P~spsss~1~AB~QUI-2~S:inspector/slide.rs@Allow more than one answer ; I:question.rs@let allow_multiple~servono 2-50 scelte e una corretta, altrimenti resta slide normale
QUI-4~P~snsss~1~AB~-~S:actions.rs@Layout::FillInBlank => question ; U:quiz.rs@TextInput { right ; I:slide.rs@interactions are not supported~non importato
QUI-5~N~nnnnn~3~A~QUI-4~C:interactions.rs@pub enum QuestionKind~
QUI-6~P~snsss~1~AB~-~S:actions.rs@Layout::Matching => question ; U:quiz.rs@fn MatchingInputs ; I:slide.rs@interactions are not supported~un solo stile di abbinamento; non importato
QUI-7~P~nnnpp~2~AB~QUI-6~C:interactions.rs@Sequence { ordered_block_ids ; P:grade.rs@FreeformInteraction::Sequence~solo freeform nello schema, senza UI
QUI-8~P~pnpps~2~AB~QUI-4~C:interactions.rs@FillInBlank {~risposta come testo, senza tolleranza o intervalli
QUI-9~P~nnnpp~2~A~OBJ-5~P:grade.rs@FreeformInteraction::Hotspot~freeform nello schema e nel punteggio; Studio non lo crea
QUI-10~N~nnnnn~2~AB: blocco sondaggio~PUB-3~C:interactions.rs@pub enum QuestionKind~nessuna domanda senza punteggio
QUI-11~N~nnnnn~2~AB~QUI-10~C:interactions.rs@pub enum QuestionKind~
QUI-12~N~nnnnn~2~AB~OBJ-10~C:interactions.rs@pub enum QuestionKind~
QUI-13~N~nnnnn~3~AB~QUI-10~C:interactions.rs@pub enum QuestionKind~
QUI-14~N~nnnnn~3~AB~QUI-10~C:interactions.rs@pub enum QuestionKind~
QUI-15~P~nnnpp~2~A~INT-1~C:interactions.rs@pub enum FreeformInteraction ; P:grade.rs@pub fn grade_freeform~grading presente, UI di creazione e interazione nel player non verificate
QUI-16~P~nnnpp~2~A~QUI-15~C:interactions.rs@PickOne { choices: Vec<BlockChoice> } ; P:grade.rs@pub fn grade_freeform~grading presente, UI di creazione e interazione nel player non verificate
QUI-17~P~nnnpp~3~A~OBJ-10~C:interactions.rs@TextEntry {~manca il blocco di input
QUI-18~P~nnnpp~3~A~OBJ-5~C:interactions.rs@Hotspot { correct_block_ids~
QUI-19~N~nnnnn~3~A~TRG-18~S:triggers/kinds.rs@E::KeyPress =>~simulabile con trigger tasto, senza punteggio
QUI-20~N~nnnnn~3~A~QUI-15~C:slides.rs@pub freeform_interaction~
QUI-21~P~snsss~1~AB~-~S:inspector/question_settings.rs@For one answer in particular ; I:question.rs@let feedback_for~ALTO RISCHIO: l'import tiene solo il testo della voce AI del layer di feedback; testo e grafica dei layer di feedback si perdono
QUI-22~N~nnnnn~2~AB~QUI-26~U:quiz.rs@let retry = !correct ; C:interactions.rs@pub struct QuestionFeedback~solo "corretto/sbagliato"; riprova senza messaggio proprio
QUI-23~N~nnnnn~2~AB~QUI-41~C:interactions.rs@pub struct QuestionFeedback~
QUI-24~P~pnpss~3~A~QUI-21~S:inspector/question_settings.rs@What learners are told~testo semplice; niente audio o link nel feedback
QUI-25~P~pnpss~1~AB~TRG-3~S:inspector/slide.rs@Review slide when wrong ; P:engine.rs@pub fn remediation ; S:triggers/kinds.rs@E::QuizFail =>~ramificazione con trigger sugli esiti; non recuperata dall'import
QUI-26~S~sssss~1~AB~-~S:inspector/slide.rs@Tries per question ; I:question.rs@let max_attempts~
QUI-27~S~sssss~1~AB~-~S:inspector/question_settings.rs@Points lost for a wrong answer ; I:question.rs@let incorrect_points ; I:question.rs@fn choices_prompt_points_and_feedback~
QUI-28~P~nnnpp~1~AB: B ha il campo mescola~QUI-2~U:quiz.rs@fn shuffled ; B:core/tipi-blocco.js@id: 'quiz'~mescola solo gli abbinamenti, sempre; scelte multiple mai
QUI-29~P~snsss~2~A~-~S:pools.rs@//! Question pools ; I:build.rs@slides in question banks were not imported~banche non importate
QUI-30~S~snsss~2~A~QUI-29~P:engine.rs@fn draw_pools ; S:pools.rs@Drawn each attempt~
QUI-31~S~s-s ss~2~AB~-~S:question_file/read.rs@//! Reading questions from a spreadsheet~CSV (non xlsx)
QUI-32~N~nnnnn~3~A~QUI-33~I:build.rs@SCORMCraft keeps one score for the whole course~un punteggio per corso
QUI-33~P~pnpss~2~A~PUB-13~S:inspector/slide.rs@Knowledge check (practice)~graded e knowledge check; pre-check, custom, combinato no
QUI-34~P~nppss~1~AB~QUI-35~C:slides.rs@Results { ; I:slide.rs@kind = SlideKind::Results ; I:import_tests.rs@fn a_results_slide_uses_the_pass_mark~Studio non crea la slide risultati (solo import, JSON/MCP)
QUI-35~S~sssss~1~AB~-~S:inspector/slide.rs@Passing score % ; I:build.rs@course["scoring"]~soglia unica del primo quiz
QUI-36~N~nnnnn~3~A~QUI-32~C:course.rs@pub struct ScoringConfig~
QUI-37~P~--- ss~2~A~-~P:engine.rs@Every assessable item on the route~il player conta il percorso; non è un'opzione
QUI-38~P~nnnss~3~A~-~P:engine.rs@v.round()~percentuale mostrata arrotondata; non è un'opzione
QUI-39~N~nnnnn~2~AB~-~C:course.rs@pub struct ScoringConfig~
QUI-40~P~spsss~2~A~VAR-5~P:engine.rs@out.insert(format!("*.{}" ; R:html.rs@pub fn with_values~%...ScorePercent% e punti
QUI-41~N~nnnnn~2~AB~QUI-23~P:engine.rs@review_return~si rivede solo la slide di ripasso di una risposta errata
QUI-42~P~ppppp~3~A~QUI-41~P:engine.rs@pub fn remediation~
QUI-43~P~nppss~2~AB~QUI-34~C:slides.rs@Results { ; I:slide.rs@retry_allowed: false~nello schema con limite (max 3 predefinito); UI non trovata; l'import lo spegne
QUI-44~N~nnnnn~3~A~QUI-34~U:app.rs@scormcraft-results~
QUI-45~P~ssspq~3~A~PUB-3~P:xapi.rs@//! # What is sent~i cmi.interactions SCORM non risultano; xAPI parziale
MED-1~N~nnnnn~3~A~-~S:voiceover/mod.rs@//! The Voiceover window~solo forma d'onda e sottotitoli, niente taglio
MED-2~N~nnnnn~3~A~MED-1~C:blocks.rs@Video {~
MED-3~N~nnnnn~2~AB~-~S:voiceover/source.rs@//! Where the slide's recording comes from~si carica un file o si genera con voce sintetica
MED-4~P~pspss~1~AB: B usa l'indirizzo~-~R:components/content.rs@VideoProvider::Youtube => ; I:shapes.rs@let provider = if url.contains("youtube.com") ; B:core/tipi-blocco.js@id: 'video'~YouTube/Vimeo nel player; inserimento da indirizzo in Studio non trovato
MED-5~N~nnnnn~3~A~-~C:slides.rs@pub struct PlayerConfig~
MED-6~N~nnnnn~3~A~-~C:slides.rs@pub struct SlideAudio~
MED-7~P~s-p ss~2~AB~-~T:assets.rs@api::delete_asset ; S:inspector/asset_picker.rs@//! Choosing a media file~carica, scegli, elimina; uso e sostituzione globale non trovati
MED-8~Q~--qqq~3~A~MED-7~S:voiceover/source.rs@//! Where the slide's recording comes from~export della sola traccia non verificato
MED-9~S~sssss~3~A~-~G:assets.rs@"video/webm"~recupero verificato solo dal tipo di file
MED-10~P~s ssss~2~AB~-~S:voiceover/source.rs@Kokoro ; I:shapes.rs@engine: "elevenlabs".into()~voce locale Kokoro; script e voce originali conservati come dati
MED-11~P~pnpps~3~A~MED-10~S:voiceover/source.rs@Kokoro~solo velocità; SSML no
MED-12~P~s-sss~3~AB~MED-10~S:voiceover/source.rs@Kokoro~elenco voci del motore; filtri non verificati
MED-13~P~sssss~1~AB~-~S:voiceover/model.rs@//! Subtitle editing ; I:shapes.rs@vtt::parse ; I:import_tests.rs@fn narration_becomes_slide_audio_with_captions~tempi da pause/copione, non da riconoscimento vocale; captions dei video non importate
MED-14~P~s-s ss~2~A~MED-13~S:voiceover/subtitles.rs@//! The subtitles under the waveform ; I:vtt.rs@fn strip_tags~grassetto/corsivo no
MED-15~P~spsss~1~AB~MED-13~S:voiceover/subtitles.rs@Replace the subtitles with an .srt or .vtt file ; I:vtt.rs@pub fn parse~SRT e VTT; SBV e SUB no; nessun abbinamento automatico per nome
MED-16~P~s-s ss~3~A~MED-13~S:voiceover/subtitles.rs@Save the subtitles as a file~una slide alla volta
MED-17~P~pnpss~2~AB~MED-10~S:voiceover/source.rs@subtitles with it, timed~automatici solo con voce sintetica; nessuna trascrizione
MED-18~P~--- ss~2~AB~MED-13~U:panels.rs@fn TranscriptBody~trascrizione dai sottotitoli di slide, non dal file video
MED-19~S~s-s ss~2~AB~-~S:player_page.rs@Subtitle background ; C:slides.rs@pub struct CaptionStyle~
MED-20~N~nnnnn~3~A~TRG-1~S:triggers/kinds.rs@(mark("Media")~
SCR-1~P~pppss~3~A: carica video~-~C:interactions.rs@pub struct ScreenRecording ; S:ribbon/insert.rs@Add video or audio~nessuna registrazione; si carica un video fatto altrove
SCR-2~N~nnnpn~3~A~SCR-1~C:interactions.rs@pub enum ScreenRecordingMode~solo schema; player e Studio non lo usano
SCR-3~N~nnnpn~3~A~SCR-1~C:interactions.rs@pub enum ScreenRecordingMode~
SCR-4~N~nnnpn~3~A~SCR-1~C:interactions.rs@pub struct FrameHotspot~
SCR-5~N~nnnnn~3~A~SCR-1~C:interactions.rs@pub struct ScreenRecording~
SCR-6~N~nnnnn~3~A~SCR-1~C:interactions.rs@pub struct ScreenRecording~
PLY-1~P~spsss~1~AB: B ha indice capitoli/lezioni~-~U:panels.rs@scormcraft-outline ; I:slide.rs@base.show_in_menu = ; B:core/stato.js@creaBuilder~due livelli (scena, slide); struttura menu personalizzata non importata
PLY-2~P~spsss~2~AB~-~S:player_content.rs@fn GlossaryCard ; I:build.rs@if let Some(terms) ; I:import_tests.rs@fn player_settings_resources_and_glossary~import/export CSV no
PLY-3~S~sssss~1~AB~-~S:notes.rs@//! The notes pane ; U:panels.rs@Panel::Transcript => rsx! ; I:slide.rs@base.notes =~
PLY-4~P~spsss~2~AB~-~S:player_content.rs@Add resource ; I:build.rs@resources that are not titled https:// links~i file allegati di Storyline non sono importati
PLY-5~N~nnnnn~3~A~TRG-7~C:player_layout.rs@pub enum Widget~
PLY-6~P~snsss~3~A~-~S:player_page.rs@Move {name} earlier~posizione e ordine si; rinomina non verificata; layout Storyline non importato
PLY-7~S~snsss~3~A~PLY-6~S:player_page.rs@Open when the course starts ; S:player_page.rs@"Left panel"~layout non importato
PLY-8~P~pppss~2~AB~-~U:chrome.rs@fn LogoView ; C:slides.rs@pub cover_photo ; S:player_page.rs@"Course title"~logo senza testo alternativo; copertina senza UI trovata
PLY-9~N~nnnnn~3~AB~PLY-1~U:panels.rs@scormcraft-outline~B ha la ricerca solo in modifica
PLY-10~P~snsss~1~AB~-~S:inspector/slide.rs@Linear: finish each slide to move on ; P:engine.rs@NotVisited~l'import non scrive la navigazione: il corso diventa Linear senza salti (predefinito di course.rs), anche se in Storyline era libero
PLY-11~P~pnpss~2~AB~PLY-10~S:inspector/slide.rs@Locked: revisit only~il significato di Locked differisce: verificare
PLY-12~P~spsss~2~A~PLY-10~S:triggers/kinds.rs@A::LockNavigation => ; I:trigger.rs@fn navigation_button~blocco menu separato non trovato
PLY-13~P~ppppp~2~A~-~U:chrome.rs@fn Seekbar ; I:build.rs@cfg.show_seekbar = ; S:player_page.rs@"Seek bar"~mostra/nascondi; sola lettura non verificata
PLY-14~P~p-pss~2~A~PLY-13~P:guard.rs@//! ; S:inspector/slide.rs@Video guard: always~video guard: non si salta avanti prima di aver visto
PLY-15~S~sssss~1~AB~-~S:player_page.rs@"Play and pause" ; I:build.rs@cfg.show_volume =~
PLY-16~P~spsss~2~AB~-~U:chrome.rs@pub const SPEEDS ; I:build.rs@cfg.show_playback_speed =~0,75-2x
PLY-17~S~sssss~1~AB~MED-13~S:player_page.rs@Subtitles (CC) ; I:build.rs@cfg.show_captions =~
PLY-18~N~nnnnn~3~AB~-~S:player_page.rs@Add to {region}~solo il pieno schermo del video nativo
PLY-19~P~--- ss~2~AB~ACC-7~U:prefs.rs@pub enum CaptionSize ; U:captions.rs@//! The learner's subtitle settings~preferenze sottotitoli, velocità e volume; zoom, testo accessibile, scorciatoie no
PLY-20~P~snsss~3~A~-~S:player_page.rs@"Minimal"~preset minimo; player spento non verificato
PLY-21~S~snsss~2~AB~TEM-1~S:player_page.rs@"Brand colour" ; C:player_layout.rs@pub struct PlayerLook~colori del player Storyline non importati
PLY-22~P~pnpss~3~A~PLY-6~C:course.rs@pub struct Theme ; S:player_page.rs@//! The File backstage's Player page~il player sta nel tema, riusabile come pacchetto; salvataggio dalla UI non trovato
PLY-23~S~--- ss~1~AB~-~P:lms.rs@pub fn encode_state ; U:app.rs@Engine::resume(~SCORM 1.2 ha 4096 caratteri: stato ridotto a stadi
PLY-24~P~s-sss~1~AB~-~S:player_page.rs@On a phone ; C:slides.rs@pub mobile_orientation ; U:app.rs@fn swipe(~responsive si; limite di orientamento solo nello schema
PLY-25~S~snsss~3~AB~-~S:player_page.rs@"Slide counter"~
ACC-1~S~s-s--~1~AB~-~A:lib.rs@//! An accessibility check ; S:accessibility.rs@"Go to it"~senza miniature delle scene
ACC-2~P~spsss~1~AB~-~S:inspector/block.rs@"Alt text" ; I:shapes.rs@let alt = child(node, "alt") ; R:components.rs@let label = a11y.alt_text~l'import legge l'alt solo delle immagini
ACC-3~P~p-pss~3~AB: via assistente esterno~ACC-2~T:desktop/assistants.rs@//!~nessuna funzione interna; possibile con assistente via MCP, non provato
ACC-4~P~nnnpq~1~AB~-~C:a11y.rs@pub focus_order~campo nello schema; UI e uso nel player non trovati
ACC-5~S~snsss~2~AB~-~S:accessibility.rs@Decorative: screen readers skip it ; R:components.rs@"aria-hidden": if a11y.decorative~non recuperato dall'import
ACC-6~N~nnnnn~3~AB~-~U:prefs.rs@//! What the learner likes~
ACC-7~P~--- -p~3~AB~-~U:app.rs@scormcraft-stagearea~zoom del browser; nessun controllo nel player, non verificato
ACC-8~P~--- ss~2~AB~TRG-18~U:app.rs@fn key_input~frecce/Invio/Esc; non disattivabili
ACC-9~Q~--qqq~2~AB~-~U:app.rs@scormcraft-chrome~salto della navigazione non verificato
ACC-10~P~pspss~2~AB~-~R:html.rs@const TAGS ; I:text.rs@ListKind::Bullet => "<ul>"~elenchi e link si; titoli semantici non garantiti
ACC-11~P~--- ss~2~AB~QUI-21~U:quiz.rs@scormcraft-quiz~feedback del player, non layer; contrasto non misurato qui
ACC-12~P~--- ss~1~AB~-~R:components.rs@let keyboard = !env.editing ; U:board.rs@anyone who can't drag~blocchi con clic raggiungibili da tastiera; marker e tendine non verificati
ACC-13~N~nnnnn~2~AB~MED-2~C:blocks.rs@Video {~
ACC-14~P~--- ss~1~AB: alternativa già nella domanda~INT-1~U:board.rs@anyone who can't drag~domanda: prendi e posa senza trascinare; drag libero con trigger senza alternativa verificata
ACC-15~P~pnpps~2~AB~-~C:a11y.rs@pub reduced_motion~movimento ridotto nello schema; GIF non fermabili, etichette slider e lingua delle parti no
TEM-1~P~pppss~1~AB: B ha i preset tema~-~C:course.rs@pub struct Theme ; I:build.rs@fn theme(pkg ; I:import_tests.rs@fn the_masters_colours_and_fonts_become_the_course_theme ; B:core/tema.js@OPZIONI_TEMA~colori e font; master e feedback master non come tema
TEM-2~P~pppss~3~A~TEM-1~I:build.rs@scheme.link = scheme.colors~un tema per corso; altri master a colori fissi
TEM-3~P~spsss~2~AB~TEM-1~C:course.rs@pub struct ThemeColors ; S:ribbon/design.rs@"Theme Colours"~
TEM-4~S~sssss~2~AB~TEM-1~C:course.rs@pub struct ThemeFonts ; I:build.rs@let family =~
TEM-5~P~snsss~3~A~-~C:styling.rs@pub struct BackgroundStack ; S:ribbon/design.rs@"Background"~sfondo per slide e tema; libreria di stili sfondo no
TEM-6~P~p-pss~3~AB~TEM-1~S:themes.rs@//! Theme packs in the editor ; T:library.rs@async fn import_theme~si importa un pacchetto tema; salvarlo dal corso non trovato
TEM-7~P~s-sss~3~AB~TEM-3~C:course.rs@pub palette ; S:ribbon/design.rs@"Theme Colours"~
TEM-8~N~n-n--~3~AB~TEM-3~S:ribbon/design.rs@"Theme Colours"~
TEM-9~P~p-sss~2~AB~TEM-1~S:themes.rs@//! Theme packs in the editor ; V:themes.rs@//! Theme packs~pacchetti tema dell'organizzazione con font e immagini
PRV-1~S~s-s--~1~AB~-~S:preview.rs@//! Slide show ; B:app/ui/anteprima.js@export~
PRV-2~P~s-s--~2~A~PRV-1~S:ribbon/commands.rs@Preview from this slide~da slide corrente; scena o selezione isolata no
PRV-3~P~s-s--~3~A~PRV-1~S:preview.rs@//! Slide show~menu e replay del player; non verificato
PRV-4~Q~q-q--~3~A~PRV-1~S:preview.rs@//! Slide show~ritorno all'editor sulla slide vista non verificato
PRV-5~P~s-s--~1~AB~PLY-24~S:phone_view.rs@//! The phone view ; B:app/ui/anteprima.js@export~desktop e telefono verticale; tablet e orizzontale no
PRV-6~N~n-n--~3~A~TRG-15~S:preview.rs@//! Slide show~si usa la console del browser
PRV-7~P~--- -q~2~AB~-~S:preview.rs@//! Slide show~stesso player dell'export (bene); comportamenti LMS non provabili
PUB-1~S~s-sss~1~AB~-~X:manifest.rs@Version::Scorm12 => format! ; S:backstage.rs@("scorm12", "SCORM 1.2"~
PUB-2~S~s-sss~1~AB~PUB-1~X:manifest.rs@Version::Scorm2004 => format! ; S:backstage.rs@("scorm2004"~
PUB-3~P~s-sss~2~AB~-~S:backstage.rs@("xapi" ; P:xapi.rs@//! What an xAPI Learning Record Store~lingua e launch URL non configurabili da UI (non verificato)
PUB-4~N~n-n-n~3~A~PUB-3~X:manifest.rs@pub enum Version~cmi5 rifiutato
PUB-5~N~n-n-n~3~-~-~X:manifest.rs@pub enum Version~
PUB-6~S~s-sss~2~AB~-~S:backstage.rs@("web"~
PUB-7~N~n-n-n~3~A~-~X:manifest.rs@pub enum Version~
PUB-8~N~n-n-n~3~AB~-~X:manifest.rs@pub enum Version~crates/docx è un segnaposto
PUB-9~S~s-sss~2~AB~-~S:review.rs@//! Review ; V:review.rs@//! Review ; S:review_file.rs@//! Review without accounts~link di revisione (server) o file (app Mac)
PUB-10~N~n-n-n~3~-~PUB-6~X:manifest.rs@pub enum Version~si usa web o LMS proprio
PUB-11~N~n-n-n~3~A~PUB-3~P:xapi.rs@//! # Launch~xAPI o SCORM, non entrambi
PUB-12~P~snsss~1~AB~-~S:inspector/completion.rs@A share of the slides is viewed ; C:interactions.rs@pub enum CourseCompletionRule~l'import non scrive regole: vale il predefinito "tutte le slide"
PUB-13~P~snsss~1~AB~QUI-35~S:inspector/completion.rs@The quiz score reaches a minimum~regola sul punteggio non importata: vale "tutte le slide"
PUB-14~P~pnpss~2~A~VAR-1~S:inspector/completion.rs@A variable has a value~completamento su variabile impostata da trigger; regole combinabili tutte/almeno una
PUB-15~P~nnnss~1~AB~PUB-1~P:lms.rs@pub fn cmi_values~stato calcolato dal player, non scelto dall'autore
PUB-16~S~s-sss~1~AB~-~X:manifest.rs@scormcraft-{} ; C:course.rs@pub fn activity_id~
PUB-17~P~pppsp~2~AB~-~C:course.rs@pub struct CourseMetadata ; I:build.rs@fn core_properties ; S:inspector/slide.rs@label: tr("Title")~nel manifest va solo il titolo; UI per titolo e lingua
PUB-18~N~nnnnn~3~A~MED-7~C:blocks.rs@Video {~
PUB-19~N~n-n-n~3~AB~MED-7~G:assets.rs@fn classify~nessuna ricompressione
PUB-20~N~n-n-n~3~A~-~X:lib.rs@pub fn export_scorm~solo corso intero
PUB-21~P~s-s s-~3~AB~-~S:backstage.rs@"Download package"~scarica zip; FTP ed email no
PUB-22~N~n-n-n~3~-~PUB-16~X:lib.rs@pub fn export_scorm~si ricarica il pacchetto
TRD-1~N~npnpq~3~A: servizio di traduzione scelto dall'autore~TRD-10~C:course.rs@pub supported_locales ; S:find_replace.rs@//!~una lingua per corso in Studio
TRD-2~N~n-n--~3~A~TRD-1~C:course.rs@pub supported_locales~
TRD-3~N~n-n--~3~A~TRD-1~S:player_content.rs@fn GlossaryCard~il glossario del player non è un glossario di traduzione
TRD-4~N~n-n--~3~A~TRD-1~C:course.rs@pub supported_locales~
TRD-5~P~nnnpq~3~A~TRD-1~C:slides.rs@pub src: BTreeMap<LocaleKey, MediaSrc>~media per lingua solo nello schema
TRD-6~P~--- -p~2~AB~-~U:i18n.rs@//!~etichette tradotte secondo lingua del corso; personalizzazione no
TRD-7~N~nnnnn~3~AB~-~C:course.rs@pub supported_locales~
TRD-8~N~nnnnn~3~A~TML-14~C:slides.rs@pub struct SlideBase~
TRD-9~P~p-pss~3~A~-~S:color_fixes.rs@//! Text that is hard to read~correzioni solo di colore, non di overflow
TRD-10~N~n-n-n~3~AB~TRD-1~S:find_replace.rs@//!~
TRD-11~N~n-n-n~3~AB~TRD-1~S:find_replace.rs@//!~
TRD-12~P~--- --~3~A~PUB-9~V:review.rs@//! Review~revisione nel contesto, senza flusso di traduzione
AI-1~P~p-p ss~3~AB: assistente esterno via MCP~-~T:desktop/assistants.rs@//!~nessuna chat interna
AI-2~P~p-p ss~3~AB~AI-1~S:question_file/mod.rs@//! Questions from a spreadsheet~domande da CSV o da assistente via MCP
AI-3~N~n-n--~3~AB~MED-7~T:assets.rs@api::delete_asset~si caricano immagini fatte altrove
AI-4~P~s-sss~3~AB~MED-10~S:voiceover/source.rs@Kokoro~voce si; effetti sonori no
AI-5~N~nnnnn~3~AB: video caricato~MED-4~S:ribbon/insert.rs@Add video or audio~
AI-6~N~nnnnn~3~A~ANI-18~S:effects.rs@"Custom"~
AI-7~P~ppppp~3~AB~MED-13,ACC-2~S:voiceover/model.rs@//! Subtitle editing~solo sottotitoli da voce sintetica
REV-1~P~s-sss~2~AB~PUB-9~V:review.rs@revision that was current~il link mostra la revisione di quando è nato; si ricondivide
REV-2~S~s-sss~2~AB~PUB-9~S:review.rs@Points at a spot on the slide ; G:reviews.rs@pub expires_at~
REV-3~S~s-s--~2~AB~REV-2~S:review.rs@Go to the slide~
REV-4~S~s-sss~2~AB~REV-2~S:review.rs@"Reopen" ; S:review.rs@Resolved ({count})~
REV-5~P~p-pss~3~AB~PUB-9~V:review.rs@A reviewer has no account ; G:reviews.rs@pub fn~link con token, scadenza e revoca; password e commenti spenti no
REV-6~N~n-n--~3~A~PUB-9~V:review.rs@//! Review~il corso sorgente resta sul server, nessun caricamento separato
"""

# Voci che il censimento segna "ecosistema": motivo dell'esclusione ; equivalente indipendente
ECOSISTEMA = {
    "STR-22": ("catalogo di modelli del fornitore", "modelli propri di lezione e di slide, pacchetti tema"),
    "STR-23": ("servizio cloud di squadra Articulate", "libreria di slide condivisa del proprio tenant (da fare)"),
    "OBJ-8": ("personaggi proprietari in licenza Articulate", "immagini proprie o a licenza aperta, con varianti come stati"),
    "OBJ-9": ("Content Library in abbonamento", "libreria media del tenant; eventuale fonte a licenza aperta"),
    "STA-11": ("legate ai personaggi Articulate", "stati con immagine per qualunque figura"),
    "TRG-14": ("formulazione legata a Storyline; il bisogno è tracciare eventi scelti", "azione che invia uno statement xAPI definito dall'autore"),
    "VAR-11": ("identificativi interni di Storyline", "id stabili di corso, slide e blocco già nel formato"),
    "QUI-45": ("comportamento specifico del freeform Storyline", "testo della domanda sempre nei report"),
    "MED-10": ("voci di un servizio incluso nell'abbonamento", "voce sintetica locale (Kokoro)"),
    "MED-11": ("dipende dalle voci del fornitore", "velocità e pronuncia sul motore scelto"),
    "MED-12": ("libreria voci del fornitore", "scelta tra le voci del motore locale"),
    "TEM-9": ("Brand Kit legato all'account Articulate", "pacchetti tema dell'organizzazione"),
    "PUB-9": ("Review 360 è un servizio del fornitore", "link di revisione propri (già presenti)"),
    "PUB-10": ("Reach 360 è l'LMS del fornitore", "export web o SCORM su LMS a scelta"),
    "PUB-22": ("Connected Packages è un servizio del fornitore", "pacchetto ripubblicato con identificatore stabile"),
    "TRD-1": ("Articulate Localization è un servizio a pagamento integrato", "XLIFF e/o servizio di traduzione scelto dall'autore"),
    "AI-1": ("AI Assistant in abbonamento", "assistente esterno collegato via MCP"),
    "AI-5": ("funzione Labs del fornitore", "video di presentatore caricato o generato con strumenti a scelta"),
}

# P1 non ancora coperti, nell'ordine in cui farli (prima ciò che oggi si perde).
ORDINE_P1 = [
    "QUI-21", "PLY-10", "PUB-12", "PUB-13", "PUB-15", "TRG-30", "QUI-25", "QUI-34",
    "QUI-1", "QUI-3", "QUI-4", "QUI-6", "QUI-28",
    "TRG-1", "TRG-4", "TRG-6", "TRG-8", "TRG-26", "VAR-8",
    "MED-4", "MED-13", "MED-15", "ACC-2", "ACC-4", "ACC-12", "ACC-14",
    "STR-1", "STR-21", "TEM-1", "PLY-1", "PLY-24", "PRV-5",
]

STATI = {"S": "si", "P": "parziale", "N": "no", "Q": "non verificato"}
CAP = {"s": "si", "p": "parziale", "n": "no", "q": "?", "-": "n.a."}

_file = {}


def risolvi(ancora):
    alias, resto = ancora.split(":", 1)
    nome, testo = resto.split("@", 1)
    rel = PREFISSI[alias] + nome
    righe = _file.setdefault(rel, (RADICE / rel).read_text(encoding="utf-8").splitlines())
    for i, riga in enumerate(righe, 1):
        if testo in riga:
            return f"{alias}:{nome}:{i}"
    raise SystemExit(f"ancora non trovata: {ancora}")


def cella(t):
    return t.replace("|", "/").strip()


def main():
    censimento = {}
    sezioni = collections.OrderedDict()
    sez = None
    for riga in (QUI / "STORYLINE.md").read_text(encoding="utf-8").splitlines():
        if riga.startswith("## "):
            sez = riga[3:]
        elif riga.startswith("| S-"):
            c = [x.strip() for x in riga.strip("|").split("|")]
            censimento[c[0]] = (c[1], c[-1])
            sezioni.setdefault(sez, []).append(c[0])

    voci = {}
    for riga in DATI.strip().splitlines():
        campi = riga.split("~")
        assert len(campi) == 8, riga
        ident, stato, cap, pri, coll, dip, evid, nota = campi
        ident = "S-" + ident
        cap = cap.replace(" ", "")
        assert ident not in voci, f"doppio {ident}"
        assert stato in STATI and len(cap) == 5 and set(cap) <= set(CAP) and pri in "123", riga
        prove = [risolvi(a) for a in evid.split(" ; ") if a]
        assert stato != "S" or prove, f"si senza evidenza: {ident}"
        voci[ident] = dict(stato=stato, cap=cap, pri=int(pri), coll=coll, dip=dip, prove=prove, nota=nota)

    assert set(voci) == set(censimento), (set(censimento) - set(voci), set(voci) - set(censimento))
    eco = {i for i, (_, tipo) in censimento.items() if tipo.startswith("ecosistema")}
    assert eco == {"S-" + k for k in ECOSISTEMA}, eco ^ {"S-" + k for k in ECOSISTEMA}
    p1_aperti = {i for i, v in voci.items() if v["pri"] == 1 and v["stato"] != "S"}
    assert p1_aperti == {"S-" + k for k in ORDINE_P1}, (p1_aperti ^ {"S-" + k for k in ORDINE_P1})

    out = ["# Matrice Storyline contro SCORMCraft", ""]
    w = out.append
    w("Stato al 2026-12-16, ramo spike/builder-import-20261216. Generata da `matrice.py` (non modificare a mano).")
    w("")
    w("## Metodo")
    w("- Input: le voci di `STORYLINE.md`. Una riga per ID; `matrice.py` si ferma se ne manca una o se un'evidenza citata non esiste.")
    w("- Evidenza: lettura statica del codice e dei test. Eseguiti `cargo test` di scormcraft-story, scormcraft-player, scormcraft-export (307 test, tutti verdi) e `node --test` di ux-builder-v2 (200, tutti verdi). Studio e player non avviati; nessun file `.story` reale importato (i test usano campioni costruiti nel codice).")
    w("- L'evidenza è il punto del codice su cui poggia il giudizio, non sempre un test. Per i `no` indica il posto dove la funzione starebbe (elenco di tipi, ramo di scarto): l'assenza viene da ricerca testuale.")
    w("- CREA = un autore la crea da zero nella UI di Studio (solo JSON/MCP o schema = parziale o no). RECUPERA = l'import `crates/story` la porta. MODIFICA = si cambia in Studio. SALVA = sta nello schema del corso e si conserva. RIESPORTA = il pacchetto esportato la esegue. `n.a.` = comando dell'editor per cui la capacità non ha senso; `?` = non verificato.")
    w("- Stato = la funzione esiste in SCORMCraft; il recupero dall'import si giudica a parte, nella colonna R.")
    w("- Priorità: il riferimento principale del builder a lezione continua è Rise; Storyline è authoring avanzato. P1 = perdita di contenuto all'import o base comune a tutti i corsi; P2 = avanzato richiesto spesso; P3 = il resto. Sono proposte.")
    w("- Collocazione: A = studio avanzato (apps/studio), B = builder semplice (experiments/ux-builder-v2, che oggi non importa e non esporta SCORM), AB = entrambi.")
    w("- Prefissi evidenze: " + "; ".join(f"`{k}:` = {v}" for k, v in PREFISSI.items()) + ".")
    w("")
    w("## Conteggi")
    n = len(voci)
    stati = collections.Counter(v["stato"] for v in voci.values())
    pri = collections.Counter(v["pri"] for v in voci.values())
    w(f"- Voci: {n}. RIPROPORRE: {n - len(eco)}. ESCLUDERE (ecosistema Articulate, bisogno conservato): {len(eco)}.")
    w("- Stato in SCORMCraft: " + ", ".join(f"{STATI[k]} {stati[k]}" for k in "SPNQ") + ".")
    w("- Priorità: " + ", ".join(f"P{k} {pri[k]}" for k in (1, 2, 3)) + ".")
    w("")
    w("| Capacità | si | parziale | no | ? | n.a. |")
    w("|---|---|---|---|---|---|")
    for i, nome in enumerate(["CREA", "RECUPERA", "MODIFICA", "SALVA", "RIESPORTA"]):
        c = collections.Counter(v["cap"][i] for v in voci.values())
        w(f"| {nome} | " + " | ".join(str(c[k]) for k in "spnq-") + " |")
    w("")
    w("| Sezione | voci | si | parziale | no | non verificato | P1 |")
    w("|---|---|---|---|---|---|---|")
    for s, ids in sezioni.items():
        c = collections.Counter(voci[i]["stato"] for i in ids)
        w(f"| {s} | {len(ids)} | " + " | ".join(str(c[k]) for k in "SPNQ") + f" | {sum(voci[i]['pri'] == 1 for i in ids)} |")
    w("")
    w("## P1 da fare, in ordine")
    for k, ident in enumerate(ORDINE_P1, 1):
        i = "S-" + ident
        v = voci[i]
        w(f"{k}. {i} {cella(censimento[i][0])} ({STATI[v['stato']]}): {cella(v['nota']) or 'da completare'}")
    coperti = [i for i, v in voci.items() if v["pri"] == 1 and v["stato"] == "S"]
    w("")
    w(f"P1 già coperti, da non rompere ({len(coperti)}): {', '.join(coperti)}.")
    w("")
    w("## Matrice")
    w("Colonne C R M S E = CREA, RECUPERA, MODIFICA, SALVA, RIESPORTA.")
    for s, ids in sezioni.items():
        w("")
        w(f"### {s}")
        w("")
        w("| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |")
        w("|---|---|---|---|---|---|---|---|---|---|---|---|")
        for i in ids:
            v = voci[i]
            if i in eco:
                motivo, equivalente = ECOSISTEMA[i[2:]]
                cat = f"ESCLUDERE: {motivo}. Bisogno: {censimento[i][1].split(':', 1)[1].strip()}. Equivalente: {equivalente}"
            else:
                cat = "RIPROPORRE"
            prove = ", ".join(v["prove"])
            stato = f"{STATI[v['stato']]} ({prove})" + (f". {v['nota']}" if v["nota"] else "")
            dip = ", ".join("S-" + d for d in v["dip"].split(",")) if v["dip"] != "-" else "-"
            w("| " + " | ".join(map(cella, [i, censimento[i][0], cat, stato, *(CAP[x] for x in v["cap"]), v["coll"], f"P{v['pri']}", dip])) + " |")

    w("")
    w("## Esclusioni (in breve)")
    w("Si esclude il prodotto o servizio Articulate, non il bisogno.")
    w("")
    for k, (motivo, equivalente) in ECOSISTEMA.items():
        w(f"- S-{k}: {motivo} -> {equivalente}.")
    w("")
    w("## Estensioni originali proposte")
    w("Non sono voci di Storyline. Sono proposte, non decisioni.")
    w("1. Rapporto di import per slide: cosa è stato recuperato, approssimato o perso, con salto alla slide (le note di `crates/story` oggi sono un elenco di testi e conteggi, per lo più senza indicare la slide).")
    w("2. Conservare accanto al corso l'XML originale di ciò che si scarta, per recuperarlo quando l'importatore migliora.")
    w("3. Controllo \"parità prima di pubblicare\": domande senza feedback, completamento predefinito dopo un import, drag senza alternativa da tastiera.")
    w("4. Trasformazione guidata di layer e trigger ricorrenti (schede, fisarmonica, flashcard) nei blocchi del builder semplice.")
    w("5. Traduzione per file XLIFF indipendente dal fornitore, con ritraduzione dei soli segmenti cambiati.")
    (QUI / "MATRICE-STORYLINE.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"voci {n} | eco {len(eco)} | stati {dict(stati)} | priorità {dict(sorted(pri.items()))} | P1 aperti {len(p1_aperti)}")


if __name__ == "__main__":
    main()
