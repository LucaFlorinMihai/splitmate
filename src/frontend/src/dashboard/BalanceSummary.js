import React from 'react';
import PersonMark from '../components/PersonMark';
import { formatMoney, sumOf } from '../format';

const VISIBLE = 4;

function headline(balance, hasDebts) {
    if (balance > 0) return <>Ai de primit <span className="amount">{formatMoney(balance)}</span></>;
    if (balance < 0) return <>Ai de dat <span className="amount">{formatMoney(-balance)}</span></>;
    return hasDebts ? 'Ce ai de primit acoperă ce ai de dat' : 'Ești chit cu toată lumea';
}

/** Balanța, pe „fața de masă”. children: butoanele de sub titlu. */
function BalanceSummary({ summary, personOf, children }) {
    const open = summary.people.filter((p) => p.balance !== 0).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    const toReceive = sumOf(open.filter((p) => p.balance > 0), (p) => p.balance);
    const toPay = -sumOf(open.filter((p) => p.balance < 0), (p) => p.balance);
    const highest = Math.max(...open.map((p) => Math.abs(p.balance)), 1);

    return (
        <section className="cloth balance" aria-label="Balanța ta">
            <div className="balance-text">
                <p className="balance-headline">{headline(summary.balance, open.length > 0)}</p>
                <p className="balance-detail">
                    {open.length === 0 && 'Nu ai datorii deschise cu nimeni.'}
                    {toReceive > 0 && toPay > 0 && <>Primești {formatMoney(toReceive)} și dai {formatMoney(toPay)}.</>}
                    {toReceive > 0 && toPay === 0 && 'Nu ai nimic de dat.'}
                    {toReceive === 0 && toPay > 0 && 'Nu ai nimic de primit.'}
                </p>
                {children && <div className="balance-actions">{children}</div>}
            </div>
            {open.length > 0 && (
                <ul className="balance-people">
                    {open.slice(0, VISIBLE).map(({ userId, balance }) => {
                        const person = personOf(userId);
                        return (
                            <li key={userId}>
                                <PersonMark name={person.name} tone={person.tone} />
                                <span className="balance-name">{person.name}</span>
                                <span className="balance-direction">{balance > 0 ? 'îți dă' : 'îi dai'}</span>
                                <b className="amount">{formatMoney(Math.abs(balance))}</b>
                                <span className="balance-line" data-tone={person.tone} aria-hidden="true">
                                    <i style={{ width: `${(Math.abs(balance) / highest) * 100}%` }} />
                                </span>
                            </li>
                        );
                    })}
                    {open.length > VISIBLE && <li className="balance-more">și încă {open.length - VISIBLE}, la Datorii</li>}
                </ul>
            )}
        </section>
    );
}

export default BalanceSummary;
