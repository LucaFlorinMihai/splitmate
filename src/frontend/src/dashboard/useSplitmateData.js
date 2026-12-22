import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    getDebtHistory, getDebts, getDebtSummary, getExpenses, getFriends, getGroups, getUsers,
} from '../api';

const OTHER_TONES = 5;

async function fetchAll() {
    const [users, friends, groups, expenses, debts, history, summary] = await Promise.all([
        getUsers(), getFriends(), getGroups(), getExpenses(), getDebts(), getDebtHistory(), getDebtSummary(),
    ]);
    return { users, friends, groups, expenses, debts, history, summary };
}

/**
 * Datele aplicației, încărcate împreună ca totalurile și listele să fie mereu din același moment.
 * status: "loading" (prima încărcare), "ready" sau "error".
 */
export function useSplitmateData(userId) {
    const [state, setState] = useState({ status: 'loading', data: null, error: '' });
    const latestRequest = useRef(0);

    const reload = useCallback(async () => {
        const requestId = ++latestRequest.current;
        try {
            const data = await fetchAll();
            if (requestId === latestRequest.current) setState({ status: 'ready', data, error: '' });
        } catch (err) {
            if (requestId === latestRequest.current) {
                setState((previous) => ({ ...previous, status: 'error', error: err.message }));
            }
        }
    }, []);

    useEffect(() => {
        reload();
        return () => { latestRequest.current += 1; };
    }, [reload]);

    // Fiecare persoană își păstrează culoarea în toată aplicația. Utilizatorul curent are mereu tonul 0.
    const people = useMemo(() => {
        const users = [...(state.data?.users || [])].sort((a, b) => a.id - b.id);
        const map = new Map();
        let others = 0;
        users.forEach((user) => {
            const isMe = user.id === userId;
            map.set(user.id, {
                id: user.id,
                name: isMe ? 'Tu' : user.username,
                email: user.email,
                tone: isMe ? 0 : 1 + (others++ % OTHER_TONES),
            });
        });
        return map;
    }, [state.data, userId]);

    const personOf = useCallback(
        (id) => people.get(id) || { id, name: 'Necunoscut', email: '', tone: 5 },
        [people]
    );

    return { ...state, reload, personOf };
}
