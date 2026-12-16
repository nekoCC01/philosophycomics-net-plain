import { template } from './template.js';

// Die Galerie nutzt im Light DOM auch die globalen .container-, .grid- und .prose-Stile.
// Das eigene Stylesheet nur einmal in die Seite einbinden.
const stylesheet = new URL('./storyboard-gallery.css', import.meta.url).href;
if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(link => link.href === stylesheet)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheet;
    document.head.append(link);
}

class StoryboardGallery extends HTMLElement {
    async connectedCallback() {
        // Die Galerie beim Einfügen in die Seite nur einmal initialisieren.
        if (this.initialized) return;
        this.initialized = true;

        // Bildanzahl aus dem HTML-Attribut lesen und prüfen.
        this.count = Number(this.getAttribute('image-count'));
        if (!Number.isInteger(this.count) || this.count < 1) {
            this.textContent = 'Bitte eine gültige Bildanzahl angeben.';
            return;
        }

        // Ordner und Dateinamen für die Bilder vorbereiten.
        this.folder = (this.getAttribute('resource-folder') || 'img').replace(/\/$/, '');
        this.imagePrefix = this.getAttribute('image-prefix') || '';
        this.extension = (this.getAttribute('image-extension') || 'jpg').replace(/^\./, '');

        // Mit leeren Metadaten und dem ersten Bild starten.
        this.slides = {};
        this.index = 1;

        // HTML der Galerie erzeugen und die optionale Überschrift einsetzen.
        this.innerHTML = template(this.count);
        this.heading = this.querySelector('h1');
        this.heading.textContent = this.getAttribute('heading') || '';
        this.heading.parentElement.hidden = !this.heading.textContent;

        // Die Galerie für assistive Technologien beschreiben.
        this.setAttribute('role', 'region');
        this.setAttribute('aria-roledescription', 'Bildergalerie');
        if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.heading.textContent || 'Comic');

        // Häufig benötigte Elemente für Bildanzeige und Vergrößerung merken.
        this.mainImage = this.querySelector('.sg-main-image');
        this.dialog = this.querySelector('dialog');
        this.zoomImage = this.dialog.querySelector('img');

        // Schaltflächen zum Blättern, zur Bildauswahl und zur Vergrößerung bedienen.
        this.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button || !this.contains(button)) return;

            if (button.dataset.step) this.go(this.index + Number(button.dataset.step));
            if (button.dataset.slide) this.go(Number(button.dataset.slide));

            if (button.hasAttribute('data-open')) {
                this.zoomImage.src = this.mainImage.src;
                this.zoomImage.alt = this.mainImage.alt;
                this.dialog.showModal();
            }
            if (button.hasAttribute('data-close')) this.dialog.close();
        });

        // Ein Klick auf den Dialoghintergrund schließt die Vergrößerung.
        this.dialog.addEventListener('click', event => {
            if (event.target === this.dialog) this.dialog.close();
        });

        // Mit Pfeiltasten, Home und End durch die Bilder navigieren.
        this.addEventListener('keydown', event => {
            if (this.dialog.open || event.target.closest('a, input, textarea, select, [contenteditable]')) return;
            const next = { ArrowLeft: this.index - 1, ArrowRight: this.index + 1, Home: 1, End: this.count }[event.key];
            if (next !== undefined) {
                event.preventDefault();
                this.go(next);
            }
        });

        // Bei Ladefehlern einen Hinweis zeigen und die Vergrößerung sperren.
        this.mainImage.addEventListener('error', () => {
            this.querySelector('.sg-image-error').hidden = false;
            this.querySelector('[data-open]').disabled = true;
        });

        // Nach erfolgreichem Laden den Hinweis ausblenden und die Vergrößerung freigeben.
        this.mainImage.addEventListener('load', () => {
            this.querySelector('.sg-image-error').hidden = true;
            this.querySelector('[data-open]').disabled = false;
        });

        // Das erste Bild sofort anzeigen.
        this.go(1);

        // Optionale Bilddaten nachladen und die aktuelle Anzeige damit aktualisieren.
        try {
            const response = await fetch(`${this.folder}/slides.json`);
            if (response.status === 404) return; // Optionale Metadaten; keine Ersatzdatei laden.
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const slides = await response.json();
            if (!slides || typeof slides !== 'object' || Array.isArray(slides)) throw new Error('Objekt mit Bildnummern erwartet');
            this.slides = slides;
            this.go(this.index);
        } catch (error) {
            console.warn('Storyboard: slides.json konnte nicht geladen werden.', error);
        }
    }

    // Dateipfad, Alternativtext und optionale Metadaten eines Bildes zusammenstellen.
    slide(index) {
        const key = String(index).padStart(2, '0');
        const metadata = this.slides[key];
        const data = metadata && typeof metadata === 'object' ? metadata : {};

        return {
            ...data,
            // Explizite src-Pfade beziehen sich wie resource-folder auf das HTML-Dokument.
            src: data.src || `${this.folder}/${this.imagePrefix}${key}.${this.extension}`,
            alt: data.alt ?? `Comicpanel ${index} von ${this.count}`,
        };
    }

    // Zum gewünschten Bild wechseln und alle zugehörigen Anzeigen aktualisieren.
    go(index) {
        // Die Bildnummer auf den gültigen Bereich begrenzen.
        this.index = Math.max(1, Math.min(this.count, index));
        const slide = this.slide(this.index);

        // Hauptbild und Alternativtext aktualisieren.
        this.mainImage.src = slide.src;
        this.mainImage.alt = slide.alt;

        // Vorschauen und Pfeile abhängig von den vorhandenen Nachbarbildern aktualisieren.
        for (const step of [-1, 1]) {
            const available = this.index + step >= 1 && this.index + step <= this.count;
            const preview = this.querySelector(`.sg-preview[data-step="${step}"]`);
            preview.hidden = !available;
            if (available) preview.querySelector('img').src = this.slide(this.index + step).src;
            this.querySelector(`.sg-arrow[data-step="${step}"]`).disabled = !available;
        }

        // Den Auswahlpunkt des aktuellen Bildes markieren.
        for (const dot of this.querySelectorAll('[data-slide]')) {
            if (Number(dot.dataset.slide) === this.index) dot.setAttribute('aria-current', 'true');
            else dot.removeAttribute('aria-current');
        }

        // Die aktuelle Bildnummer und die Gesamtzahl anzeigen.
        this.querySelector('.sg-status').textContent = `${String(this.index).padStart(2, '0')} / ${String(this.count).padStart(2, '0')}`;

        // Bildtitel und Beschreibung einsetzen. HTML aus der vertrauenswürdigen
        // Projektdatei slides.json wird hier bewusst als HTML dargestellt.
        this.querySelector('.sg-caption-title').innerHTML = slide.title || '';
        this.querySelector('.sg-caption-title').hidden = !slide.title;
        this.querySelector('.sg-caption-body').innerHTML = slide.text || '';
    }
}

// Das HTML-Element <storyboard-gallery> beim Browser registrieren.
customElements.define('storyboard-gallery', StoryboardGallery);
