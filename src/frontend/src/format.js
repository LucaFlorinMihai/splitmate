const moneyFormat = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dayFormat = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short' });
const fullDateFormat = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
const shortMonthFormat = new Intl.DateTimeFormat('ro-RO', { month: 'short' });
const monthFormat = new Intl.DateTimeFormat('ro-RO', { month: 'long', year: 'numeric' });
const pluralRules = new Intl.PluralRules('ro-RO');

export const formatAmount = (value) => moneyFormat.format(value);

/** Spațiu nedespărțitor, ca suma să nu se rupă de „lei” la capăt de rând. */
export const formatMoney = (value) => `${formatAmount(value)}\u00a0lei`;

export const formatDay = (date) => dayFormat.format(new Date(date));
export const formatFullDate = (date) => fullDateFormat.format(new Date(date));

export const formatShortMonth = (date) => shortMonthFormat.format(date).replace('.', '');

export function formatMonth(date) {
    const text = monthFormat.format(new Date(date));
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** plural(3, ['membru', 'membri', 'de membri']) → „3 membri” */
export function plural(count, [one, few, other]) {
    return `${count} ${{ one, few }[pluralRules.select(count)] || other}`;
}

/** Acceptă și virgulă, și punct. Întoarce 0 dacă textul nu este o sumă. */
export function parseAmount(text) {
    const cleaned = String(text).replace(/\s/g, '').replace(',', '.');
    if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return 0;
    return Number(cleaned);
}

/**
 * Aceeași regulă ca în API (ExpenseSplitter.Split): părți egale în bani întregi,
 * iar banii rămași merg câte unul la primii participanți.
 */
export function splitEqually(amount, ids) {
    const sorted = [...ids].sort((a, b) => a - b);
    if (sorted.length === 0) return new Map();
    const cents = Math.round(amount * 100);
    const base = Math.floor(cents / sorted.length);
    const remainder = cents % sorted.length;
    return new Map(sorted.map((id, index) => [id, (base + (index < remainder ? 1 : 0)) / 100]));
}

export function todayInputValue() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const sumOf = (items, pick) =>
    items.reduce((cents, item) => cents + Math.round(pick(item) * 100), 0) / 100;
