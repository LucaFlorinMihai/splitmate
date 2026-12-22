import React from 'react';
import { Link } from 'react-router-dom';
import { Bed, Camera, CheckCircle, GasPump, Wine } from '@phosphor-icons/react';
import Logo from '../components/Logo';
import PersonMark, { PersonStack } from '../components/PersonMark';
import BalanceSummary from '../dashboard/BalanceSummary';
import { ExpenseRow } from '../dashboard/ExpensesView';
import DinnerTable from '../table/DinnerTable';
import { Papanasi } from '../table/dishes';
import { formatMoney } from '../format';
import { getSession } from '../session';
import { usePageTitle } from '../usePageTitle';
import './Dashboard.css';
import './Home.css';

const ANA = { id: 1, name: 'Ana', tone: 0 };
const MIHAI = { id: 2, name: 'Mihai', tone: 1 };
const RADU = { id: 3, name: 'Radu', tone: 2 };

const WEEKEND = [
    { what: 'Cazare', total: 600, payer: ANA, who: [ANA, MIHAI, RADU], Icon: Bed },
    { what: 'Benzină', total: 150, payer: RADU, who: [ANA, MIHAI, RADU], Icon: GasPump },
    { what: 'Vin', total: 90, payer: RADU, who: [MIHAI, RADU], Icon: Wine },
];

const TRANSFERS = [
    { from: MIHAI, to: ANA, amount: 200, path: 'M96 262C96 170 130 108 196 74', width: 11, label: [28, 40] },
    { from: RADU, to: ANA, amount: 150, path: 'M384 262C384 170 350 108 284 74', width: 8, label: [72, 40] },
    { from: MIHAI, to: RADU, amount: 95, path: 'M136 296C190 322 288 322 340 298', width: 5, label: [50, 87] },
];

/* Date de exemplu pentru fragmentul de aplicație. Componentele sunt cele adevărate. */
const SAMPLE_PEOPLE = new Map([
    [1, { id: 1, name: 'Tu', tone: 0 }], [2, { id: 2, name: 'Elena', tone: 1 }],
    [3, { id: 3, name: 'Cristi', tone: 2 }], [4, { id: 4, name: 'Ioana', tone: 3 }],
]);
const samplePerson = (id) => SAMPLE_PEOPLE.get(id);
const SAMPLE_SUMMARY = {
    balance: 214.5,
    people: [{ userId: 2, balance: 186 }, { userId: 3, balance: 73.5 }, { userId: 4, balance: -45 }],
};
const equal = (amount, ...ids) => ids.map((userId) => ({ userId, amount: amount / ids.length }));
const SAMPLE_EXPENSES = [
    { id: 1, description: 'Cumpărături Mega', amount: 184, payerId: 1, date: '2026-11-14T12:00:00Z', shares: equal(184, 1, 2, 3, 4) },
    { id: 2, description: 'Curent și gaze', amount: 312, payerId: 1, date: '2026-11-10T12:00:00Z', shares: equal(312, 1, 2, 3) },
    { id: 3, description: 'Bilete la teatru', amount: 180, payerId: 4, date: '2026-11-08T12:00:00Z', shares: equal(180, 1, 2, 3, 4) },
];

function AppPreview() {
    return (
        <div className="preview-window" inert aria-hidden="true">
            <BalanceSummary summary={SAMPLE_SUMMARY} personOf={samplePerson} />
            <ul className="rows">
                {SAMPLE_EXPENSES.map((expense) => (
                    <ExpenseRow key={expense.id} expense={expense} me={1} personOf={samplePerson} groupName="Apartament" />
                ))}
            </ul>
        </div>
    );
}

function Transfers() {
    return (
        <div className="transfers">
            <svg viewBox="0 0 480 350" aria-hidden="true">
                <defs>
                    {TRANSFERS.map(({ from, to }) => (
                        <marker key={`${from.id}${to.id}`} id={`arrow-${from.id}-${to.id}`} data-tone={from.tone} viewBox="0 0 10 10" refX="5" refY="5"
                            markerWidth="22" markerHeight="22" markerUnits="userSpaceOnUse" orient="auto">
                            <path d="M1 0L10 5L1 10Z" fill="var(--tone)" />
                        </marker>
                    ))}
                </defs>
                {TRANSFERS.map(({ from, to, path, width }) => (
                    <path key={path} d={path} data-tone={from.tone} fill="none" stroke="var(--tone)" strokeWidth={width}
                        markerEnd={`url(#arrow-${from.id}-${to.id})`} />
                ))}
            </svg>
            {[[ANA, 50, 14], [MIHAI, 20, 83], [RADU, 80, 83]].map(([person, x, y]) => (
                <span className="transfers-person" style={{ left: `${x}%`, top: `${y}%` }} key={person.id}>
                    <PersonMark name={person.name} tone={person.tone} size="l" />
                    {person.name}
                </span>
            ))}
            <ul>
                {TRANSFERS.map(({ from, to, amount, label: [x, y] }) => (
                    <li key={`${from.id}${to.id}`} style={{ left: `${x}%`, top: `${y}%` }}>
                        <span className="visually-hidden">{from.name} îi dă lui {to.name} </span>
                        <span className="amount">{formatMoney(amount)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function Home() {
    usePageTitle();
    const signedIn = Boolean(getSession());

    return (
        <div className="home">
            <div className="cloth home-cloth">
                <header className="home-header">
                    <Link to="/" aria-label="SplitMate, prima pagină"><Logo /></Link>
                    <nav aria-label="Cont">
                        {signedIn ? (
                            <Link className="button button-ghost" to="/dashboard">Cheltuielile mele</Link>
                        ) : (
                            <Link className="button button-ghost" to="/login">Intră în cont</Link>
                        )}
                    </nav>
                </header>
                <DinnerTable>
                    <h1>Fiecare plătește ce a mâncat</h1>
                    <p className="home-lead">
                        SplitMate împarte nota pe oameni și pe produse, ține minte cine a plătit
                        și îți spune cine cui are de dat.
                    </p>
                    {signedIn
                        ? <Link className="button button-butter button-large" to="/dashboard">Deschide aplicația</Link>
                        : <Link className="button button-butter button-large" to="/register">Creează cont</Link>}
                </DinnerTable>
            </div>

            <main>
                <section className="home-product">
                    <div className="home-text">
                        <h2>Știi în orice moment cum stați</h2>
                        <p>
                            Balanța se recalculează la fiecare cheltuială. Vezi cine îți dă, cui îi dai
                            și din ce s-a adunat fiecare sumă. Când cineva plătește, marchezi datoria achitată.
                        </p>
                    </div>
                    <AppPreview />
                </section>

                <section className="home-weekend">
                    <div>
                        <div className="home-text">
                            <h2>Un weekend la munte, trei oameni, trei plăți</h2>
                            <p>Fiecare a scos cardul când a fost nevoie. Ana nu bea vin, așa că nu intră la împărțirea lui.</p>
                        </div>
                        <ul className="weekend-list">
                            {WEEKEND.map(({ what, total, payer, who, Icon }) => (
                                <li key={what}>
                                    <span className="category"><Icon size={24} weight="duotone" aria-hidden="true" /></span>
                                    <div>
                                        <h3>{what}</h3>
                                        <p>A plătit {payer.name}</p>
                                    </div>
                                    <PersonStack people={who} label="Împărțit între" />
                                    <b className="amount">{formatMoney(total)}</b>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <figure>
                        <figcaption>Duminică seara rămân trei transferuri</figcaption>
                        <Transfers />
                    </figure>
                </section>

                <section className="home-scan">
                    <div className="scan-photo" aria-hidden="true">
                        <div className="scan-paper">
                            <b>SUPERMARKET</b>
                            <p><span>LAPTE 1L</span><span>8,50</span></p>
                            <p><span>PÂINE ALBĂ</span><span>6,90</span></p>
                            <p><span>CAFEA 250G</span><span>27,40</span></p>
                            <p><span>MERE 1,2 KG</span><span>7,20</span></p>
                            <p className="scan-total"><span>TOTAL LEI</span><span>50,00</span></p>
                        </div>
                    </div>
                    <div className="home-text">
                        <h2>Pozezi bonul și bifezi oamenii</h2>
                        <p>SplitMate citește totalul și produsele de pe poză. Tu verifici, corectezi unde e cazul și alegi cine a luat fiecare produs.</p>
                        <ul className="scan-steps">
                            <li><Camera size={24} weight="duotone" aria-hidden="true" /> Poze JPG, PNG, BMP sau TIFF</li>
                            <li><CheckCircle size={24} weight="duotone" aria-hidden="true" /> Te anunță dacă produsele nu dau totalul de pe bon</li>
                        </ul>
                    </div>
                </section>
            </main>

            <footer className="cloth home-footer">
                <div className="footer-plate" aria-hidden="true"><Papanasi /></div>
                {!signedIn && (
                    <div className="footer-call">
                        <h2>Desertul e gata. Nota, la fel.</h2>
                        <p>Ai nevoie de un nume, un email și o parolă.</p>
                        <Link className="button button-butter button-large" to="/register">Creează cont</Link>
                    </div>
                )}
                <div className="footer-line">
                    <Logo />
                    <p>Sumele sunt în lei, împărțite la ban.</p>
                </div>
            </footer>
        </div>
    );
}

export default Home;
