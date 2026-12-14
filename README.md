# Kasack

**Freies Pflegeprogramm. Kostenlos, offen, auf deinem eigenen Gerät.**

Kasack führt Schritt für Schritt durch den Pflegebesuch: antippen statt tippen, einfache Wörter vorne, der Fachbegriff gleich dabei. Am Ende steht ein fertiger Pflegebericht.

> **Stand: Klickprototyp zum Ausprobieren.** Bitte nur mit erfundenen Personen verwenden. Für echte Klient:innen-Daten ist er noch nicht gebaut.

![Kasack am Handy](Bilder_Handy.png)

## Ausprobieren

[Prototyp.html](Prototyp.html) anklicken, rechts oben auf das Symbol „Download raw file“ tippen und die Datei mit einem Doppelklick im Browser öffnen. Alles bleibt auf deinem Gerät, es geht nichts ins Internet.

![Kasack am Computer](Bilder_Computer.png)

So sehen fertige Ausdrucke aus, mit erfundenen Daten: [Rechnung](Beispiel_Rechnung.pdf) und [Mappe fürs Krankenhaus](Beispiel_Krankenhaus-Mappe.pdf).

## Was schon geht

- Geführter Besuch: Befinden, Schmerz, Haut mit Körperkarte, Essen als Teller, Ausscheidung, Maßnahmen, Medikamente, Werte, Wunden
- Neue Klient:innen anlegen, ganz ohne Pflichtfelder
- Pflegeplan mit fertigen Vorlagen, Ziele und Überprüfung
- Kurve, Berichte, Mappe fürs Krankenhaus
- Rechnung für Österreich, Deutschland, die Schweiz und andere Länder
- Hilfssprachen Englisch und Bosnisch/Kroatisch/Serbisch, drei Schriftgrößen

## Mitmachen

Am meisten hilft, wer pflegt: Was fehlt, was ist zu kompliziert, welcher Begriff stimmt nicht? Schreib es als Issue. **Bitte niemals echte Namen oder Daten von Klient:innen.**

Für Entwickler:innen: reines HTML, CSS und JavaScript, keine fremden Bausteine. Die Teile liegen in `Prototyp/`, `python3 Prototyp/bauen.py` baut daraus `Prototyp.html`. Die Prüfungen stehen in `Prototyp/test/klicktest.js`.

## Wichtig

Kasack leitet aus Angaben keine Diagnosen oder Behandlungen ab. Verantwortlich bleibt, wer pflegt. Die Steuertexte auf der Rechnung wählt jede Person selbst, im Zweifel mit der Steuerberatung. Die Pflegevorlagen sind eigene Formulierungen.

## Lizenz

[AGPL-3.0](LICENSE). Jede Person darf Kasack nutzen, ändern und weitergeben. Wer es weiterentwickelt und anbietet, legt den Code ebenfalls offen.

---

**In English:** Kasack is a free, open-source care documentation app for nurses in Austria, Germany, Switzerland and beyond. It runs entirely on your own device. This is a clickable prototype for testing with fictional data only.
