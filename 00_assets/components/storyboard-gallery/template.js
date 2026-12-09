const icon = path => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const arrow = icon('<path d="m14 6-6 6 6 6"/>');

export const template = count => `
    <header class="sg-heading container"><h1></h1></header>
    <div class="sg-stage">
        <div class="container grid sg-images">
            <button type="button" class="sg-preview sg-preview-prev" data-step="-1" aria-label="Vorheriges Bild"><img alt="" decoding="async"></button>
            <figure class="sg-main">
                <img class="sg-main-image" alt="" decoding="async" fetchpriority="high">
                <span class="sg-image-error" hidden>Dieses Bild konnte nicht geladen werden.</span>
                <button type="button" class="sg-zoom" data-open aria-label="Bild vergrößern">${icon('<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>')}</button>
            </figure>
            <button type="button" class="sg-preview sg-preview-next" data-step="1" aria-label="Nächstes Bild"><img alt="" decoding="async"></button>
        </div>
        <nav class="sg-navigation container" aria-label="Comicbilder">
            <button type="button" class="sg-arrow" data-step="-1" aria-label="Vorheriges Bild">${arrow}</button>
            <div class="sg-dots">${Array.from({ length: count }, (_, i) => `<button type="button" data-slide="${i + 1}" aria-label="Bild ${i + 1} von ${count}"><span></span></button>`).join('')}</div>
            <button type="button" class="sg-arrow sg-next" data-step="1" aria-label="Nächstes Bild">${arrow}</button>
            <span class="sg-status" role="status" aria-live="polite" aria-atomic="true"></span>
        </nav>
    </div>
    <div class="container grid sg-caption">
        <div class="prose"><h2 class="sg-caption-title"></h2><div class="sg-caption-body"></div></div>
    </div>
    <dialog class="sg-dialog" aria-label="Vergrößertes Comicbild">
        <button type="button" class="sg-close" data-close autofocus aria-label="Vergrößerung schließen">${icon('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
        <img alt="">
    </dialog>`;
