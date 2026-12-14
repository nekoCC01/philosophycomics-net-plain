import { marked } from './marked.js';
import DOMPurify from './purify.js';

const main = document.querySelector('main');
const types = [
    { key: 'frage', group: 'questions', singular: 'Frage', plural: 'Fragen' },
    { key: 'these', group: 'theses', singular: 'These', plural: 'Thesen' },
    { key: 'argument', group: 'arguments', singular: 'Argument', plural: 'Argumente' },
];
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const href = (type, id) => `?${type.key}=${encodeURIComponent(id)}`;
const relation = (entry, name) => entry.relations?.[name] ?? [];
const sort = entries => [...entries].sort((a, b) => a.title.localeCompare(b.title, 'de'));

// Limit generated HTML to reading content, with no executable or embedded HTML.
function markdown(text) {
    return DOMPurify.sanitize(marked.parse(text ?? ''), {
        ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'del', 'a', 'img', 'ul', 'ol', 'li',
            'blockquote', 'h2', 'h3', 'h4', 'h5', 'h6', 'pre', 'code', 'hr',
            'table', 'thead', 'tbody', 'tr', 'th', 'td', 'sup', 'sub'],
        ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'start', 'colspan', 'rowspan'],
        ALLOW_DATA_ATTR: false,
    });
}

function entryList(entries, type) {
    return `<ul class="entry-list">${sort(entries).map(entry =>
        `<li><a href="${href(type, entry.id)}">${escape(entry.title)}</a></li>`).join('')}</ul>`;
}

function section(title, entries, type, id = '') {
    if (!entries.length) return '';
    return `<section${id ? ` id="${id}"` : ''}><h2>${escape(title)} <span class="section-count">(${entries.length})</span></h2>${entryList(entries, type)}</section>`;
}

function bookLabel(book) {
    const citation = book.properties?.['Zitierweise (kurz)'];
    const text = typeof citation === 'string' ? citation : citation?.string;
    // Empty-author formulas start with a colon; use the title in that case.
    return text?.trim() && !text.trim().startsWith(':')
        ? text.trim().replace(/^@/, '') : book.title;
}

function overview(data) {
    document.title = 'Argumente · Philosophycomics';
    return `<header><p class="eyebrow">Metaphysik</p><h1>Fragen, Thesen & Argumente</h1>
        <p>Fragen öffnen ein Thema. Thesen geben mögliche Antworten. Argumente stützen sie oder widersprechen ihnen.</p>
        <nav class="overview-nav" aria-label="Inhaltsübersicht">${types.map(type =>
            `<a href="#${type.group}">${type.plural} (${data[type.group].length})</a>`).join('')}</nav></header>
        ${types.map(type => section(type.plural, data[type.group], type, type.group)).join('')}`;
}

function detail(entry, type, data) {
    const [questionType, thesisType, argumentType] = types;
    const resolve = (group, ids) => data[group].filter(item => ids.includes(item.id));
    let connections = '';
    if (type.key === 'frage') {
        connections += section('Verknüpfte Thesen', resolve('theses', relation(entry, 'Thesen')), thesisType);
    } else if (type.key === 'these') {
        connections += section('Fragen zu dieser These', data.questions.filter(question =>
            relation(entry, 'Fragen').includes(question.id) || relation(question, 'Thesen').includes(entry.id)), questionType);
        connections += section('PRO · Argumente für diese These', resolve('arguments', relation(entry, 'PRO-Argumentationen')), argumentType);
        connections += section('CONTRA · Argumente gegen diese These', resolve('arguments', relation(entry, 'CONTRA-Argumentationen')), argumentType);
    } else {
        connections += section('PRO · Stützt diese Thesen', resolve('theses', relation(entry, 'Thesen - PRO')), thesisType);
        connections += section('CONTRA · Greift diese Thesen an', resolve('theses', relation(entry, 'Thesen - CONTRA')), thesisType);
    }
    const books = resolve('references', relation(entry, '📕 Bücher - Liste'));
    if (books.length) connections += `<section><h2>Bücher</h2><ul>${books.map(book =>
        `<li><a href="${escape(book.notionUrl)}">${escape(bookLabel(book))}</a> <small>(Notion)</small></li>`).join('')}</ul></section>`;
    document.title = `${entry.title} · Philosophycomics`;
    const answer = entry.answer?.trim();
    return `<header><p><a href="./#${type.group}">← Zur Übersicht der ${type.plural}</a></p>
        <p class="eyebrow">${type.singular}</p><h1>${escape(entry.title)}</h1></header>
        ${entry.content?.trim() ? `<div class="entry-content">${markdown(entry.content)}</div>` : ''}
        ${answer && answer !== entry.content?.trim() ? `<section><h2>Antwort</h2>${markdown(answer)}</section>` : ''}
        ${connections ? `<div class="relations">${connections}</div>` : ''}
        <p class="source-link"><a href="${escape(entry.notionUrl)}">Original in Notion ↗</a></p>`;
}

async function start() {
    try {
        const response = await fetch(new URL('./philosophyweb-simple.json', import.meta.url));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const params = new URLSearchParams(location.search);
        const selected = types.filter(type => params.has(type.key));
        let html;
        if (!selected.length) html = overview(data);
        else {
            const type = selected[0];
            const entry = data[type.group].find(item => item.id === params.get(type.key));
            if (selected.length !== 1 || !entry) {
                document.title = 'Eintrag nicht gefunden · Philosophycomics';
                html = '<h1>Eintrag nicht gefunden</h1><p>Unter dieser Adresse ist kein eindeutiger Eintrag vorhanden.</p><p><a href="./">Zur Übersicht</a></p>';
            } else html = detail(entry, type, data);
        }
        main.innerHTML = `<article class="cols prose reading-column">${html}</article>`;
    } catch (error) {
        console.error('Argumente konnten nicht geladen werden:', error);
        main.innerHTML = '<div class="cols prose reading-column"><h1>Inhalte nicht verfügbar</h1><p>Die Inhalte konnten nicht geladen werden. Bitte versuche es erneut.</p><p><a href="./">Erneut laden</a></p></div>';
    } finally {
        main.setAttribute('aria-busy', 'false');
    }
}

start();
