import React, { useMemo, useState } from 'react';
import { formatMoney, formatMonth, formatShortMonth, sumOf } from '../format';
import { CATEGORIES, categoryOf } from './categories';

const MONTHS = 6;
const monthKey = (date) => date.getFullYear() * 12 + date.getMonth();
const monthDate = (key) => new Date(Math.floor(key / 12), key % 12, 1);

/** Partea utilizatorului din cheltuieli: pe ultimele luni și, pentru luna aleasă, pe categorii. */
function Insights({ expenses, me }) {
    const months = useMemo(() => {
        const mine = expenses
            .map((expense) => ({
                key: monthKey(new Date(expense.date)),
                category: categoryOf(expense.description).id,
                amount: expense.shares.find((share) => share.userId === me)?.amount || 0,
            }))
            .filter((item) => item.amount > 0);
        const current = monthKey(new Date());
        return Array.from({ length: MONTHS }, (_, index) => {
            const key = current - MONTHS + 1 + index;
            const items = mine.filter((item) => item.key === key);
            return { key, items, total: sumOf(items, (item) => item.amount) };
        });
    }, [expenses, me]);

    const [selectedKey, setSelectedKey] = useState(null);
    // Până alege cineva o lună, se vede ultima în care există cheltuieli.
    const selected = months.find((month) => month.key === selectedKey)
        || [...months].reverse().find((month) => month.total > 0)
        || months[MONTHS - 1];
    const highest = Math.max(...months.map((month) => month.total), 1);

    const categories = Object.entries(CATEGORIES)
        .map(([id, category]) => ({ id, ...category, total: sumOf(selected.items.filter((item) => item.category === id), (item) => item.amount) }))
        .filter((category) => category.total > 0)
        .sort((a, b) => b.total - a.total);

    return (
        <aside className="insights" aria-label="Partea ta, pe luni și categorii">
            <h2>Partea ta</h2>
            <p className="insights-total" aria-live="polite">
                <b className="amount">{formatMoney(selected.total)}</b> {formatMonth(monthDate(selected.key)).toLowerCase()}
            </p>
            <div className="months">
                {months.map((month) => (
                    <button type="button" key={month.key} aria-pressed={month.key === selected.key} onClick={() => setSelectedKey(month.key)}
                        aria-label={`${formatMonth(monthDate(month.key))}: ${formatMoney(month.total)}`} title={formatMoney(month.total)}>
                        <span className="months-track"><i style={{ height: `${(month.total / highest) * 100}%` }} /></span>
                        {formatShortMonth(monthDate(month.key))}
                    </button>
                ))}
            </div>
            {categories.length === 0 ? (
                <p className="hint">Nicio cheltuială în luna aceasta.</p>
            ) : (
                <>
                    <ul className="category-list">
                        {categories.map(({ id, title, Icon, total }) => (
                            <li key={id}>
                                <span className="category" data-size="s"><Icon size={20} weight="duotone" aria-hidden="true" /></span>
                                <span>{title}</span>
                                <b className="amount">{formatMoney(total)}</b>
                                <span className="category-line" aria-hidden="true"><i style={{ width: `${(total / selected.total) * 100}%` }} /></span>
                            </li>
                        ))}
                    </ul>
                    <p className="hint">Categoriile sunt deduse din descriere.</p>
                </>
            )}
        </aside>
    );
}

export default Insights;
