import { template } from './template.js';

// Light DOM intentionally shares the site's .container, .grid and .prose styles.
const stylesheet = new URL('./storyboard-gallery.css', import.meta.url).href;
if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(link => link.href === stylesheet)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheet;
    document.head.append(link);
}

class StoryboardGallery extends HTMLElement {
    async connectedCallback() {
        if (this.initialized) return;
        this.initialized = true;
        this.count = Number(this.getAttribute('image-count'));
        if (!Number.isInteger(this.count) || this.count < 1) {
            this.textContent = 'Bitte eine gültige Bildanzahl angeben.';
            return;
        }
        this.folder = (this.getAttribute('resource-folder') || 'img').replace(/\/$/, '');
        this.imagePrefix = this.getAttribute('image-prefix') || '';
        this.extension = (this.getAttribute('image-extension') || 'jpg').replace(/^\./, '');
        this.slides = {};
        this.index = 1;
        this.innerHTML = template(this.count);
        this.heading = this.querySelector('h1');
        this.heading.textContent = this.getAttribute('heading') || '';
        this.heading.parentElement.hidden = !this.heading.textContent;
        this.setAttribute('role', 'region');
        this.setAttribute('aria-roledescription', 'Bildergalerie');
        if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.heading.textContent || 'Comic');
        this.mainImage = this.querySelector('.sg-main-image');
        this.dialog = this.querySelector('dialog');
        this.zoomImage = this.dialog.querySelector('img');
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
        this.dialog.addEventListener('click', event => {
            if (event.target === this.dialog) this.dialog.close();
        });
        this.addEventListener('keydown', event => {
            if (this.dialog.open || event.target.closest('a, input, textarea, select, [contenteditable]')) return;
            const next = { ArrowLeft: this.index - 1, ArrowRight: this.index + 1, Home: 1, End: this.count }[event.key];
            if (next !== undefined) {
                event.preventDefault();
                this.go(next);
            }
        });
        this.mainImage.addEventListener('error', () => {
            this.querySelector('.sg-image-error').hidden = false;
            this.querySelector('[data-open]').disabled = true;
        });
        this.mainImage.addEventListener('load', () => {
            this.querySelector('.sg-image-error').hidden = true;
            this.querySelector('[data-open]').disabled = false;
        });
        this.go(1);
        try {
            const response = await fetch(`${this.folder}/slides.json`);
            if (response.status === 404) return; // Optional metadata, no fallback file.
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const slides = await response.json();
            if (!slides || typeof slides !== 'object' || Array.isArray(slides)) throw new Error('Objekt mit Bildnummern erwartet');
            this.slides = slides;
            this.go(this.index);
        } catch (error) {
            console.warn('Storyboard: slides.json konnte nicht geladen werden.', error);
        }
    }

    slide(index) {
        const key = String(index).padStart(2, '0');
        const metadata = this.slides[key];
        const data = metadata && typeof metadata === 'object' ? metadata : {};
        return {
            ...data,
            // Explicit src paths are relative to the document, like resource-folder.
            src: data.src || `${this.folder}/${this.imagePrefix}${key}.${this.extension}`,
            alt: data.alt ?? `Comicpanel ${index} von ${this.count}`,
        };
    }

    go(index) {
        this.index = Math.max(1, Math.min(this.count, index));
        const slide = this.slide(this.index);
        this.mainImage.src = slide.src;
        this.mainImage.alt = slide.alt;
        for (const step of [-1, 1]) {
            const available = this.index + step >= 1 && this.index + step <= this.count;
            const preview = this.querySelector(`.sg-preview[data-step="${step}"]`);
            preview.hidden = !available;
            if (available) preview.querySelector('img').src = this.slide(this.index + step).src;
            this.querySelector(`.sg-arrow[data-step="${step}"]`).disabled = !available;
        }
        for (const dot of this.querySelectorAll('[data-slide]')) {
            if (Number(dot.dataset.slide) === this.index) dot.setAttribute('aria-current', 'true');
            else dot.removeAttribute('aria-current');
        }
        this.querySelector('.sg-status').textContent = `${String(this.index).padStart(2, '0')} / ${String(this.count).padStart(2, '0')}`;
        // slides.json is authored, trusted project content; HTML is intentional.
        this.querySelector('.sg-caption-title').innerHTML = slide.title || '';
        this.querySelector('.sg-caption-title').hidden = !slide.title;
        this.querySelector('.sg-caption-body').innerHTML = slide.text || '';
    }
}

customElements.define('storyboard-gallery', StoryboardGallery);
