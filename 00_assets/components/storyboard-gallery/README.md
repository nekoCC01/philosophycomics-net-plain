# Storyboard Gallery

Benötigt das Projekt-CSS (`index.css`). Die Komponente nutzt dessen `.container`,
12er-`.grid` und `.prose` im Light DOM; ihr eigenes CSS lädt das Modul automatisch.

```html
<storyboard-gallery
    heading="Yijing – Erste Begegnung"
    resource-folder="img"
    image-count="8"
    image-prefix="Panel"
    image-extension="jpg"
    style="--storyboard-primary: #303030">
</storyboard-gallery>
<script type="module" src="/00_assets/components/storyboard-gallery/storyboard-gallery.js"></script>
```

- `image-count`: erforderliche positive ganze Zahl.
- `heading`: optional; ohne Angabe entfällt der Kopfbereich.
- `resource-folder`: Standard `img`; für andere Comics z. B. `resources`.
- `image-prefix`: Standard leer, z. B. `Panel` für `Panel01.jpg`.
- `image-extension`: Standard `jpg`; auch `png`, `webp`, `avif` usw.
- Nummerierung ab `01`, mindestens zweistellig.
- Alle Pfade sind relativ zur einbindenden HTML-Seite.
- `--storyboard-primary` erzeugt die Oberflächenfarben und Grauabstufungen.
  Die Bildfarben werden nicht verändert.

## Optionale Metadaten

`slides.json` liegt im angegebenen Bilderordner. Es gibt keinen Rückfall auf
andere Dateinamen. Ohne Datei bleibt unter der Navigation etwas Leerraum.
Die Bildanzahl bestimmt immer das Attribut, nicht die JSON-Datei.

```json
{
  "01": {
    "title": "Eine erste Begegnung",
    "text": "<p>Text mit <em>HTML</em>.</p>",
    "alt": "Inhaltliche Beschreibung des ersten Panels"
  },
  "02": {
    "src": "img/alternative.webp",
    "alt": "Beschreibung des zweiten Panels"
  },
  "03": ""
}
```

Alle Felder sind optional. `src` überschreibt den automatisch erzeugten Bildpfad.
Leere oder fehlende Einträge zeigen keinen Titel und keinen Text. `title` und
`text` werden als HTML ausgegeben: nur selbst verfasste, vertrauenswürdige
Projektinhalte verwenden. `alt` ist Klartext; ohne Angabe gibt es eine generische
Panelnummer. Für zugängliche Comics sind inhaltliche Alternativtexte empfohlen.

Pfeile, Nachbarbilder und Navigationspunkte wechseln das Bild. Bei Fokus innerhalb
der Galerie funktionieren auch Links/Rechts sowie Pos1/Ende. Die Serie endet am
ersten bzw. letzten Bild. Der Vergrößern-Button öffnet einen nativen modalen
Dialog mit Fokusführung; Escape oder der Schließen-Button schließen ihn. Browser-
Zoom und mobiles Pinch-Zoom bleiben verfügbar.

Attribute werden beim ersten Einbinden eingelesen. Mehrere Galerien pro Seite
sind möglich.
