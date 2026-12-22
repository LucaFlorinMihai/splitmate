/* Forme organice pentru ilustrații. Numerele „aleatoare” vin dintr-o sămânță fixă,
   deci desenul arată la fel la fiecare încărcare. */

export function random(seed) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const round = (value) => Math.round(value * 10) / 10;

/** Cerc cu marginea neregulată, ca aluatul sau spuma. wobble: 0 = cerc perfect. */
export function blob(cx, cy, radius, wobble, seed, count = 14) {
    const next = random(seed);
    const points = Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * Math.PI * 2;
        const r = radius * (1 + (next() - 0.5) * 2 * wobble);
        return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
    });
    const middle = (a, b) => `${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`;
    const curves = points.map((point, index) => {
        const following = points[(index + 1) % count];
        return `Q${round(point[0])} ${round(point[1])} ${middle(point, following)}`;
    });
    return `M${middle(points[count - 1], points[0])}${curves.join('')}Z`;
}

/** Puncte împrăștiate într-un disc, la cel puțin `gap` distanță între ele. */
export function scatter(count, cx, cy, radius, gap, seed) {
    const next = random(seed);
    const points = [];
    for (let attempt = 0; attempt < 600 && points.length < count; attempt += 1) {
        const angle = next() * Math.PI * 2;
        const r = Math.sqrt(next()) * radius;
        const point = { x: round(cx + Math.cos(angle) * r), y: round(cy + Math.sin(angle) * r), turn: round(next() * 360), size: next() };
        if (points.every((other) => Math.hypot(other.x - point.x, other.y - point.y) >= gap)) points.push(point);
    }
    return points;
}
