import React, { useState } from 'react';
import { addDebt, createGroup, updateExpense } from '../api';
import FormDialog from '../components/FormDialog';
import { MoneyField, SelectField, Switch, TextField } from '../components/Field';
import { parseAmount } from '../format';

export function ConfirmDialog({ title, text, confirmLabel, danger = true, onConfirm, onClose }) {
    return (
        <FormDialog title={title} submitLabel={confirmLabel} busyLabel="Un moment…" onSubmit={onConfirm} onClose={onClose} danger={danger}>
            <p>{text}</p>
        </FormDialog>
    );
}

export function EditExpenseDialog({ expense, onSaved, onClose }) {
    const [description, setDescription] = useState(expense.description);
    const [amountText, setAmountText] = useState(expense.amount.toFixed(2).replace('.', ','));
    const amount = parseAmount(amountText);

    const handleSubmit = async () => {
        await updateExpense(expense.id, { description: description.trim(), amount });
        await onSaved('Cheltuiala a fost modificată.');
    };

    return (
        <FormDialog title="Modifică cheltuiala" submitLabel="Salvează modificările" onSubmit={handleSubmit} onClose={onClose}
            canSubmit={Boolean(description.trim()) && amount > 0}>
            <TextField label="Pentru ce" maxLength={200} value={description} onChange={(event) => setDescription(event.target.value)} />
            <MoneyField label="Suma" value={amountText} onChange={setAmountText}
                hint="Dacă schimbi suma, se recalculează părțile acelorași participanți." />
        </FormDialog>
    );
}

export function GroupDialog({ onSaved, onClose }) {
    const [name, setName] = useState('');

    const handleSubmit = async () => {
        await createGroup(name.trim());
        await onSaved('Grupul a fost creat. Deschide-l ca să adaugi prieteni.');
    };

    return (
        <FormDialog title="Creează grup" submitLabel="Creează grupul" onSubmit={handleSubmit} onClose={onClose} canSubmit={Boolean(name.trim())}>
            <TextField label="Numele grupului" placeholder="De exemplu: Colocatari" maxLength={100}
                value={name} onChange={(event) => setName(event.target.value)} />
        </FormDialog>
    );
}

export function DebtDialog({ people, me, onSaved, onClose }) {
    const [iOwe, setIOwe] = useState(true);
    const [personId, setPersonId] = useState('');
    const [amountText, setAmountText] = useState('');
    const amount = parseAmount(amountText);

    const handleSubmit = async () => {
        const other = Number(personId);
        await addDebt({ amount, fromUserId: iOwe ? me : other, toUserId: iOwe ? other : me });
        await onSaved('Datoria a fost notată.');
    };

    return (
        <FormDialog title="Notează o datorie" submitLabel="Salvează datoria" onSubmit={handleSubmit} onClose={onClose}
            canSubmit={Boolean(personId) && amount > 0}>
            <Switch legend="Cine are de dat" name="direction" value={iOwe} onChange={setIOwe}
                options={[{ value: true, label: 'Eu' }, { value: false, label: 'Cealaltă persoană' }]} />
            <SelectField label={iOwe ? 'Cui îi dai' : 'Cine îți dă'} value={personId} onChange={(event) => setPersonId(event.target.value)}
                hint={people.length === 0 ? 'Adaugă întâi pe cineva la Prieteni.' : undefined}>
                <option value="">Alege persoana</option>
                {people.map((person) => <option key={person.id} value={person.id}>{person.username}</option>)}
            </SelectField>
            <MoneyField label="Suma" value={amountText} onChange={setAmountText} />
        </FormDialog>
    );
}
