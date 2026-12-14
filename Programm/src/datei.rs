//! Die Kasack-Datei: eine einzige SQLite-Datei, jeder Wert darin einzeln verschlüsselt.
//!
//! Aufbau
//! - `kopf`:  Formatnummer, Salze und der Datenschlüssel, zweimal verpackt (Passwort, Notfallschlüssel)
//! - `daten`: Kennung im Klartext (zufällig, ohne Namen), Wert = 24 Byte Nonce + XChaCha20-Poly1305
//!
//! Wer die Datei ohne Passwort ansieht, erkennt nur Anzahl und Größe der Einträge.
//! Jede Änderung ist eine SQLite-Transaktion: Nach einem Absturz gilt der alte oder der neue Stand, nie ein halber.

use argon2::{Algorithm, Argon2, Params, Version};
use chacha20poly1305::{aead::{Aead, KeyInit, Payload}, XChaCha20Poly1305, XNonce};
use rusqlite::{params, Connection, ErrorCode, OpenFlags};
use std::{collections::BTreeMap, fs, path::{Path, PathBuf}, time::Duration};
use unicode_normalization::UnicodeNormalization;
use zeroize::Zeroizing;

pub const FORMAT: i64 = 1;
const APP_ID: i64 = 0x4B53_434B; // "KSCK"
const KDF: (u32, u32, u32) = (65536, 3, 1); // 64 MiB, 3 Durchgänge
const ALPHABET: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";

#[derive(Debug, Clone, PartialEq)]
pub enum Fehler { Passwort, KeineKasackDatei, Neuer, Besetzt, Beschaedigt(String), Schreibschutz, Platz, GibtEs, Fehlt, Sonst(String) }
pub type Erg<T> = Result<T, Fehler>;

impl Fehler {
    pub fn kennung(&self) -> String {
        match self {
            Fehler::Passwort => "PASSWORT".into(), Fehler::KeineKasackDatei => "FREMD".into(), Fehler::Neuer => "NEUER".into(),
            Fehler::Besetzt => "BESETZT".into(), Fehler::Beschaedigt(t) => format!("BESCHAEDIGT {t}"), Fehler::Schreibschutz => "SCHREIBSCHUTZ".into(),
            Fehler::Platz => "PLATZ".into(), Fehler::GibtEs => "GIBTES".into(), Fehler::Fehlt => "FEHLT".into(), Fehler::Sonst(t) => format!("SONST {t}"),
        }
    }
}
impl From<rusqlite::Error> for Fehler {
    fn from(e: rusqlite::Error) -> Self {
        match e.sqlite_error_code() {
            Some(ErrorCode::DatabaseBusy | ErrorCode::DatabaseLocked) => Fehler::Besetzt,
            Some(ErrorCode::NotADatabase) => Fehler::KeineKasackDatei,
            Some(ErrorCode::DatabaseCorrupt) => Fehler::Beschaedigt("Datenbank".into()),
            Some(ErrorCode::ReadOnly | ErrorCode::PermissionDenied) => Fehler::Schreibschutz,
            Some(ErrorCode::DiskFull) => Fehler::Platz,
            Some(ErrorCode::CannotOpen) => Fehler::Fehlt,
            _ => Fehler::Sonst(e.to_string()),
        }
    }
}
impl From<std::io::Error> for Fehler {
    fn from(e: std::io::Error) -> Self {
        use std::io::ErrorKind::*;
        match e.kind() { NotFound => Fehler::Fehlt, PermissionDenied | ReadOnlyFilesystem => Fehler::Schreibschutz, StorageFull => Fehler::Platz, AlreadyExists => Fehler::GibtEs, _ => Fehler::Sonst(e.to_string()) }
    }
}

type Schluessel = Zeroizing<[u8; 32]>;
type Kopf = BTreeMap<String, Vec<u8>>;

fn zufall<const N: usize>() -> Erg<[u8; N]> {
    let mut b = [0u8; N];
    getrandom::fill(&mut b).map_err(|e| Fehler::Sonst(e.to_string()))?;
    Ok(b)
}
fn ableiten(geheim: &str, salz: &[u8], k: (u32, u32, u32)) -> Erg<Schluessel> {
    let mut aus = Zeroizing::new([0u8; 32]);
    let p = Params::new(k.0, k.1, k.2, Some(32)).map_err(|e| Fehler::Beschaedigt(e.to_string()))?;
    Argon2::new(Algorithm::Argon2id, Version::V0x13, p).hash_password_into(geheim.as_bytes(), salz, aus.as_mut()).map_err(|e| Fehler::Sonst(e.to_string()))?;
    Ok(aus)
}
fn zu(key: &[u8; 32], name: &str, klar: &[u8]) -> Erg<Vec<u8>> {
    let n = zufall::<24>()?;
    let mut aus = n.to_vec();
    aus.extend(XChaCha20Poly1305::new(key.into()).encrypt(XNonce::from_slice(&n), Payload { msg: klar, aad: name.as_bytes() }).map_err(|_| Fehler::Sonst("Verschlüsseln".into()))?);
    Ok(aus)
}
fn auf(key: &[u8; 32], name: &str, geheim: &[u8]) -> Option<Zeroizing<Vec<u8>>> {
    if geheim.len() < 40 { return None; }
    XChaCha20Poly1305::new(key.into()).decrypt(XNonce::from_slice(&geheim[..24]), Payload { msg: &geheim[24..], aad: name.as_bytes() }).ok().map(Zeroizing::new)
}
/// Gleiche Wörter ergeben auf Mac und Windows dieselben Bytes, auch mit Umlauten.
fn pw_form(p: &str) -> Zeroizing<String> { Zeroizing::new(p.nfc().collect()) }
/// Notfallschlüssel: Abstände, Striche und Verwechslungen (O/0, I/L/1) sind egal.
fn ns_form(p: &str) -> Zeroizing<String> {
    Zeroizing::new(p.to_uppercase().chars().filter(|c| c.is_ascii_alphanumeric()).map(|c| match c { 'O' => '0', 'I' | 'L' => '1', c => c }).collect())
}
pub fn neuer_notfallschluessel() -> Erg<String> {
    let b = Zeroizing::new(zufall::<32>()?); // 32 Zeichen zu je 5 Bit = 160 Bit
    let z: Vec<char> = b.iter().map(|x| ALPHABET[(x & 31) as usize] as char).collect();
    Ok(z.chunks(4).map(|c| c.iter().collect::<String>()).collect::<Vec<_>>().join("-"))
}
fn verpacken(kopf: &mut Kopf, art: &str, geheim: &str, dek: &Schluessel) -> Erg<()> {
    let salz = zufall::<16>()?;
    let kek = ableiten(geheim, &salz, KDF)?;
    kopf.insert(format!("{art}.kdf"), format!("{},{},{}", KDF.0, KDF.1, KDF.2).into_bytes());
    kopf.insert(format!("{art}.salz"), salz.to_vec());
    kopf.insert(format!("{art}.dek"), zu(&kek, &format!("dek.{art}"), dek.as_ref())?);
    Ok(())
}
fn auspacken(kopf: &Kopf, art: &str, geheim: &str) -> Erg<Schluessel> {
    let w = |n: &str| kopf.get(&format!("{art}.{n}")).ok_or_else(|| Fehler::Beschaedigt("Kopf".into()));
    let t = String::from_utf8_lossy(w("kdf")?).to_string();
    let z: Vec<u32> = t.split(',').filter_map(|x| x.parse().ok()).collect();
    if z.len() != 3 || z[0] > 1 << 20 || z[1] > 20 || z[2] > 8 { return Err(Fehler::Beschaedigt("Kopf".into())); }
    let kek = ableiten(geheim, w("salz")?, (z[0], z[1], z[2]))?;
    let d = auf(&kek, &format!("dek.{art}"), w("dek")?).ok_or(Fehler::Passwort)?;
    let mut dek = Zeroizing::new([0u8; 32]);
    if d.len() != 32 { return Err(Fehler::Beschaedigt("Kopf".into())); }
    dek.copy_from_slice(&d);
    Ok(dek)
}

/// Räumt eine leere Journaldatei weg, die nach einem Absturz liegen bleibt. Ein noch gebrauchtes Journal spielt SQLite vorher zurück.
fn hilfsdatei_weg(c: &Connection) {
    let _ = c.pragma_update(None, "locking_mode", "NORMAL");
    for m in ["SELECT count(*) FROM sqlite_master", "PRAGMA journal_mode=PERSIST", "PRAGMA journal_mode=DELETE"] { if c.query_row(m, [], |_| Ok(())).is_err() { return; } }
}
fn verbinden(pfad: &Path, neu: bool) -> Erg<Connection> {
    let mut f = OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_NO_MUTEX;
    if neu { f |= OpenFlags::SQLITE_OPEN_CREATE; }
    let c = Connection::open_with_flags(pfad, f)?;
    c.busy_timeout(Duration::from_millis(300))?;
    hilfsdatei_weg(&c);
    c.pragma_update(None, "locking_mode", "EXCLUSIVE")?; // dieselbe Datei kann nur einmal offen sein
    c.query_row("PRAGMA journal_mode=DELETE", [], |_| Ok(()))?; // im Ruhezustand genau eine Datei
    c.pragma_update(None, "synchronous", "EXTRA")?;
    c.pragma_update(None, "fullfsync", "ON")?; // Mac: bis auf die Platte, nicht nur bis in den Zwischenspeicher
    c.pragma_update(None, "trusted_schema", "OFF")?;
    if c.is_readonly(rusqlite::MAIN_DB)? { return Err(Fehler::Schreibschutz); }
    c.execute_batch("BEGIN EXCLUSIVE; COMMIT;")?;
    Ok(c)
}
fn kopf_lesen(c: &Connection) -> Erg<Kopf> {
    let app: i64 = c.query_row("PRAGMA application_id", [], |r| r.get(0))?;
    if app != APP_ID { return Err(Fehler::KeineKasackDatei); }
    let v: i64 = c.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if v > FORMAT { return Err(Fehler::Neuer); }
    let mut s = c.prepare("SELECT name, wert FROM kopf")?;
    let k = s.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?.collect::<Result<Kopf, _>>()?;
    Ok(k)
}
fn platte(pfad: &Path) -> Erg<()> {
    fs::OpenOptions::new().read(true).write(true).open(pfad)?.sync_all()?;
    #[cfg(unix)]
    if let Some(o) = pfad.parent() { if let Ok(d) = fs::File::open(o) { let _ = d.sync_all(); } }
    Ok(())
}
fn neben(pfad: &Path) -> PathBuf {
    let n = pfad.file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default();
    pfad.with_file_name(format!(".{n}.wird-geschrieben"))
}
fn weg(p: &Path) { let _ = fs::remove_file(p); }

/// Schreibt eine vollständige neue Datei erst daneben und benennt sie dann um. Vorhandenes bleibt unberührt.
fn schreiben_neu(pfad: &Path, kopf: &Kopf, dek: &Schluessel, saetze: &[(String, String)]) -> Erg<()> {
    if pfad.exists() { return Err(Fehler::GibtEs); }
    if let Some(o) = pfad.parent() { fs::create_dir_all(o)?; }
    let t = neben(pfad);
    weg(&t);
    let erg = (|| -> Erg<()> {
        let mut c = verbinden(&t, true)?;
        let tx = c.transaction()?;
        tx.execute_batch(&format!("PRAGMA application_id={APP_ID}; PRAGMA user_version={FORMAT}; CREATE TABLE kopf(name TEXT PRIMARY KEY, wert BLOB NOT NULL) WITHOUT ROWID; CREATE TABLE daten(k TEXT PRIMARY KEY, w BLOB NOT NULL);"))?;
        for (n, w) in kopf { tx.execute("INSERT INTO kopf VALUES(?1,?2)", params![n, w])?; }
        for (k, w) in saetze { tx.execute("INSERT INTO daten VALUES(?1,?2)", params![k, zu(dek, k, w.as_bytes())?])?; }
        tx.commit()?;
        c.close().map_err(|(_, e)| Fehler::from(e))?;
        platte(&t)?;
        if pfad.exists() { return Err(Fehler::GibtEs); }
        fs::rename(&t, pfad)?;
        platte(pfad)
    })();
    if erg.is_err() { weg(&t); }
    erg
}

pub struct Datei { c: Connection, dek: Schluessel, kopf: Kopf, pub pfad: PathBuf }

impl Datei {
    pub fn anlegen(pfad: &Path, passwort: &str, saetze: &[(String, String)]) -> Erg<(Datei, String)> {
        let dek: Schluessel = Zeroizing::new(zufall::<32>()?);
        let ns = neuer_notfallschluessel()?;
        let mut kopf = Kopf::new();
        verpacken(&mut kopf, "passwort", &pw_form(passwort), &dek)?;
        verpacken(&mut kopf, "notfall", &ns_form(&ns), &dek)?;
        schreiben_neu(pfad, &kopf, &dek, saetze)?;
        Ok((Datei { c: verbinden(pfad, false)?, dek, kopf, pfad: pfad.into() }, ns))
    }
    /// Öffnet, entschlüsselt alles und schreibt dabei nichts. Anhänge (`a:`) werden nur geprüft, nicht mitgeliefert.
    pub fn oeffnen(pfad: &Path, geheim: &str, notfall: bool) -> Erg<(Datei, Vec<(String, String)>)> {
        if !pfad.is_file() { return Err(Fehler::Fehlt); }
        let c = verbinden(pfad, false)?;
        let kopf = kopf_lesen(&c)?;
        let dek = if notfall { auspacken(&kopf, "notfall", &ns_form(geheim))? } else { auspacken(&kopf, "passwort", &pw_form(geheim))? };
        let saetze = alles(&c, &dek, false)?;
        Ok((Datei { c, dek, kopf, pfad: pfad.into() }, saetze))
    }
    pub fn sicherung_vom(&self) -> Option<String> { self.kopf.get("sicherung").map(|x| String::from_utf8_lossy(x).into()) }

    pub fn speichern(&mut self, setzen: &[(String, String)], loeschen: &[String]) -> Erg<()> {
        // Wurde die Datei inzwischen gelöscht, verschoben oder der Stick abgezogen, darf „gespeichert“ nie gemeldet werden.
        if !self.pfad.is_file() { return Err(Fehler::Fehlt); }
        let dek = &self.dek;
        let tx = self.c.transaction()?;
        for (k, w) in setzen { tx.execute("INSERT INTO daten VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET w=excluded.w", params![k, zu(dek, k, w.as_bytes())?])?; }
        for k in loeschen { tx.execute("DELETE FROM daten WHERE k=?1", params![k])?; }
        tx.commit()?;
        Ok(())
    }
    pub fn lesen(&self, k: &str) -> Erg<String> {
        let w: Vec<u8> = self.c.query_row("SELECT w FROM daten WHERE k=?1", params![k], |r| r.get(0)).map_err(|_| Fehler::Beschaedigt(k.into()))?;
        let d = auf(&self.dek, k, &w).ok_or_else(|| Fehler::Beschaedigt(k.into()))?;
        String::from_utf8(d.to_vec()).map_err(|_| Fehler::Beschaedigt(k.into()))
    }
    pub fn stimmt(&self, passwort: &str) -> Erg<()> { auspacken(&self.kopf, "passwort", &pw_form(passwort)).map(|_| ()) }

    fn kopf_setzen(&mut self, neu: Kopf) -> Erg<()> {
        let tx = self.c.transaction()?;
        for (n, w) in &neu { tx.execute("INSERT INTO kopf VALUES(?1,?2) ON CONFLICT(name) DO UPDATE SET wert=excluded.wert", params![n, w])?; }
        tx.commit()?;
        self.kopf = neu;
        Ok(())
    }
    pub fn neues_passwort(&mut self, neu: &str) -> Erg<()> { let mut k = self.kopf.clone(); verpacken(&mut k, "passwort", &pw_form(neu), &self.dek)?; self.kopf_setzen(k) }
    pub fn neuer_schluessel(&mut self) -> Erg<String> { let ns = neuer_notfallschluessel()?; let mut k = self.kopf.clone(); verpacken(&mut k, "notfall", &ns_form(&ns), &self.dek)?; self.kopf_setzen(k)?; Ok(ns) }

    /// Vollständige Sicherung. Sie wird wieder geöffnet und jeder Eintrag entschlüsselt, erst dann ersetzt sie eine ältere.
    pub fn sichern(&self, ziel: &Path, datum: &str) -> Erg<usize> {
        if gleich(ziel, &self.pfad) { return Err(Fehler::GibtEs); }
        if let Some(o) = ziel.parent() { fs::create_dir_all(o)?; }
        let t = neben(ziel);
        weg(&t);
        let erg = (|| -> Erg<usize> {
            self.c.execute("VACUUM INTO ?1", params![t.to_string_lossy()])?;
            let c = verbinden(&t, false)?;
            c.execute("INSERT INTO kopf VALUES('sicherung',?1) ON CONFLICT(name) DO UPDATE SET wert=excluded.wert", params![datum.as_bytes()])?;
            let hier: usize = self.c.query_row("SELECT count(*) FROM daten", [], |r| r.get(0))?;
            let dort = alles(&c, &self.dek, true)?.len();
            if hier != dort { return Err(Fehler::Beschaedigt("Sicherung".into())); }
            c.close().map_err(|(_, e)| Fehler::from(e))?;
            platte(&t)?;
            fs::rename(&t, ziel)?;
            platte(ziel)?;
            Ok(dort)
        })();
        if erg.is_err() { weg(&t); }
        erg
    }
    /// Notausgang, wenn der alte Ort nicht mehr beschreibbar ist: alles aus dem Arbeitsspeicher an einen neuen Ort.
    /// Liefert die Zahl der Anhänge, die sich am alten Ort nicht mehr lesen ließen.
    pub fn umziehen(&mut self, ziel: &Path, mut saetze: Vec<(String, String)>, anhaenge: &[String]) -> Erg<usize> {
        let mut verloren = 0;
        for k in anhaenge { if saetze.iter().any(|x| &x.0 == k) { continue; } match self.lesen(k) { Ok(w) => saetze.push((k.clone(), w)), Err(_) => verloren += 1 } }
        let mut kopf = self.kopf.clone();
        kopf.remove("sicherung");
        schreiben_neu(ziel, &kopf, &self.dek, &saetze)?;
        self.c = verbinden(ziel, false)?;
        self.kopf = kopf;
        self.pfad = ziel.into();
        Ok(verloren)
    }
}
impl Drop for Datei { fn drop(&mut self) { hilfsdatei_weg(&self.c); } }
fn gleich(a: &Path, b: &Path) -> bool { a == b || matches!((a.canonicalize(), b.canonicalize()), (Ok(x), Ok(y)) if x == y) }

/// Entschlüsselt jeden Eintrag. Ein einziger unlesbarer Eintrag ist ein Fehler, nie eine stille Lücke.
fn alles(c: &Connection, dek: &Schluessel, mit_anhang: bool) -> Erg<Vec<(String, String)>> {
    let ok: String = c.query_row("PRAGMA quick_check(1)", [], |r| r.get(0))?;
    if ok != "ok" { return Err(Fehler::Beschaedigt(ok)); }
    let mut s = c.prepare("SELECT k, w FROM daten")?;
    let mut z = s.query([])?;
    let mut aus = vec![];
    while let Some(r) = z.next()? {
        let (k, w): (String, Vec<u8>) = (r.get(0)?, r.get(1)?);
        let d = auf(dek, &k, &w).ok_or_else(|| Fehler::Beschaedigt(k.clone()))?;
        let anhang = k.starts_with("a:");
        if anhang && !mit_anhang { continue; }
        aus.push((k.clone(), if anhang { String::new() } else { String::from_utf8(d.to_vec()).map_err(|_| Fehler::Beschaedigt(k))? }));
    }
    Ok(aus)
}

/// Aus einer Sicherung wird eine normale Arbeitsdatei an einem neuen Ort. Die Sicherung bleibt, wie sie ist.
pub fn zurueckholen(sicherung: &Path, ziel: &Path) -> Erg<()> {
    if ziel.exists() { return Err(Fehler::GibtEs); }
    if let Some(o) = ziel.parent() { fs::create_dir_all(o)?; }
    let t = neben(ziel);
    weg(&t);
    let erg = (|| -> Erg<()> {
        fs::copy(sicherung, &t)?;
        #[cfg(unix)] { use std::os::unix::fs::PermissionsExt; fs::set_permissions(&t, fs::Permissions::from_mode(0o600))?; }
        let c = verbinden(&t, false)?;
        kopf_lesen(&c)?;
        c.execute("DELETE FROM kopf WHERE name='sicherung'", [])?;
        c.close().map_err(|(_, e)| Fehler::from(e))?;
        platte(&t)?;
        if ziel.exists() { return Err(Fehler::GibtEs); }
        fs::rename(&t, ziel)?;
        platte(ziel)
    })();
    if erg.is_err() { weg(&t); }
    erg
}

/// Tägliche Sicherungen neben der Datei. Behalten werden die letzten 30 Tage und je eine pro Monat.
pub fn tagessicherung(d: &Datei, tag: &str, ersetzen: bool) -> Erg<()> {
    let stamm = d.pfad.file_stem().map(|x| x.to_string_lossy().to_string()).unwrap_or_default();
    let o = d.pfad.with_file_name("Sicherungen");
    let vor = format!("{stamm} Sicherung ");
    let ziel = o.join(format!("{vor}{tag}.kasack"));
    if !ersetzen && ziel.exists() { return Ok(()); }
    d.sichern(&ziel, tag)?;
    let mut alle: Vec<String> = fs::read_dir(&o)?.flatten().map(|e| e.file_name().to_string_lossy().to_string()).filter(|n| {
        n.strip_prefix(&vor).and_then(|r| r.strip_suffix(".kasack")).is_some_and(|t| t.len() == 10 && t.bytes().enumerate().all(|(i, b)| if i == 4 || i == 7 { b == b'-' } else { b.is_ascii_digit() }))
    }).collect();
    alle.sort();
    let ab = alle.len().saturating_sub(30);
    let mut monat = String::new();
    for n in &alle[..ab] {
        let m = n[vor.len()..vor.len() + 7].to_string();
        if m == monat { weg(&o.join(n)); } else { monat = m; }
    }
    Ok(())
}

#[cfg(test)]
mod pruefungen {
    use super::*;
    fn s(x: &[(&str, &str)]) -> Vec<(String, String)> { x.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect() }
    fn ort() -> (tempfile::TempDir, PathBuf) { let t = tempfile::tempdir().unwrap(); let p = t.path().join("Ordner mit Ü").join("Kasack.kasack"); (t, p) }
    fn sortiert(mut v: Vec<(String, String)>) -> Vec<(String, String)> { v.sort(); v }

    #[test] fn hin_und_zurueck() {
        let (_t, p) = ort();
        let (mut d, ns) = Datei::anlegen(&p, "Drei kleine Äpfel", &s(&[("m", "{}"), ("c:1", "Erna Muster")])).unwrap();
        d.speichern(&s(&[("c:1", "Erna geändert 🙂"), ("v:1", "Besuch"), ("a:1", "Anhang")]), &["m".into()]).unwrap();
        assert_eq!(d.lesen("a:1").unwrap(), "Anhang");
        drop(d);
        let soll = s(&[("c:1", "Erna geändert 🙂"), ("v:1", "Besuch")]);
        assert_eq!(sortiert(Datei::oeffnen(&p, "Drei kleine Äpfel", false).unwrap().1), soll);
        assert_eq!(sortiert(Datei::oeffnen(&p, "Drei kleine A\u{308}pfel", false).unwrap().1), soll, "Umlaut in anderer Schreibweise");
        assert_eq!(sortiert(Datei::oeffnen(&p, &ns.to_lowercase().replace('-', " "), true).unwrap().1), soll);
        assert_eq!(fs::read_dir(p.parent().unwrap()).unwrap().count(), 1, "genau eine Datei, keine Reste");
    }
    #[test] fn falsches_passwort_aendert_nichts() {
        let (_t, p) = ort();
        drop(Datei::anlegen(&p, "richtig123", &s(&[("m", "x")])).unwrap());
        let vor = fs::read(&p).unwrap();
        assert_eq!(Datei::oeffnen(&p, "falsch123", false).err(), Some(Fehler::Passwort));
        assert_eq!(Datei::oeffnen(&p, "AAAA-BBBB", true).err(), Some(Fehler::Passwort));
        assert_eq!(fs::read(&p).unwrap(), vor);
    }
    #[test] fn nichts_im_klartext() {
        let (_t, p) = ort();
        let (mut d, ns) = Datei::anlegen(&p, "geheimespasswort", &s(&[("c:1", "Erna Muster Penicillin")])).unwrap();
        d.speichern(&s(&[("v:1", "Ulcus cruris")]), &[]).unwrap();
        drop(d);
        let b = fs::read(&p).unwrap();
        for w in ["Erna", "Muster", "Penicillin", "Ulcus", "geheimespasswort", &ns, &ns.replace('-', "")] { assert!(!b.windows(w.len()).any(|x| x == w.as_bytes()), "{w}"); }
    }
    #[test] fn nie_ueberschreiben() {
        let (_t, p) = ort();
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        fs::write(&p, b"etwas anderes").unwrap();
        assert_eq!(Datei::anlegen(&p, "x", &[]).err(), Some(Fehler::GibtEs));
        assert_eq!(fs::read(&p).unwrap(), b"etwas anderes");
        assert_eq!(Datei::oeffnen(&p, "x", false).err(), Some(Fehler::KeineKasackDatei));
        assert_eq!(fs::read(&p).unwrap(), b"etwas anderes");
        assert_eq!(Datei::oeffnen(&p.with_extension("weg"), "x", false).err(), Some(Fehler::Fehlt));
    }
    #[test] fn nur_einmal_offen() {
        let (_t, p) = ort();
        let (d, _) = Datei::anlegen(&p, "x", &s(&[("m", "1")])).unwrap();
        assert_eq!(Datei::oeffnen(&p, "x", false).err(), Some(Fehler::Besetzt));
        drop(d);
        assert!(Datei::oeffnen(&p, "x", false).is_ok());
    }
    #[test] fn schaden_wird_gemeldet() {
        let (_t, p) = ort();
        let gross = "Wert ".repeat(4000);
        drop(Datei::anlegen(&p, "x", &s(&[("c:1", &gross), ("c:2", "b")])).unwrap());
        let gut = fs::read(&p).unwrap();
        let mut b = gut.clone(); let i = b.len() - 5000; b[i] ^= 1; fs::write(&p, &b).unwrap();
        assert!(matches!(Datei::oeffnen(&p, "x", false), Err(Fehler::Beschaedigt(_))), "ein gekipptes Bit");
        fs::write(&p, &gut[..gut.len() / 2]).unwrap();
        assert!(matches!(Datei::oeffnen(&p, "x", false), Err(Fehler::Beschaedigt(_))), "halbe Datei");
        // Zwei Einträge vertauscht: Der Wert gehört fest zu seiner Kennung
        fs::write(&p, &gut).unwrap();
        let c = Connection::open(&p).unwrap();
        c.execute_batch("CREATE TEMP TABLE t AS SELECT * FROM daten; UPDATE daten SET w=(SELECT w FROM t WHERE t.k<>daten.k);").unwrap();
        drop(c);
        assert!(matches!(Datei::oeffnen(&p, "x", false), Err(Fehler::Beschaedigt(_))), "vertauscht");
    }
    #[test] fn sicherung_und_zurueck() {
        let (t, p) = ort();
        let (mut d, ns) = Datei::anlegen(&p, "x", &s(&[("m", "1"), ("a:9", "Bild")])).unwrap();
        let z = t.path().join("Stick").join("S.kasack");
        assert_eq!(d.sichern(&z, "2026-12-14").unwrap(), 2);
        assert_eq!(d.sichern(&p, "x").err(), Some(Fehler::GibtEs), "nie auf sich selbst");
        d.speichern(&s(&[("m", "2")]), &[]).unwrap();
        d.sichern(&z, "2026-12-15").unwrap();
        let (b, w) = Datei::oeffnen(&z, "x", false).unwrap();
        assert_eq!((b.sicherung_vom().as_deref(), w), (Some("2026-12-15"), s(&[("m", "2")])));
        drop(b);
        let neu = t.path().join("Neu.kasack");
        zurueckholen(&z, &neu).unwrap();
        let (n, _) = Datei::oeffnen(&neu, &ns, true).unwrap();
        assert_eq!((n.sicherung_vom(), n.lesen("a:9").unwrap()), (None, "Bild".into()));
        assert_eq!(zurueckholen(&z, &neu).err(), Some(Fehler::GibtEs));
    }
    #[test] fn passwort_wechseln() {
        let (_t, p) = ort();
        let (mut d, alt_ns) = Datei::anlegen(&p, "alt", &s(&[("m", "1")])).unwrap();
        assert_eq!(d.stimmt("neu"), Err(Fehler::Passwort));
        d.neues_passwort("neu").unwrap();
        let ns = d.neuer_schluessel().unwrap();
        assert!(d.stimmt("neu").is_ok());
        drop(d);
        assert_eq!(Datei::oeffnen(&p, "alt", false).err(), Some(Fehler::Passwort));
        assert_eq!(Datei::oeffnen(&p, &alt_ns, true).err(), Some(Fehler::Passwort));
        assert!(Datei::oeffnen(&p, "neu", false).is_ok());
        assert!(Datei::oeffnen(&p, &ns, true).is_ok());
    }
    #[test] fn umzug_wenn_die_datei_weg_ist() {
        let (t, p) = ort();
        let (mut d, _) = Datei::anlegen(&p, "x", &s(&[("m", "1"), ("a:1", "Bild")])).unwrap();
        #[cfg(unix)] { fs::remove_file(&p).unwrap(); assert_eq!(d.speichern(&s(&[("m", "2")]), &[]), Err(Fehler::Fehlt)); }
        let z = t.path().join("Neu.kasack");
        d.umziehen(&z, s(&[("m", "2")]), &["a:1".into()]).unwrap();
        d.speichern(&s(&[("m", "3")]), &[]).unwrap();
        drop(d);
        assert_eq!(Datei::oeffnen(&z, "x", false).unwrap().1, s(&[("m", "3")]));
    }
    #[test] fn alte_sicherungen_aufraeumen() {
        let (_t, p) = ort();
        let (d, _) = Datei::anlegen(&p, "x", &s(&[("m", "1")])).unwrap();
        let o = p.with_file_name("Sicherungen");
        fs::create_dir_all(&o).unwrap();
        for m in 8..=11 { for t in 1..=28 { fs::write(o.join(format!("Kasack Sicherung 2026-{m:02}-{t:02}.kasack")), b"").unwrap(); } }
        fs::write(o.join("Kasack Sicherung wichtig.kasack"), b"").unwrap();
        fs::write(o.join("Urlaub.txt"), b"").unwrap();
        tagessicherung(&d, "2026-12-01", false).unwrap();
        let n: Vec<_> = fs::read_dir(&o).unwrap().flatten().map(|e| e.file_name().to_string_lossy().to_string()).collect();
        assert!(n.contains(&"Kasack Sicherung wichtig.kasack".into()) && n.contains(&"Urlaub.txt".into()) && n.contains(&"Kasack Sicherung 2026-08-01.kasack".into()) && n.contains(&"Kasack Sicherung 2026-12-01.kasack".into()));
        assert_eq!(n.len(), 30 + 3 + 2);
    }
    #[test] fn neuere_fassung_bleibt_unberuehrt() {
        let (_t, p) = ort();
        drop(Datei::anlegen(&p, "x", &s(&[("m", "1")])).unwrap());
        Connection::open(&p).unwrap().pragma_update(None, "user_version", 99).unwrap();
        assert_eq!(Datei::oeffnen(&p, "x", false).err(), Some(Fehler::Neuer));
    }
    /// Das Programm wird mitten im Schreiben hart beendet, viele Male. Danach muss die Datei immer vollständig lesbar sein
    /// und mindestens den letzten gemeldeten Stand enthalten.
    #[test] fn absturz_beim_schreiben() {
        use std::{io::{BufRead, BufReader}, process::{Command, Stdio}};
        if let Ok(p) = std::env::var("KASACK_ABSTURZ") {
            let (mut d, w) = Datei::oeffnen(Path::new(&p), "x", false).unwrap();
            let mut n: u64 = w.iter().find(|x| x.0 == "m").unwrap().1.parse().unwrap();
            loop { n += 1; let t = n.to_string(); d.speichern(&[("m".into(), t.clone()), ("c:1".into(), format!("{t}|{}", "y".repeat(60000)))], &[]).unwrap(); println!("\nSTAND {n}"); }
        }
        let (_t, p) = ort();
        drop(Datei::anlegen(&p, "x", &s(&[("m", "0"), ("c:1", "0|")])).unwrap());
        for runde in 0..25u64 {
            let mut k = Command::new(std::env::current_exe().unwrap()).args(["absturz_beim_schreiben", "--nocapture"]).env("KASACK_ABSTURZ", &p).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().unwrap();
            let mut r = BufReader::new(k.stdout.take().unwrap());
            let (mut z, mut letzter) = (String::new(), 0u64);
            while letzter == 0 { z.clear(); assert!(r.read_line(&mut z).unwrap() > 0); if let Some(x) = z.trim().strip_prefix("STAND ") { letzter = x.parse().unwrap(); } }
            std::thread::sleep(Duration::from_millis(5 + runde * 7 % 60));
            k.kill().unwrap(); k.wait().unwrap();
            for l in r.lines().map_while(Result::ok) { if let Some(x) = l.strip_prefix("STAND ") { if let Ok(n) = x.parse() { letzter = n; } } }
            let (_d, w) = Datei::oeffnen(&p, "x", false).unwrap();
            let m: u64 = w.iter().find(|x| x.0 == "m").unwrap().1.parse().unwrap();
            let c = &w.iter().find(|x| x.0 == "c:1").unwrap().1;
            assert!(c.starts_with(&format!("{m}|")), "beide Einträge gehören zusammen");
            assert!(m >= letzter, "gemeldet {letzter}, in der Datei {m}");
        }
    }
}
