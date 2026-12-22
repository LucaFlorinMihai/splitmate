import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ClockCounterClockwise, HandCoins, Receipt, SignOut, UserPlus, UsersThree } from '@phosphor-icons/react';
import Logo from './Logo';
import PersonMark from './PersonMark';
import { formatMoney } from '../format';
import { clearSession } from '../session';

export const SECTIONS = [
    { slug: 'cheltuieli', title: 'Cheltuieli', Icon: Receipt },
    { slug: 'grupuri', title: 'Grupuri', Icon: UsersThree },
    { slug: 'datorii', title: 'Datorii', Icon: HandCoins },
    { slug: 'prieteni', title: 'Prieteni', Icon: UserPlus },
    { slug: 'istoric', title: 'Istoric', Icon: ClockCounterClockwise },
];

function balanceText(balance) {
    if (balance > 0) return `primești ${formatMoney(balance)}`;
    if (balance < 0) return `dai ${formatMoney(-balance)}`;
    return 'ești chit';
}

/** Bară laterală pe ecrane late; pe telefon, logo sus și secțiunile jos, la îndemâna degetului. */
function AppHeader({ username, balance }) {
    const navigate = useNavigate();

    const signOut = () => {
        clearSession();
        navigate('/');
    };

    return (
        <header className="app-header">
            <Link to="/dashboard/cheltuieli" className="app-home" aria-label="SplitMate, cheltuieli"><Logo /></Link>
            <nav className="app-nav" aria-label="Secțiuni">
                {SECTIONS.map(({ slug, title, Icon }) => (
                    <NavLink key={slug} to={`/dashboard/${slug}`}>
                        {({ isActive }) => (
                            <><Icon size={24} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" /><span>{title}</span></>
                        )}
                    </NavLink>
                ))}
            </nav>
            <div className="app-account">
                <NavLink to="/my-account" title="Contul meu">
                    <PersonMark name={username} tone={0} />
                    <span className="app-account-text">
                        <b>{username}</b>
                        {balance !== undefined && <span>{balanceText(balance)}</span>}
                    </span>
                </NavLink>
                <button type="button" onClick={signOut} aria-label="Ieși din cont" title="Ieși din cont">
                    <SignOut size={22} aria-hidden="true" />
                </button>
            </div>
        </header>
    );
}

export default AppHeader;
