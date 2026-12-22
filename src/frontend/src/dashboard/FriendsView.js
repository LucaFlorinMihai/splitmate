import React, { useState } from 'react';
import PersonMark from '../components/PersonMark';
import { TextField } from '../components/Field';
import { formatMoney } from '../format';

function balanceWith(balance) {
    if (balance > 0) return `îți dă ${formatMoney(balance)}`;
    if (balance < 0) return `primește ${formatMoney(-balance)}`;
    return 'sunteți chit';
}

function FriendsView({ data, personOf, onAdd, onRemove }) {
    const [email, setEmail] = useState('');
    const [busy, setBusy] = useState(false);
    const balances = new Map(data.summary.people.map((p) => [p.userId, p.balance]));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        if (await onAdd(email.trim())) setEmail('');
        setBusy(false);
    };

    return (
        <>
            <form className="add-friend" onSubmit={handleSubmit}>
                <TextField label="Emailul prietenului" type="email" autoComplete="off"
                    hint="Trebuie să aibă deja cont în SplitMate."
                    value={email} onChange={(event) => setEmail(event.target.value)} />
                <button type="submit" className="button button-primary" disabled={busy || !email.trim()}>Adaugă prieten</button>
            </form>
            {data.friends.length === 0 ? (
                <p className="hint">Lista ta e goală. Prietenii adăugați aici pot fi puși în grupuri.</p>
            ) : (
                <ul className="rows">
                    {data.friends.map((friend) => {
                        const person = personOf(friend.id);
                        return (
                            <li className="friend" key={friend.id}>
                                <PersonMark name={friend.username} tone={person.tone} size="l" />
                                <div>
                                    <h3>{friend.username}</h3>
                                    <p>{friend.email}</p>
                                </div>
                                <span className="friend-balance">{balanceWith(balances.get(friend.id) || 0)}</span>
                                <div className="row-actions">
                                    <button type="button" className="is-danger" onClick={() => onRemove(friend)} aria-label={`Elimină din prieteni: ${friend.username}`}>
                                        Elimină
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );
}

export default FriendsView;
