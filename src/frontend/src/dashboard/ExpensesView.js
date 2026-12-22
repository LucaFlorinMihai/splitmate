import React, { useMemo, useState } from 'react';
import { MagnifyingGlass, PencilSimple, Trash } from '@phosphor-icons/react';
import { PersonStack } from '../components/PersonMark';
import { Checkbox } from '../components/Field';
import { formatDay, formatMoney, formatMonth, sumOf } from '../format';
import { categoryOf } from './categories';
import EmptyState from './EmptyState';
import Insights from './Insights';

const PAGE_SIZE = 40;

export function ExpenseRow({ expense, me, groupName, personOf, onEdit, onDelete }) {
    const payer = personOf(expense.payerId);
    const myShare = expense.shares.find((share) => share.userId === me)?.amount || 0;
    const { Icon } = categoryOf(expense.description);
    const sharedBy = expense.shares.map((share) => {
        const person = personOf(share.userId);
        return { ...person, detail: `${person.name} ${formatMoney(share.amount)}` };
    });

    return (
        <li className="expense">
            <span className="category"><Icon size={24} weight="duotone" aria-hidden="true" /></span>
            <div className="expense-text">
                <h3>{expense.description}</h3>
                <p>
                    <time dateTime={expense.date}>{formatDay(expense.date)}</time>{' '}
                    {payer.id === me ? 'ai plătit tu' : `a plătit ${payer.name}`}
                    {groupName && <>, în <span className="group-name">{groupName}</span></>}
                </p>
            </div>
            <PersonStack people={sharedBy} label="Împărțire" />
            <div className="expense-total">
                <b className="amount">{formatMoney(expense.amount)}</b>
                <p>{myShare > 0 ? <>partea ta {formatMoney(myShare)}</> : 'nu participi'}</p>
            </div>
            <div className="row-actions">
                <button type="button" onClick={() => onEdit(expense)} aria-label={`Modifică ${expense.description}`} title="Modifică"><PencilSimple size={20} aria-hidden="true" /></button>
                <button type="button" className="is-danger" onClick={() => onDelete(expense)} aria-label={`Șterge ${expense.description}`} title="Șterge"><Trash size={20} aria-hidden="true" /></button>
            </div>
        </li>
    );
}

function groupByMonth(expenses) {
    const months = [];
    expenses.forEach((expense) => {
        const title = formatMonth(expense.date);
        const last = months[months.length - 1];
        if (last?.title === title) last.expenses.push(expense);
        else months.push({ title, expenses: [expense] });
    });
    return months;
}

function ExpensesView({ data, me, personOf, onAdd, onEdit, onDelete }) {
    const [query, setQuery] = useState('');
    const [onlyMine, setOnlyMine] = useState(false);
    const [sort, setSort] = useState('date');
    const [limit, setLimit] = useState(PAGE_SIZE);

    const groupNames = useMemo(() => new Map(data.groups.map((g) => [g.id, g.groupName])), [data.groups]);

    const matching = useMemo(() => {
        const text = query.trim().toLocaleLowerCase('ro');
        const contains = (value) => (value || '').toLocaleLowerCase('ro').includes(text);
        const result = data.expenses.filter((expense) =>
            (!onlyMine || expense.payerId === me)
            && (!text || contains(expense.description) || contains(groupNames.get(expense.groupId)) || contains(personOf(expense.payerId).name)));
        if (sort === 'high') result.sort((a, b) => b.amount - a.amount);
        if (sort === 'low') result.sort((a, b) => a.amount - b.amount);
        return result;
    }, [data.expenses, groupNames, me, onlyMine, personOf, query, sort]);

    if (data.expenses.length === 0) {
        return (
            <EmptyState
                title="Nicio cheltuială încă"
                action={<button type="button" className="button button-primary" onClick={onAdd}>Adaugă cheltuială</button>}
            >
                Notează prima cheltuială. Dacă o pui într-un grup, se împarte automat între membri.
            </EmptyState>
        );
    }

    const visible = matching.slice(0, limit);
    const sections = sort === 'date' ? groupByMonth(visible) : [{ title: '', expenses: visible }];
    const myShareIn = (expenses) => sumOf(expenses, (e) => e.shares.find((s) => s.userId === me)?.amount || 0);
    const monthTotals = new Map(groupByMonth(sort === 'date' ? matching : []).map((m) => [m.title, myShareIn(m.expenses)]));

    return (
        <div className="expenses">
            <div className="expenses-list">
                <div className="filters">
                    <span className="search">
                        <MagnifyingGlass size={20} aria-hidden="true" />
                        <input className="input" type="search" placeholder="Descriere, grup sau persoană"
                            aria-label="Caută în cheltuieli" value={query} onChange={(event) => setQuery(event.target.value)} />
                    </span>
                    <select className="input" aria-label="Ordinea cheltuielilor" value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="date">Cele mai noi</option>
                        <option value="high">Suma, descrescător</option>
                        <option value="low">Suma, crescător</option>
                    </select>
                    <Checkbox label="Doar plătite de mine" checked={onlyMine} onChange={(event) => setOnlyMine(event.target.checked)} />
                </div>

                {matching.length === 0 && (
                    <EmptyState
                        title="Nicio cheltuială nu se potrivește"
                        action={(
                            <button type="button" className="button" onClick={() => { setQuery(''); setOnlyMine(false); }}>
                                Șterge filtrele
                            </button>
                        )}
                    >
                        Încearcă alt cuvânt sau arată toate cheltuielile.
                    </EmptyState>
                )}

                {sections.map((section) => section.expenses.length > 0 && (
                    <section className="month" key={section.title || 'all'}>
                        {section.title && (
                            <header>
                                <h2>{section.title}</h2>
                                <p>partea ta <span className="amount">{formatMoney(monthTotals.get(section.title))}</span></p>
                            </header>
                        )}
                        <ul className="rows">
                            {section.expenses.map((expense) => (
                                <ExpenseRow key={expense.id} expense={expense} me={me} personOf={personOf}
                                    groupName={groupNames.get(expense.groupId)} onEdit={onEdit} onDelete={onDelete} />
                            ))}
                        </ul>
                    </section>
                ))}

                {matching.length > limit && (
                    <button type="button" className="button" onClick={() => setLimit(limit + PAGE_SIZE)}>
                        Arată încă {Math.min(PAGE_SIZE, matching.length - limit)}
                    </button>
                )}
            </div>
            <Insights expenses={data.expenses} me={me} />
        </div>
    );
}

export default ExpensesView;
