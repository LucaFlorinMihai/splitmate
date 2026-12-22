import React from 'react';
import PersonMark from '../components/PersonMark';
import { formatFullDate, formatMoney } from '../format';
import EmptyState from './EmptyState';

function HistoryView({ data, me, personOf, onUndo }) {
    if (data.history.length === 0) {
        return (
            <EmptyState title="Nicio datorie achitată încă">
                Când marchezi o datorie ca achitată, ea se mută aici.
            </EmptyState>
        );
    }

    return (
        <ul className="rows">
            {data.history.map((debt) => {
                const received = debt.toUserId === me;
                const person = personOf(received ? debt.fromUserId : debt.toUserId);
                const title = debt.description || 'Datorie notată manual';
                return (
                    <li className="debt" key={debt.id}>
                        <PersonMark name={person.name} tone={person.tone} />
                        <div>
                            <h3>{title}</h3>
                            <p>{person.name}, {formatFullDate(debt.paidAt)}</p>
                        </div>
                        <span className="debt-direction">{received ? 'ai primit' : 'ai dat'}</span>
                        <span className="amount">{formatMoney(debt.amount)}</span>
                        <div className="row-actions">
                            <button type="button" onClick={() => onUndo(debt)} aria-label={`Anulează achitarea: ${title}`}>Anulează</button>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

export default HistoryView;
