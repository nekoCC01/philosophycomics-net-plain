// Line arrays are always bottom-to-top; positions are numbered 1–6.
export function changeLines(lines, positions) {
    return lines.map((line, index) => positions.includes(index + 1) ? 1 - line : line);
}

export function findHexagram(hexagrams, lines) {
    return hexagrams.find(hexagram => hexagram.lines.every((line, index) => line === lines[index]));
}

export function getTrigrams(trigrams, lines) {
    const find = pattern => trigrams.find(trigram => trigram.lines.every((line, index) => line === pattern[index]));
    return { lower: find(lines.slice(0, 3)), upper: find(lines.slice(3, 6)) };
}

export function readSelection(search) {
    const params = new URLSearchParams(search);
    if (!params.has('hexagramm')) return { number: null, positions: [] };
    const raw = params.get('hexagramm');
    const number = /^\d+$/.test(raw) ? Number(raw) : NaN;
    const positions = [...new Set((params.get('linien') || '').split(',')
        .filter(value => /^[1-6]$/.test(value)).map(Number))].sort((a, b) => a - b);
    return { number, positions };
}

export function selectionURL(number, positions = []) {
    const params = new URLSearchParams({ hexagramm: number });
    if (positions.length) params.set('linien', [...positions].sort((a, b) => a - b).join(','));
    return `?${params}`;
}
