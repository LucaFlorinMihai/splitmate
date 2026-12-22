import React, { useState } from 'react';
import PersonMark, { PersonStack } from '../components/PersonMark';
import { formatAmount, formatMoney, splitEqually, sumOf } from '../format';
import { Beer, Cutlery, Lemonade, Papanasi, Pizza } from './dishes';
import '@fontsource/sometype-mono/400.css';
import '@fontsource/sometype-mono/700.css';
import './DinnerTable.css';

const PEOPLE = [
    { id: 1, name: 'Ana', tone: 0 },
    { id: 2, name: 'Mihai', tone: 1 },
    { id: 3, name: 'Radu', tone: 2 },
];

const DISHES = [
    { id: 'pizza', name: 'Pizza', price: 48, Art: Pizza, eaters: [1, 2, 3] },
    { id: 'bere', name: 'Două beri', price: 30, Art: Beer, eaters: [2, 3] },
    { id: 'limonada', name: 'Limonadă', price: 19, Art: Lemonade, eaters: [1] },
    { id: 'papanasi', name: 'Papanași', price: 36, Art: Papanasi, eaters: [1, 3] },
];

const TOTAL = sumOf(DISHES, (dish) => dish.price);

function totalOf(personId, eatersOf) {
    return sumOf(DISHES, (dish) => splitEqually(dish.price, eatersOf[dish.id]).get(personId) || 0);
}

function Receipt({ eatersOf, activeId }) {
    const unassigned = DISHES.filter((dish) => eatersOf[dish.id].length === 0);

    return (
        <div className="bill">
            <div className="bill-paper">
                <p className="bill-title">Nota de plată</p>
                <p className="bill-meta">Masa 7, vineri, 21:40</p>
                <ul className="bill-items">
                    {DISHES.map((dish) => {
                        const eaters = PEOPLE.filter((person) => eatersOf[dish.id].includes(person.id));
                        return (
                            <li key={dish.id} data-on={eatersOf[dish.id].includes(activeId) || undefined}>
                                <span>{dish.name}</span>
                                {eaters.length > 0 && <PersonStack people={eaters} label={`${dish.name}, împărțit între`} />}
                                <span className="amount">{formatAmount(dish.price)}</span>
                            </li>
                        );
                    })}
                </ul>
                <p className="bill-total"><span>Total</span><span className="amount">{formatMoney(TOTAL)}</span></p>
                <ul className="bill-people" aria-live="polite">
                    {PEOPLE.map((person) => (
                        <li key={person.id} data-on={person.id === activeId || undefined}>
                            <span>{person.name} dă</span>
                            <span className="amount">{formatMoney(totalOf(person.id, eatersOf))}</span>
                        </li>
                    ))}
                </ul>
                <p className="bill-note">
                    {unassigned.length > 0
                        ? `Fără om: ${unassigned.map((dish) => dish.name.toLowerCase()).join(', ')}`
                        : 'Părțile adună exact nota'}
                </p>
            </div>
        </div>
    );
}

/**
 * Demonstrația de pe prima pagină: alegi un om, atingi ce a consumat, iar nota se recalculează
 * cu aceeași regulă ca în aplicație. children: titlul și butoanele din stânga.
 */
function DinnerTable({ children }) {
    const [activeId, setActiveId] = useState(1);
    const [eatersOf, setEatersOf] = useState(() => Object.fromEntries(DISHES.map((dish) => [dish.id, dish.eaters])));
    const active = PEOPLE.find((person) => person.id === activeId);

    const toggle = (dishId) => setEatersOf((current) => {
        const eaters = current[dishId];
        return { ...current, [dishId]: eaters.includes(activeId) ? eaters.filter((id) => id !== activeId) : [...eaters, activeId] };
    });

    return (
        <div className="dinner">
            <div className="dinner-intro">
                {children}
                <fieldset className="dinner-people">
                    <legend>Alege un om, apoi atinge pe masă ce a consumat</legend>
                    <div>
                        {PEOPLE.map((person) => (
                            <label key={person.id}>
                                <input type="radio" name="dinner-person" checked={person.id === activeId} onChange={() => setActiveId(person.id)} />
                                <PersonMark name={person.name} tone={person.tone} />
                                {person.name}
                            </label>
                        ))}
                    </div>
                </fieldset>
            </div>

            <div className="dinner-table">
                <div className="dish-cutlery"><Cutlery /></div>
                {DISHES.map(({ id, name, price, Art }) => {
                    const isOn = eatersOf[id].includes(activeId);
                    const eaters = PEOPLE.filter((person) => eatersOf[id].includes(person.id));
                    return (
                        <button type="button" key={id} className={`dish dish-${id}`} aria-pressed={isOn} onClick={() => toggle(id)}
                            aria-label={`${name}, ${formatMoney(price)}, pentru ${active.name}`}>
                            <Art />
                            <span className="dish-tag">
                                {name}
                                <span className="dish-eaters">
                                    {eaters.map((person) => <PersonMark key={person.id} name={person.name} tone={person.tone} size="s" />)}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>

            <Receipt eatersOf={eatersOf} activeId={activeId} />
        </div>
    );
}

export default DinnerTable;
