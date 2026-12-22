import React, { useEffect, useRef, useState } from 'react';
import { addExpense, addItemizedReceipt, scanReceipt } from '../api';
import { Camera } from '@phosphor-icons/react';
import FormDialog from '../components/FormDialog';
import SplitBar from '../components/SplitBar';
import { MoneyField, PeoplePicker, SelectField, Switch, TextField } from '../components/Field';
import { formatMoney, parseAmount, splitEqually, sumOf, todayInputValue } from '../format';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = '.jpg,.jpeg,.png,.bmp,.tif,.tiff';

let nextItemKey = 1;
const newItem = (description, amount, consumers) => ({ key: nextItemKey++, description, amount, consumers });
const toInput = (amount) => (amount > 0 ? amount.toFixed(2).replace('.', ',') : '');

/** Câte lei revin fiecăruia, adunând toate produsele. */
function sharesOfItems(items) {
    const totals = new Map();
    items.forEach((item) => {
        splitEqually(parseAmount(item.amount), item.consumers).forEach((amount, id) => {
            totals.set(id, sumOf([totals.get(id) || 0, amount], (value) => value));
        });
    });
    return totals;
}

function ReceiptScanner({ scan, onFile }) {
    const inputRef = useRef(null);
    const [previewUrl, setPreviewUrl] = useState('');

    useEffect(() => {
        if (!scan.file) return undefined;
        const url = URL.createObjectURL(scan.file);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [scan.file]);

    return (
        <div className="scanner">
            <input ref={inputRef} type="file" accept={IMAGE_TYPES} className="visually-hidden" tabIndex={-1} aria-label="Poza bonului"
                onChange={(event) => {
                    const file = event.target.files[0];
                    event.target.value = '';
                    if (file) onFile(file);
                }} />
            {/* TIFF nu poate fi afișat de browser: imaginea se ascunde dacă nu se încarcă. */}
            {previewUrl && <img src={previewUrl} alt="Bonul ales" onError={(event) => { event.target.hidden = true; }} />}
            {!previewUrl && <span className="category"><Camera size={26} weight="duotone" aria-hidden="true" /></span>}
            <div>
                <button type="button" className="button" onClick={() => inputRef.current.click()} disabled={scan.busy}>
                    {scan.busy ? 'Se citește bonul…' : scan.file ? 'Alege altă poză' : 'Citește de pe bon'}
                </button>
                <p className="hint" role="status">{scan.message || 'JPG, PNG, BMP sau TIFF, cel mult 10 MB.'}</p>
                {scan.rawText && (
                    <details>
                        <summary>Textul citit de pe bon</summary>
                        <pre>{scan.rawText}</pre>
                    </details>
                )}
            </div>
        </div>
    );
}

function ReceiptItems({ items, people, onChange }) {
    const update = (key, changes) => onChange(items.map((item) => (item.key === key ? { ...item, ...changes } : item)));

    return (
        <div className="receipt-items">
            {items.map((item, index) => (
                <fieldset key={item.key} className="receipt-item">
                    <legend className="visually-hidden">Produsul {index + 1}</legend>
                    <input className="input" type="text" aria-label="Produs" placeholder="Produs" maxLength={200} value={item.description}
                        onChange={(event) => update(item.key, { description: event.target.value })} />
                    <input className="input amount" type="text" inputMode="decimal" aria-label="Suma în lei" placeholder="0,00" value={item.amount}
                        onChange={(event) => update(item.key, { amount: event.target.value })} />
                    <button type="button" className="link-danger" aria-label={`Scoate ${item.description || 'produsul'}`}
                        onClick={() => onChange(items.filter((other) => other.key !== item.key))}>
                        Scoate
                    </button>
                    <PeoplePicker legend={`Cine a consumat ${item.description || 'produsul'}`} hideLegend people={people}
                        selected={item.consumers} onChange={(consumers) => update(item.key, { consumers })} />
                </fieldset>
            ))}
            <button type="button" className="button" onClick={() => onChange([...items, newItem('', '', people.map((p) => p.id))])}>
                Adaugă produs
            </button>
        </div>
    );
}

function ExpenseDialog({ groups, me, personOf, initialGroupId = 0, onSaved, onClose }) {
    const [description, setDescription] = useState('');
    const [amountText, setAmountText] = useState('');
    const [date, setDate] = useState(todayInputValue);
    const [groupId, setGroupId] = useState(initialGroupId);
    const membersOf = (id) => (groups.find((g) => g.id === id)?.members || []).map((m) => personOf(m.id));
    const [payerId, setPayerId] = useState(me);
    const [participants, setParticipants] = useState(() => membersOf(initialGroupId).map((p) => p.id));
    const [byItems, setByItems] = useState(false);
    const [items, setItems] = useState([]);
    const [scan, setScan] = useState({ busy: false, file: null, message: '', rawText: '', total: 0 });

    const members = membersOf(groupId);
    const itemized = groupId > 0 && byItems;
    const amount = itemized ? sumOf(items, (item) => parseAmount(item.amount)) : parseAmount(amountText);
    const shares = itemized ? sharesOfItems(items) : splitEqually(amount, participants);
    const segments = members
        .filter((person) => shares.get(person.id) > 0)
        .map((person) => ({ key: person.id, name: person.name, tone: person.tone, amount: shares.get(person.id) }));

    const itemsComplete = items.length > 0
        && items.every((item) => item.description.trim() && parseAmount(item.amount) > 0 && item.consumers.length > 0);
    const canSubmit = !scan.busy && Boolean(date)
        && (itemized ? itemsComplete : description.trim() && amount > 0 && (groupId === 0 || participants.length > 0));

    const changeGroup = (id) => {
        const memberIds = membersOf(id).map((p) => p.id);
        setGroupId(id);
        setPayerId(me);
        setParticipants(memberIds);
        setItems(items.map((item) => ({ ...item, consumers: memberIds })));
        // Produsele citite de pe bon devin utile abia când există oameni între care să fie împărțite.
        if (id > 0 && items.length > 0) setByItems(true);
    };

    const changeMode = (toItems) => {
        setByItems(toItems);
        if (toItems && items.length === 0) setItems([newItem('', '', members.map((p) => p.id))]);
    };

    const handleFile = async (file) => {
        if (file.size > MAX_IMAGE_BYTES) {
            setScan({ busy: false, file: null, message: 'Poza are peste 10 MB. Alege una mai mică.', rawText: '', total: 0 });
            return;
        }

        setScan({ busy: true, file, message: '', rawText: '', total: 0 });
        try {
            const result = await scanReceipt(file);
            const memberIds = members.map((p) => p.id);
            const found = result.items.map((item) => newItem(item.description, toInput(item.amount), memberIds));
            setItems(found);
            setByItems(found.length > 0 && groupId > 0);
            if (result.totalAmount > 0) setAmountText(toInput(result.totalAmount));
            setDescription((current) => current || 'Cumpărături');
            setScan({
                busy: false, file, rawText: result.rawText, total: result.totalAmount,
                message: result.totalAmount > 0
                    ? `Total citit: ${formatMoney(result.totalAmount)}. Verifică înainte să salvezi.`
                    : 'Nu am găsit totalul pe bon. Scrie suma mai jos.',
            });
        } catch (err) {
            setScan({ busy: false, file, message: err.message, rawText: '', total: 0 });
        }
    };

    const handleSubmit = async () => {
        // Ora 12 UTC: ziua rămâne aceeași în orice fus orar din Europa.
        const common = { groupId, payerId: groupId > 0 ? payerId : me, date: `${date}T12:00:00Z` };
        if (itemized) {
            await addItemizedReceipt({
                ...common,
                items: items.map((item) => ({
                    description: item.description.trim(), amount: parseAmount(item.amount), consumerUserIds: item.consumers,
                })),
            });
        } else {
            await addExpense({
                ...common, description: description.trim(), amount, participantUserIds: groupId > 0 ? participants : null,
            });
        }
        await onSaved(itemized ? 'Bonul a fost salvat.' : 'Cheltuiala a fost salvată.');
    };

    const difference = itemized && scan.total > 0 ? Math.round((scan.total - amount) * 100) / 100 : 0;

    return (
        <FormDialog title="Adaugă cheltuială" submitLabel={itemized ? 'Salvează bonul' : 'Salvează cheltuiala'}
            onSubmit={handleSubmit} onClose={onClose} canSubmit={Boolean(canSubmit)} wide>
            <ReceiptScanner scan={scan} onFile={handleFile} />

            {!itemized && (
                <div className="field-row">
                    <TextField label="Pentru ce" placeholder="De exemplu: cină, benzină" maxLength={200}
                        value={description} onChange={(event) => setDescription(event.target.value)} />
                    <MoneyField label="Suma" value={amountText} onChange={setAmountText} />
                </div>
            )}

            <div className="field-row">
                <SelectField label="Grup" value={groupId} onChange={(event) => changeGroup(Number(event.target.value))}
                    hint={groups.length === 0 ? 'Creează un grup ca să poți împărți cheltuiala.' : undefined}>
                    <option value={0}>Fără grup, doar pentru mine</option>
                    {groups.map((group) => <option key={group.id} value={group.id}>{group.groupName}</option>)}
                </SelectField>
                <TextField label="Data" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>

            {groupId > 0 && (
                <>
                    <SelectField label="Cine a plătit" value={payerId} onChange={(event) => setPayerId(Number(event.target.value))}>
                        {members.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                    </SelectField>

                    <Switch legend="Cum se împarte" name="mode" value={byItems} onChange={changeMode}
                        options={[{ value: false, label: 'Egal' }, { value: true, label: 'Pe produse' }]} />

                    {itemized
                        ? <ReceiptItems items={items} people={members} onChange={setItems} />
                        : <PeoplePicker legend="Cine participă" people={members} selected={participants} onChange={setParticipants} />}

                    {difference !== 0 && (
                        <p className="notice">
                            Produsele adună {formatMoney(amount)}, dar pe bon scrie {formatMoney(scan.total)}.
                            {difference > 0 ? ` Lipsesc ${formatMoney(difference)}.` : ` Sunt ${formatMoney(-difference)} în plus.`}
                        </p>
                    )}

                    <div className="preview">
                        {segments.length > 0
                            ? <SplitBar segments={segments} label="Cât revine fiecăruia" />
                            : <p className="hint">Aici vezi cât revine fiecăruia, după ce scrii suma.</p>}
                    </div>
                </>
            )}
        </FormDialog>
    );
}

export default ExpenseDialog;
