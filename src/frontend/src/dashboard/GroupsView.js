import React, { useState } from 'react';
import { CaretDown, House, Mountains, PlusCircle, UsersThree, Waves, Wine } from '@phosphor-icons/react';
import PersonMark, { PersonStack } from '../components/PersonMark';
import SplitBar from '../components/SplitBar';
import { formatMoney, plural, sumOf } from '../format';
import EmptyState from './EmptyState';
import { ExpenseRow } from './ExpensesView';

const MEMBERS = ['membru', 'membri', 'de membri'];
const EXPENSES = ['cheltuială', 'cheltuieli', 'de cheltuieli'];
const RECENT = 5;
const CLOTHS = 5;

const ICONS = [
    { Icon: Mountains, words: /munte|cabană|cabana|sinaia|brașov|brasov|busteni|bușteni|schi/i },
    { Icon: Waves, words: /mare|vamă|vama|plajă|plaja|costinești|grecia/i },
    { Icon: House, words: /apartament|casă|casa|chirie|colocatari|cămin|camin/i },
    { Icon: Wine, words: /vineri|seara|seară|bere|party|petrecere|ieșiri/i },
];
const iconOf = (name) => ICONS.find(({ words }) => words.test(name))?.Icon || UsersThree;

function paidByMember(expenses, members, personOf) {
    return members
        .map((member) => ({
            key: member.id,
            name: personOf(member.id).name,
            tone: personOf(member.id).tone,
            amount: sumOf(expenses.filter((e) => e.payerId === member.id), (e) => e.amount),
        }))
        .filter((segment) => segment.amount > 0);
}

function Group({ group, expenses, friends, me, personOf, isOpen, onToggle, actions }) {
    const [newMemberId, setNewMemberId] = useState('');
    const [showAll, setShowAll] = useState(false);
    const total = sumOf(expenses, (e) => e.amount);
    const memberIds = new Set(group.members.map((m) => m.id));
    const candidates = friends.filter((friend) => !memberIds.has(friend.id));
    const bodyId = `group-${group.id}`;
    const Icon = iconOf(group.groupName);

    const addMember = async (event) => {
        event.preventDefault();
        if (await actions.addMember(group, Number(newMemberId))) setNewMemberId('');
    };

    return (
        <li className="group" data-open={isOpen || undefined}>
            <h2>
                <button type="button" className="group-toggle" aria-expanded={isOpen} aria-controls={bodyId} onClick={onToggle}>
                    <span className="group-cloth" data-cloth={group.id % CLOTHS}><span><Icon size={26} weight="duotone" aria-hidden="true" /></span></span>
                    <span className="group-title">{group.groupName}</span>
                    <span className="group-meta">
                        {plural(group.members.length, MEMBERS)}, {plural(expenses.length, EXPENSES)}
                    </span>
                    <PersonStack people={group.members.map((member) => personOf(member.id))} label="Membri" />
                    <span className="amount">{formatMoney(total)}</span>
                    <CaretDown className="group-caret" size={20} weight="bold" aria-hidden="true" />
                </button>
            </h2>

            {isOpen && (
                <div className="group-body" id={bodyId}>
                    {total > 0 && (
                        <div>
                            <h3>Cine a plătit până acum</h3>
                            <SplitBar segments={paidByMember(expenses, group.members, personOf)} label="Cine a plătit" />
                        </div>
                    )}

                    <div>
                        <h3>Membri</h3>
                        <ul className="members">
                            {group.members.map((member) => {
                                const person = personOf(member.id);
                                return (
                                    <li key={member.id}>
                                        <PersonMark name={person.name} tone={person.tone} />
                                        <span>{person.name}</span>
                                        {group.members.length > 1 && (
                                            <button type="button" className="link-danger"
                                                onClick={() => actions.removeMember(group, person)}
                                                aria-label={member.id === me ? `Ieși din ${group.groupName}` : `Scoate din grup: ${person.name}`}>
                                                {member.id === me ? 'Ieși din grup' : 'Scoate'}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                        {candidates.length > 0 ? (
                            <form className="inline-form" onSubmit={addMember}>
                                <select className="input" aria-label={`Adaugă un prieten în ${group.groupName}`}
                                    value={newMemberId} onChange={(event) => setNewMemberId(event.target.value)}>
                                    <option value="">Alege un prieten</option>
                                    {candidates.map((friend) => <option key={friend.id} value={friend.id}>{friend.username}</option>)}
                                </select>
                                <button type="submit" className="button" disabled={!newMemberId}>Adaugă în grup</button>
                            </form>
                        ) : (
                            <p className="hint">Toți prietenii tăi sunt deja aici. Pentru alții, adaugă-i întâi la Prieteni.</p>
                        )}
                    </div>

                    <div>
                        <h3>Cheltuieli</h3>
                        {expenses.length === 0 && <p className="hint">Nicio cheltuială în acest grup.</p>}
                        <ul className="rows">
                            {(showAll ? expenses : expenses.slice(0, RECENT)).map((expense) => (
                                <ExpenseRow key={expense.id} expense={expense} me={me} personOf={personOf}
                                    onEdit={actions.editExpense} onDelete={actions.deleteExpense} />
                            ))}
                        </ul>
                        {expenses.length > RECENT && !showAll && (
                            <button type="button" className="button" onClick={() => setShowAll(true)}>
                                Arată toate cele {expenses.length}
                            </button>
                        )}
                    </div>

                    <div className="group-actions">
                        <button type="button" className="button button-primary" onClick={() => actions.addExpense(group.id)}>
                            <PlusCircle size={20} weight="bold" aria-hidden="true" /> Adaugă cheltuială în grup
                        </button>
                        <button type="button" className="button button-quiet-danger" onClick={() => actions.deleteGroup(group)}>
                            Șterge grupul
                        </button>
                    </div>
                </div>
            )}
        </li>
    );
}

function GroupsView({ data, me, personOf, actions }) {
    const [openId, setOpenId] = useState(null);

    if (data.groups.length === 0) {
        return (
            <EmptyState
                title="Niciun grup încă"
                action={<button type="button" className="button button-primary" onClick={actions.createGroup}>Creează grup</button>}
            >
                Fă un grup pentru apartament, vacanță sau ieșirile de vineri. Cheltuielile din el se împart între membri.
            </EmptyState>
        );
    }

    return (
        <ul className="groups">
            {data.groups.map((group) => (
                <Group
                    key={group.id}
                    group={group}
                    expenses={data.expenses.filter((expense) => expense.groupId === group.id)}
                    friends={data.friends}
                    me={me}
                    personOf={personOf}
                    isOpen={openId === group.id}
                    onToggle={() => setOpenId(openId === group.id ? null : group.id)}
                    actions={actions}
                />
            ))}
        </ul>
    );
}

export default GroupsView;
