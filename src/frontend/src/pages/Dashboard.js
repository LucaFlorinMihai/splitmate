import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api';
import { clearSession, getSession } from '../session';
import { formatMoney } from '../format';
import { usePageTitle } from '../usePageTitle';
import AppHeader, { SECTIONS } from '../components/AppHeader';
import { useSplitmateData } from '../dashboard/useSplitmateData';
import { Plus } from '@phosphor-icons/react';
import BalanceSummary from '../dashboard/BalanceSummary';
import ExpensesView from '../dashboard/ExpensesView';
import GroupsView from '../dashboard/GroupsView';
import DebtsView from '../dashboard/DebtsView';
import FriendsView from '../dashboard/FriendsView';
import HistoryView from '../dashboard/HistoryView';
import ExpenseDialog from '../dashboard/ExpenseDialog';
import { ConfirmDialog, DebtDialog, EditExpenseDialog, GroupDialog } from '../dashboard/dialogs';
import './Dashboard.css';

const TOAST_MS = 5000;

function useToast() {
    const [toast, setToast] = useState({ text: '', isError: false });
    const timer = useRef();

    const showToast = useCallback((text, isError = false) => {
        clearTimeout(timer.current);
        setToast({ text, isError });
        timer.current = setTimeout(() => setToast({ text: '', isError: false }), TOAST_MS);
    }, []);

    useEffect(() => () => clearTimeout(timer.current), []);
    return [toast, showToast];
}

function LoadingRows() {
    return (
        <div className="skeleton" role="status">
            <span className="visually-hidden">Se încarcă datele</span>
            <div className="skeleton-headline" />
            <div className="skeleton-bar" />
            {[1, 2, 3, 4].map((row) => <div className="skeleton-row" key={row} />)}
        </div>
    );
}

function Dashboard() {
    const { section: slug } = useParams();
    const navigate = useNavigate();
    const [session] = useState(getSession);
    const me = session.id;
    const { status, data, error, reload, personOf } = useSplitmateData(me);
    const [toast, showToast] = useToast();
    const [dialog, setDialog] = useState(null);
    const headingRef = useRef(null);

    const section = SECTIONS.find((s) => s.slug === slug);
    usePageTitle(section?.title);

    // Contul a fost șters din baza de date, dar browserul are încă sesiunea lui.
    const accountMissing = data && !data.users.some((user) => user.id === me);
    useEffect(() => {
        if (accountMissing) {
            clearSession();
            navigate('/login', { replace: true, state: { expired: true } });
        }
    }, [accountMissing, navigate]);

    // După o ștergere, butonul care avea focusul dispare. Focusul se mută pe titlu, nu se pierde.
    useEffect(() => {
        if (!dialog && document.activeElement === document.body) headingRef.current?.focus({ preventScroll: true });
    }, [data, dialog]);

    if (!section) return <Navigate to="/dashboard/cheltuieli" replace />;

    const closeDialog = () => setDialog(null);
    const handleSaved = async (message) => {
        await reload();
        showToast(message);
    };

    /** Rulează o acțiune fără dialog. Întoarce true dacă a reușit. */
    const run = async (action, message) => {
        try {
            await action();
            await handleSaved(message);
            return true;
        } catch (err) {
            showToast(err.message, true);
            return false;
        }
    };

    const confirm = ({ action, message, ...texts }) => setDialog({
        type: 'confirm',
        ...texts,
        onConfirm: async () => {
            await action();
            await handleSaved(message);
        },
    });

    const openExpense = (groupId = 0) => setDialog({ type: 'expense', groupId });

    const confirmDeleteExpense = (expense) => confirm({
        title: 'Ștergi cheltuiala?',
        text: `„${expense.description}”, ${formatMoney(expense.amount)}. Se șterg și datoriile create din ea.`,
        confirmLabel: 'Șterge cheltuiala',
        action: () => api.deleteExpense(expense.id),
        message: 'Cheltuiala a fost ștearsă.',
    });

    const groupActions = {
        addExpense: openExpense,
        createGroup: () => setDialog({ type: 'group' }),
        editExpense: (expense) => setDialog({ type: 'edit', expense }),
        deleteExpense: confirmDeleteExpense,
        addMember: (group, userId) => run(() => api.addGroupMember(group.id, userId), `Persoana a fost adăugată în ${group.groupName}.`),
        removeMember: (group, person) => confirm({
            title: person.id === me ? 'Ieși din grup?' : 'Scoți persoana din grup?',
            text: person.id === me
                ? `Nu vei mai vedea cheltuielile din ${group.groupName} la care nu ai o parte.`
                : `${person.name} nu va mai vedea grupul ${group.groupName}. Cheltuielile vechi rămân.`,
            confirmLabel: person.id === me ? 'Ieși din grup' : 'Scoate din grup',
            action: () => api.removeGroupMember(group.id, person.id),
            message: person.id === me ? 'Ai ieșit din grup.' : 'Persoana a fost scoasă din grup.',
        }),
        deleteGroup: (group) => confirm({
            title: 'Ștergi grupul?',
            text: `Se șterg definitiv „${group.groupName}”, cheltuielile lui și istoricul lor, pentru toți membrii.`,
            confirmLabel: 'Șterge grupul',
            action: () => api.deleteGroup(group.id),
            message: 'Grupul a fost șters.',
        }),
    };

    const confirmSettle = (person, balance) => confirm({
        title: `Achiți tot cu ${person.name}?`,
        text: balance === 0
            ? 'Datoriile voastre se anulează reciproc. Toate se mută în istoric.'
            : `${balance > 0 ? 'Confirmi că ai primit' : 'Confirmi că ai dat'} ${formatMoney(Math.abs(balance))}. Toate datoriile dintre voi se mută în istoric.`,
        confirmLabel: 'Achită tot',
        danger: false,
        action: () => api.settleWith(person.id),
        message: 'Datoriile au fost achitate.',
    });

    const confirmDeleteDebt = (debt) => confirm({
        title: 'Ștergi datoria?',
        text: `${formatMoney(debt.amount)}. Dacă a fost plătită, marcheaz-o ca achitată, ca să rămână în istoric.`,
        confirmLabel: 'Șterge datoria',
        action: () => api.deleteDebt(debt.id),
        message: 'Datoria a fost ștearsă.',
    });

    const confirmRemoveFriend = (friend) => confirm({
        title: 'Elimini prietenul?',
        text: `${friend.username} rămâne în grupurile comune, iar datoriile dintre voi nu se schimbă.`,
        confirmLabel: 'Elimină',
        action: () => api.removeFriend(friend.id),
        message: 'Prietenul a fost eliminat.',
    });

    const sectionAction = {
        cheltuieli: { label: 'Adaugă cheltuială', onClick: () => openExpense() },
        grupuri: { label: 'Creează grup', onClick: groupActions.createGroup },
        datorii: { label: 'Notează o datorie', onClick: () => setDialog({ type: 'debt' }) },
    }[section.slug];

    const isReady = data && !accountMissing;

    return (
        <div className="app">
            <AppHeader username={session.username} balance={data?.summary.balance} />
            <main className="app-main">
                {!isReady && status !== 'error' && <LoadingRows />}

                {status === 'error' && (
                    <div className="load-error" role="alert">
                        <p>{error}</p>
                        <button type="button" className="button" onClick={reload}>Încearcă din nou</button>
                    </div>
                )}

                {isReady && (
                    <>
                        {section.slug === 'cheltuieli' && (
                            <BalanceSummary summary={data.summary} personOf={personOf}>
                                {data.summary.people.length > 0 && (
                                    <Link className="button button-ghost" to="/dashboard/datorii">Vezi datoriile</Link>
                                )}
                            </BalanceSummary>
                        )}
                        <div className="section-head">
                            <h1 ref={headingRef} tabIndex={-1}>{section.title}</h1>
                            {sectionAction && (
                                <button type="button" className="button button-primary" onClick={sectionAction.onClick}>
                                    <Plus size={18} weight="bold" aria-hidden="true" /> {sectionAction.label}
                                </button>
                            )}
                        </div>
                        {section.slug === 'cheltuieli' && (
                            <ExpensesView data={data} me={me} personOf={personOf} onAdd={() => openExpense()}
                                onEdit={groupActions.editExpense} onDelete={confirmDeleteExpense} />
                        )}
                        {section.slug === 'grupuri' && (
                            <GroupsView data={data} me={me} personOf={personOf} actions={groupActions} />
                        )}
                        {section.slug === 'datorii' && (
                            <DebtsView data={data} me={me} personOf={personOf}
                                onAdd={() => setDialog({ type: 'debt' })}
                                onPaid={(debt) => run(() => api.setDebtPaid(debt.id, true), 'Datoria a fost achitată. O găsești în istoric.')}
                                onSettle={confirmSettle} onDelete={confirmDeleteDebt} />
                        )}
                        {section.slug === 'prieteni' && (
                            <FriendsView data={data} personOf={personOf} onRemove={confirmRemoveFriend}
                                onAdd={(email) => run(() => api.addFriend(email), 'Prietenul a fost adăugat.')} />
                        )}
                        {section.slug === 'istoric' && (
                            <HistoryView data={data} me={me} personOf={personOf}
                                onUndo={(debt) => run(() => api.setDebtPaid(debt.id, false), 'Achitarea a fost anulată.')} />
                        )}
                    </>
                )}
            </main>

            {dialog?.type === 'expense' && (
                <ExpenseDialog groups={data.groups} me={me} personOf={personOf} initialGroupId={dialog.groupId}
                    onSaved={handleSaved} onClose={closeDialog} />
            )}
            {dialog?.type === 'edit' && <EditExpenseDialog expense={dialog.expense} onSaved={handleSaved} onClose={closeDialog} />}
            {dialog?.type === 'group' && <GroupDialog onSaved={handleSaved} onClose={closeDialog} />}
            {dialog?.type === 'debt' && (
                <DebtDialog people={data.users.filter((user) => user.id !== me)} me={me} onSaved={handleSaved} onClose={closeDialog} />
            )}
            {dialog?.type === 'confirm' && <ConfirmDialog {...dialog} onClose={closeDialog} />}

            <div className="toast" role="status" data-error={toast.isError || undefined}>{toast.text}</div>
        </div>
    );
}

export default Dashboard;
