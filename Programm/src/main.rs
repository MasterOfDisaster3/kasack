#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Kasack: Fenster und Befehle. Die Oberfläche liegt in `ui/`, die Dateiablage in `datei.rs`.
//! Der Kern öffnet keine Verbindung ins Internet. Die Oberfläche tut es nur beim Anlegen des Kontos.
mod datei;
use base64::{prelude::BASE64_STANDARD, Engine};
use datei::{Datei, Fehler};
use serde::Serialize;
use std::{fs, path::{Path, PathBuf}, sync::{atomic::{AtomicBool, AtomicU64, Ordering}, Mutex}, time::{SystemTime, UNIX_EPOCH}};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

type Erg<T> = Result<T, String>;
type Saetze = Vec<(String, String)>;
#[derive(Default)]
struct Stand { offen: Mutex<Option<Datei>>, schliessen: AtomicU64, darf_zu: AtomicBool, mitgegeben: Mutex<Option<PathBuf>> }

fn f(e: Fehler) -> String { e.kennung() }
fn mit<T>(s: &State<Stand>, tun: impl FnOnce(&mut Datei) -> datei::Erg<T>) -> Erg<T> {
    let mut g = s.offen.lock().map_err(|_| "SONST Sperre")?;
    tun(g.as_mut().ok_or("ZU")?).map_err(f)
}
/// Nur im Prüflauf: eigener Ordner statt Dokumente, Einstellungen und Auswahlfenster.
fn pruefordner() -> Option<PathBuf> { if cfg!(feature = "pruefung") { std::env::var_os("KASACK_PRUEF_ORDNER").map(PathBuf::from) } else { None } }
fn merkzettel(a: &AppHandle) -> Option<PathBuf> { pruefordner().or_else(|| a.path().app_config_dir().ok()).map(|o| o.join("zuletzt.txt")) }
fn merken(a: &AppHandle, p: &Path) { if let Some(m) = merkzettel(a) { if let Some(o) = m.parent() { let _ = fs::create_dir_all(o); } let _ = fs::write(m, p.to_string_lossy().as_bytes()); } }
fn text(p: &Path) -> String { p.to_string_lossy().into() }

#[derive(Serialize)]
struct Info { zuletzt: Option<String>, da: bool, vorschlag: String, fassung: String, system: &'static str, pruefung: bool }
#[tauri::command]
fn info(app: AppHandle, s: State<Stand>) -> Info {
    let z = s.mitgegeben.lock().ok().and_then(|mut x| x.take()).or_else(|| merkzettel(&app).and_then(|m| fs::read_to_string(m).ok()).map(PathBuf::from));
    let o = pruefordner().or_else(|| app.path().document_dir().ok()).or_else(|| app.path().home_dir().ok()).unwrap_or_default().join("Kasack");
    let mut v = o.join("Kasack.kasack");
    let mut n = 2;
    while v.exists() { v = o.join(format!("Kasack {n}.kasack")); n += 1; }
    Info { da: z.as_ref().is_some_and(|p| p.is_file()), zuletzt: z.map(|p| text(&p)), vorschlag: text(&v), fassung: app.package_info().version.to_string(), system: std::env::consts::OS, pruefung: cfg!(feature = "pruefung") }
}

/// Auswahlfenster des Systems. `art`: oeffnen | neu | speichern
fn fragen(app: &AppHandle, w: &WebviewWindow, art: &str, name: &str, endung: &str) -> Option<PathBuf> {
    if let Some(o) = pruefordner() { return Some(o.join(name)); }
    let mut d = app.dialog().file().set_parent(w);
    if !endung.is_empty() { d = d.add_filter(if endung == "kasack" { "Kasack-Datei" } else { "Datei" }, &[endung]); }
    let p = if art == "oeffnen" { d.blocking_pick_file() } else { d.set_file_name(name).blocking_save_file() }?.into_path().ok()?;
    Some(if art != "oeffnen" && !endung.is_empty() && p.extension().is_none_or(|e| !e.eq_ignore_ascii_case(endung)) { PathBuf::from(format!("{}.{endung}", text(&p))) } else { p })
}
#[tauri::command(async)]
fn ort_waehlen(app: AppHandle, w: WebviewWindow, art: String, name: String) -> Option<String> { fragen(&app, &w, &art, &name, "kasack").map(|p| text(&p)) }

#[tauri::command(async)]
fn anlegen(app: AppHandle, s: State<Stand>, pfad: String, passwort: String, saetze: Saetze) -> Erg<String> {
    let p = PathBuf::from(pfad);
    let (d, ns) = Datei::anlegen(&p, &passwort, &saetze).map_err(f)?;
    *s.offen.lock().map_err(|_| "SONST Sperre")? = Some(d);
    merken(&app, &p);
    Ok(ns)
}
#[derive(Serialize)]
struct Inhalt { saetze: Saetze, sicherung: Option<String>, pfad: String, warnung: Option<String> }
#[tauri::command(async)]
fn oeffnen(app: AppHandle, s: State<Stand>, pfad: String, geheim: String, notfall: bool, tag: String) -> Erg<Inhalt> {
    let mut g = s.offen.lock().map_err(|_| "SONST Sperre")?;
    if g.is_some() { return Err("SCHONOFFEN".into()); }
    let p = PathBuf::from(&pfad);
    let (d, saetze) = match Datei::oeffnen(&p, &geheim, notfall) {
        Err(Fehler::Schreibschutz) => { let vom = datei::nur_ansehen(&p, &geheim, notfall).map_err(f)?; return Ok(Inhalt { saetze: vec![], sicherung: Some(vom), pfad, warnung: None }); }
        x => x.map_err(f)?,
    };
    let sicherung = d.sicherung_vom();
    if sicherung.is_some() { return Ok(Inhalt { saetze: vec![], sicherung, pfad, warnung: None }); } // Sicherungen bleiben zu, erst eine Arbeitskopie
    let warnung = datei::tagessicherung(&d, &tag, false).err().map(f); // der Stand vor der heutigen Arbeit
    merken(&app, &p);
    *g = Some(d);
    Ok(Inhalt { saetze, sicherung, pfad, warnung })
}
#[tauri::command(async)]
fn zurueckholen(sicherung: String, ziel: String) -> Erg<()> { datei::zurueckholen(Path::new(&sicherung), Path::new(&ziel)).map_err(f) }
#[tauri::command(async)]
fn speichern(s: State<Stand>, setzen: Saetze, weg: Vec<String>) -> Erg<()> { mit(&s, |d| d.speichern(&setzen, &weg)) }
#[tauri::command(async)]
fn lesen(s: State<Stand>, k: String) -> Erg<String> { mit(&s, |d| d.lesen(&k)) }
#[tauri::command(async)]
fn passwort_stimmt(s: State<Stand>, passwort: String) -> Erg<()> { mit(&s, |d| d.stimmt(&passwort)) }
/// Neues Passwort (oder das bisherige) und immer ein neuer Notfallschlüssel
#[tauri::command(async)]
fn neu_verschluesseln(s: State<Stand>, passwort: String) -> Erg<String> { mit(&s, |d| d.neu_verschluesseln(&passwort)) }
#[derive(Serialize)]
struct Kopie { pfad: String, eintraege: usize, selber_datentraeger: bool }
#[tauri::command(async)]
fn sicherung(app: AppHandle, w: WebviewWindow, s: State<Stand>, tag: String) -> Erg<Option<Kopie>> {
    let kurz = mit(&s, |d| Ok(d.kurz()))?;
    let Some(z) = fragen(&app, &w, "speichern", &format!("Kasack {kurz} Sicherung {tag}.kasack"), "kasack") else { return Ok(None) };
    let (n, selber) = mit(&s, |d| Ok((d.sichern(&z, &tag)?, datei::selber_datentraeger(&z, &d.pfad))))?;
    Ok(Some(Kopie { pfad: text(&z), eintraege: n, selber_datentraeger: selber }))
}
#[tauri::command(async)]
fn umziehen(app: AppHandle, w: WebviewWindow, s: State<Stand>, saetze: Saetze, anhaenge: Vec<String>) -> Erg<Option<(String, Vec<String>)>> {
    let Some(z) = fragen(&app, &w, "neu", "Kasack neu.kasack", "kasack") else { return Ok(None) };
    let fehlen = mit(&s, |d| d.umziehen(&z, saetze, &anhaenge))?;
    merken(&app, &z);
    Ok(Some((text(&z), fehlen)))
}
#[tauri::command]
fn ordner_zeigen(s: State<Stand>) -> Erg<()> {
    let g = s.offen.lock().map_err(|_| "SONST Sperre")?;
    let p = g.as_ref().map(|d| d.pfad.clone()).ok_or("ZU")?;
    tauri_plugin_opener::reveal_item_in_dir(p).map_err(|e| format!("SONST {e}"))
}
#[tauri::command]
fn mail(adresse: String) -> Erg<()> {
    if !adresse.starts_with("mailto:") { return Err("SONST Nur Mail".into()); }
    if pruefordner().is_some() { return Ok(()); }
    tauri_plugin_opener::open_url(adresse, None::<&str>).map_err(|e| format!("SONST {e}"))
}
/// Anhang oder Datenausgabe an einen Ort, den die Person selbst wählt.
#[tauri::command(async)]
fn herausgeben(app: AppHandle, w: WebviewWindow, name: String, inhalt: String) -> Erg<Option<String>> {
    let name: String = name.chars().map(|c| if c.is_control() || "/\\:*?\"<>|".contains(c) { '-' } else { c }).collect();
    let endung = Path::new(&name).extension().map(|x| x.to_string_lossy().to_string()).unwrap_or_default();
    let b = BASE64_STANDARD.decode(inhalt).map_err(|_| "SONST Inhalt")?;
    let Some(z) = fragen(&app, &w, "speichern", &name, &endung) else { return Ok(None) };
    fs::write(&z, b).map_err(|e| f(e.into()))?;
    Ok(Some(text(&z)))
}
#[tauri::command]
fn drucken(w: WebviewWindow, titel: String) -> Erg<()> {
    let ziel = std::env::var_os("KASACK_PRUEF_DRUCK").filter(|_| pruefordner().is_some()).map(PathBuf::from);
    if pruefordner().is_some() && ziel.is_none() { return Ok(()); }
    #[cfg(target_os = "macos")]
    { w.with_webview(move |v| mac_druck(v.inner(), v.ns_window(), &titel, ziel.as_deref())).map_err(|e| format!("SONST {e}")) }
    #[cfg(not(target_os = "macos"))]
    { let _ = titel; w.print().map_err(|e| format!("SONST {e}")) } // Ränder und Seitenzahlen kommen dort aus dem Stil (@page)
}
/// Die Druckfunktion des Mac übergeht `@page`. Darum hier: Ränder, dazu Name, Datum und Seitenzahl auf jeder Seite.
#[cfg(target_os = "macos")]
fn mac_druck(ansicht: *mut std::ffi::c_void, fenster: *mut std::ffi::c_void, titel: &str, ziel: Option<&Path>) {
    use objc2::{msg_send, rc::Retained, runtime::{AnyObject, Sel}};
    use objc2_app_kit::{NSPrintHeaderAndFooter, NSPrintInfo, NSPrintJobSavingURL, NSPrintOperation, NSPrintSaveJob};
    use objc2_foundation::{NSNumber, NSString, NSURL};
    // Sicher: `with_webview` ruft im Hauptfaden auf und liefert gültige Zeiger auf WKWebView und NSWindow.
    unsafe {
        let (a, f) = (&*(ansicht as *mut AnyObject), &*(fenster as *mut AnyObject));
        let vorlage = NSPrintInfo::sharedPrintInfo();
        let i: Retained<NSPrintInfo> = msg_send![&*vorlage, copy];
        i.setLeftMargin(40.0); i.setRightMargin(40.0); i.setTopMargin(46.0); i.setBottomMargin(50.0);
        let d: Retained<AnyObject> = msg_send![&*i, dictionary];
        let _: () = msg_send![&*d, setObject: &*NSNumber::new_bool(true), forKey: NSPrintHeaderAndFooter];
        if let Some(z) = ziel {
            let _: () = msg_send![&*i, setJobDisposition: NSPrintSaveJob];
            let _: () = msg_send![&*d, setObject: &*NSURL::fileURLWithPath(&NSString::from_str(&text(z))), forKey: NSPrintJobSavingURL];
        }
        let o: Retained<NSPrintOperation> = msg_send![a, printOperationWithPrintInfo: &*i];
        o.setJobTitle(Some(&NSString::from_str(titel)));
        o.setCanSpawnSeparateThread(true);
        if ziel.is_some() { o.setShowsPrintPanel(false); o.setShowsProgressPanel(false); }
        let _: () = msg_send![&*o, runOperationModalForWindow: f, delegate: None::<&AnyObject>, didRunSelector: None::<Sel>, contextInfo: std::ptr::null_mut::<std::ffi::c_void>()];
    }
}

/// Datei schließen, auf Wunsch mit frischer Tagessicherung, und das Programm beenden.
#[tauri::command(async)]
fn zumachen(app: AppHandle, s: State<Stand>, tag: String, beenden: bool, sichern: bool) -> Erg<()> {
    if let Some(d) = s.offen.lock().map_err(|_| "SONST Sperre")?.take() { if sichern { let _ = datei::tagessicherung(&d, &tag, true); } }
    if beenden { s.darf_zu.store(true, Ordering::SeqCst); app.exit(0); }
    Ok(())
}
#[tauri::command]
fn pruef_aus(text: String) -> Erg<()> {
    if let Some(o) = pruefordner() { fs::write(o.join("ergebnis.txt"), text).map_err(|e| e.to_string())?; }
    Ok(())
}

/// Beim Schließen erst die Oberfläche zu Ende speichern lassen. Antwortet sie 20 Sekunden lang nicht, schließt ein zweiter Versuch sofort.
fn will_zu(app: &AppHandle) -> bool {
    let s = app.state::<Stand>();
    if s.darf_zu.load(Ordering::SeqCst) { return true; }
    let jetzt = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(1);
    let erst = s.schliessen.load(Ordering::SeqCst);
    if erst > 0 && jetzt > erst + 20 { return true; }
    if erst == 0 { s.schliessen.store(jetzt, Ordering::SeqCst); }
    let _ = app.emit("schliessen", ());
    false
}
/// Die Oberfläche hat die Frage nach dem Schließen gesehen: Die Uhr für den Notausgang beginnt von vorn.
#[tauri::command]
fn zu_gesehen(s: State<Stand>) { s.schliessen.store(0, Ordering::SeqCst); }

#[cfg(target_os = "macos")]
fn menue(app: &AppHandle) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem as P, Submenu};
    let zu = MenuItem::with_id(app, "beenden", "Kasack beenden", true, Some("CmdOrCtrl+Q"))?;
    let a = Submenu::with_items(app, "Kasack", true, &[&P::hide(app, Some("Kasack ausblenden"))?, &P::hide_others(app, Some("Andere ausblenden"))?, &P::separator(app)?, &zu])?;
    let b = Submenu::with_items(app, "Bearbeiten", true, &[&P::undo(app, Some("Rückgängig"))?, &P::redo(app, Some("Wiederholen"))?, &P::separator(app)?, &P::cut(app, Some("Ausschneiden"))?, &P::copy(app, Some("Kopieren"))?, &P::paste(app, Some("Einfügen"))?, &P::select_all(app, Some("Alles auswählen"))?])?;
    let c = Submenu::with_items(app, "Fenster", true, &[&P::minimize(app, Some("Im Dock ablegen"))?, &P::fullscreen(app, Some("Vollbild"))?])?;
    app.set_menu(Menu::with_items(app, &[&a, &b, &c])?)?;
    app.on_menu_event(|app, e| if e.id() == "beenden" && will_zu(app) { app.exit(0) });
    Ok(())
}

fn main() {
    let b = tauri::Builder::default();
    #[cfg(windows)]
    let b = b.plugin(tauri_plugin_single_instance::init(|app, _, _| if let Some(w) = app.get_webview_window("main") { let _ = w.unminimize(); let _ = w.set_focus(); }));
    b.plugin(tauri_plugin_dialog::init())
        .manage(Stand::default())
        .invoke_handler(tauri::generate_handler![info, ort_waehlen, anlegen, oeffnen, zurueckholen, speichern, lesen, passwort_stimmt, neu_verschluesseln, sicherung, umziehen, ordner_zeigen, mail, herausgeben, drucken, zumachen, zu_gesehen, pruef_aus])
        .setup(|app| {
            if let Some(p) = std::env::args_os().nth(1).map(PathBuf::from).filter(|p| p.is_file()) { if let Ok(mut m) = app.state::<Stand>().mitgegeben.lock() { *m = Some(p); } }
            #[allow(unused_mut)]
            let mut w = tauri::WebviewWindowBuilder::new(app, "main", tauri::WebviewUrl::App("index.html".into())).title("Kasack").inner_size(1240.0, 860.0).min_inner_size(380.0, 560.0)
                .on_navigation(|u| matches!(u.scheme(), "tauri" | "blob") || u.host_str() == Some("tauri.localhost"));
            #[cfg(feature = "pruefung")]
            if let Some(js) = std::env::var_os("KASACK_PRUEF_SKRIPT").and_then(|p| fs::read_to_string(p).ok()) { w = w.initialization_script(&js); }
            w.build()?;
            #[cfg(target_os = "macos")]
            menue(app.handle())?;
            Ok(())
        })
        .on_window_event(|w, e| if let tauri::WindowEvent::CloseRequested { api, .. } = e { if !will_zu(w.app_handle()) { api.prevent_close(); } })
        .build(tauri::generate_context!())
        .expect("Kasack konnte nicht starten")
        .run(|app, e| if let tauri::RunEvent::ExitRequested { api, code, .. } = e { if code.is_none() && !will_zu(app) { api.prevent_exit(); } });
}
