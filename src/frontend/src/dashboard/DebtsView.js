import React from 'react';
import { Check } from '@phosphor-icons/react';
import PersonMark from '../components/PersonMark';
import { formatFullDate, formatMoney } from '../format';
import EmptyState from './EmptyState';

function balanceText(balance) {
    if (balance > 0) return <>îți dă <b className="amount" data-direction="in">{formatMoney(balance)}</b></>;
    if (balance < 0) return <>primește de la tine <b className="amount" data-direction="out">{formatMoney(-balance)}</b></>;
    return 'sunteți chit, dar aveți datorii în ambele sensuri';
}

function DebtsView({ data, me, personOf, onAdd, onPaid, onSettle, onDelete }) {
    if (data.debts.length === 0) {
        return (
            <EmptyState
                title="Nu ai datorii deschise"
                action={<button type="button" className="button" onClick={onAdd}>Notează o datorie</button>}
            >
                Datoriile apar singure când împarți o cheltuială. Poți nota și bani împrumutați cash.
            </EmptyState>
        );
    }

    return (
        <ul className="debtors">
            {data.summary.people.map(({ userId, balance }) => {
                const person = personOf(userId);
                const debts = data.debts.filter((debt) => debt.fromUserId === userId || debt.toUserId === userId);
                return (
                    <li key={userId} className="debtor">
                        <header>
                            <PersonMark name={person.name} tone={person.tone} size="l" />
                            <h2>{person.name}<span>{balanceText(balance)}</span></h2>
                            <button type="button" className="button" onClick={() => onSettle(person, balance)}
                                aria-label={`Achită tot cu ${person.name}`}>
                                Achită tot
                            </button>
                        </header>
                        <ul className="rows">
                            {debts.map((debt) => {
                                const title = debt.description || 'Datorie notată manual';
                                return (
                                    <li className="debt" key={debt.id}>
                                        <div>
                                            <h3>{title}</h3>
                                            {debt.date && <p>{formatFullDate(debt.date)}</p>}
                                        </div>
                                        <span className="debt-direction">{debt.toUserId === me ? 'primești' : 'dai'}</span>
                                        <span className="amount">{formatMoney(debt.amount)}</span>
                                        <div className="row-actions">
                                            <button type="button" onClick={() => onPaid(debt)} aria-label={`Marchează achitat: ${title}`}><Check size={18} weight="bold" aria-hidden="true" /> Marchează achitat</button>
                                            {debt.expenseId === 0 && (
                                                <button type="button" className="is-danger" onClick={() => onDelete(debt)} aria-label={`Șterge: ${title}`}>Șterge</button>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </li>
                );
            })}
        </ul>
    );
}

export default DebtsView;
