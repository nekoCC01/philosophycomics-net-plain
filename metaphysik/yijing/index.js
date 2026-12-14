import { changeLines, findHexagram, getTrigrams, readSelection, selectionURL } from './yijing.js';

const main = document.querySelector('main');
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const natureNames = { '乾': 'Himmel', '兑': 'See', '离': 'Feuer', '震': 'Donner', '巽': 'Wind', '坎': 'Wasser', '艮': 'Berg', '坤': 'Erde' };
let data;

function drawing(lines) {
    return `<span class="line-drawing" aria-hidden="true">${[...lines].reverse().map(line =>
        `<span class="line ${line ? 'yang' : 'yin'}"></span>`).join('')}</span>`;
}

function overview() {
    document.title = 'Yijing · Philosophycomics';
    return `<header class="cols reading-column prose"><p class="eyebrow">Metaphysik · 易经</p>
        <h1>Yijing – Das Buch der Wandlungen</h1>
        <p>64 Hexagramme, jeweils aus sechs Yin- und Yang-Linien. Erkunde ihre Trigramme und entdecke, wie sich ein Zeichen durch Wandellinien verändert.</p>
        <p>Die Reihenfolge folgt König Wen. Namen sind in chinesischen Kurzzeichen, Pinyin und Englisch angegeben. Die klassischen Texte stehen auf Chinesisch; Wilhelm-Texte sind noch nicht enthalten.</p></header>
        <ul class="cols grid hexagram-list" aria-label="Die 64 Hexagramme">${data.hexagrams.map(hex =>
            `<li class="cols hexagram-card" id="hexagramm-${hex.number}"><a href="${selectionURL(hex.number)}">
                ${drawing(hex.lines)}<strong>${hex.number}. <span lang="zh-Hans">${escape(hex.short_name)}</span> · ${escape(hex.pinyin)}</strong>
                <small lang="en">${escape(hex.english)}</small></a></li>`).join('')}</ul>`;
}

function trigramLabel(trigram) {
    return `${trigram.symbol} <span lang="zh-Hans">${escape(trigram.name)}</span> ${escape(trigram.pinyin)} · ${natureNames[trigram.name]}`;
}

function detail(hex, positions) {
    document.title = `${hex.number}. ${hex.pinyin} · Yijing · Philosophycomics`;
    const trigrams = getTrigrams(data.trigrams, hex.lines);
    const target = findHexagram(data.hexagrams, changeLines(hex.lines, positions));
    return `<article class="cols reading-column prose">
        <header><p><a href="./#hexagramm-${hex.number}">← Alle 64 Hexagramme</a></p>
        <p class="eyebrow">Hexagramm ${hex.number} · <span lang="en">${escape(hex.english)}</span></p>
        <h1><span lang="zh-Hans">${escape(hex.short_name)}</span> · ${escape(hex.pinyin)}</h1>
        <p lang="zh-Hans">${escape(hex.name)} ${escape(hex.symbol)}</p></header>
        <dl class="trigram-pair"><div><dt>Oberes Trigramm · Linien 4–6</dt><dd>${trigramLabel(trigrams.upper)}</dd></div>
        <div><dt>Unteres Trigramm · Linien 1–3</dt><dd>${trigramLabel(trigrams.lower)}</dd></div></dl>
        <section aria-labelledby="change-title"><h2 id="change-title">Wandellinien erkunden</h2>
        <p>Wähle eine oder mehrere Linien. Yin wird zu Yang, Yang zu Yin. Gezählt wird von unten nach oben.</p>
        <div class="line-buttons" role="group" aria-label="Wandellinien wählen">${[6, 5, 4, 3, 2, 1].map(position => {
            const selected = positions.includes(position);
            return `<button type="button" class="line-button" data-line="${position}" aria-pressed="${selected}" aria-label="Linie ${position}, ${hex.lines[position - 1] ? 'Yang' : 'Yin'}, Wandlung">
                <span aria-hidden="true" class="line ${hex.lines[position - 1] ? 'yang' : 'yin'}"></span>
                <span class="line-label">${position} · ${selected ? 'wandelt' : 'ruhend'}</span></button>`;
        }).join('')}</div>
        <div class="transformation" role="status" aria-live="polite" aria-atomic="true">${positions.length
            ? `<p>Linie${positions.length > 1 ? 'n' : ''} ${positions.join(', ')} ${positions.length > 1 ? 'wandeln' : 'wandelt'} zu:</p>
                ${drawing(target.lines)}<p><a href="${selectionURL(target.number)}">${target.number}. <span lang="zh-Hans">${escape(target.short_name)}</span> · ${escape(target.pinyin)}</a></p>
                <p lang="en">${escape(target.english)}</p><p><button type="button" data-reset>Auswahl zurücksetzen</button></p>`
            : '<p>Keine Wandellinie ausgewählt. Das Hexagramm bleibt unverändert.</p>'}</div></section>
        <section><h2>Urteil · 卦辞</h2><p class="classical" lang="zh-Hans">${escape(hex.judgment)}</p></section>
        <section><h2>Bild · 象辞</h2><p class="classical" lang="zh-Hans">${escape(hex.image)}</p></section>
        <section><h2>Linientexte · 爻辞</h2><p>Linien 1 bis 6, von unten nach oben.</p>
        <ol class="line-texts">${hex.lines_text.map((text, index) => `<li${positions.includes(index + 1) ? ' class="selected"' : ''}><p class="classical" lang="zh-Hans">${escape(text)}</p></li>`).join('')}</ol>
        ${hex.extra ? `<h3>Zusatz · 用${hex.number === 1 ? '九' : '六'}</h3><p class="classical" lang="zh-Hans">${escape(hex.extra)}</p>` : ''}</section>
        <p><a href="erste-begegnung/">Zum Comic: Yijing – Erste Begegnung</a></p></article>`;
}

function render() {
    const { number, positions } = readSelection(location.search);
    if (number === null) main.innerHTML = overview();
    else {
        const hex = data.hexagrams.find(item => item.number === number);
        main.innerHTML = hex ? detail(hex, positions) : '<div class="cols reading-column prose"><h1>Hexagramm nicht gefunden</h1><p>Bitte wähle ein Hexagramm von 1 bis 64.</p><p><a href="./">Zur Übersicht</a></p></div>';
        if (!hex) document.title = 'Hexagramm nicht gefunden · Yijing';
    }
}

main.addEventListener('click', event => {
    const button = event.target.closest('button[data-line], button[data-reset]');
    if (!button || !data) return;
    const { number, positions } = readSelection(location.search);
    const position = Number(button.dataset.line);
    const next = button.hasAttribute('data-reset') ? [] : positions.includes(position)
        ? positions.filter(item => item !== position) : [...positions, position];
    history.pushState(null, '', selectionURL(number, next));
    render();
    // Rendering replaces controls; keep keyboard focus on the operated line.
    const focusTarget = button.hasAttribute('data-reset') ? '[data-line="1"]' : `[data-line="${position}"]`;
    main.querySelector(focusTarget)?.focus({ preventScroll: true });
});
window.addEventListener('popstate', () => { if (data) render(); });

try {
    const response = await fetch(new URL('./hexagrams.json', import.meta.url));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
    render();
} catch (error) {
    console.error('Yijing konnte nicht geladen werden:', error);
    main.innerHTML = '<div class="cols reading-column prose"><h1>Inhalte nicht verfügbar</h1><p>Die Hexagramme konnten nicht geladen werden.</p><p><a href="./">Erneut versuchen</a></p></div>';
} finally {
    main.setAttribute('aria-busy', 'false');
}
