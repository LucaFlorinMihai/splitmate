import React, { useId } from 'react';
import PersonMark from './PersonMark';

/** Etichetă, control și indicație, legate între ele. children primește { id, 'aria-describedby' }. */
export function Field({ label, hint, children }) {
    const id = useId();
    const hintId = hint ? `${id}-hint` : undefined;

    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            {children({ id, 'aria-describedby': hintId })}
            {hint && <p className="hint" id={hintId}>{hint}</p>}
        </div>
    );
}

export function TextField({ label, hint, ...inputProps }) {
    return (
        <Field label={label} hint={hint}>
            {(field) => <input className="input" type="text" {...inputProps} {...field} />}
        </Field>
    );
}

export function MoneyField({ label, hint, value, onChange, ...inputProps }) {
    return (
        <Field label={label} hint={hint}>
            {(field) => (
                <span className="money-input">
                    <input
                        className="input"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0,00"
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                        {...inputProps}
                        {...field}
                    />
                    <span aria-hidden="true">lei</span>
                </span>
            )}
        </Field>
    );
}

export function SelectField({ label, hint, children, ...selectProps }) {
    return (
        <Field label={label} hint={hint}>
            {(field) => <select className="input" {...selectProps} {...field}>{children}</select>}
        </Field>
    );
}

export function Checkbox({ label, ...inputProps }) {
    return (
        <label className="checkbox">
            <input type="checkbox" {...inputProps} />
            {label}
        </label>
    );
}

/** Alegere între câteva variante scurte. options: [{ value, label }] */
export function Switch({ legend, name, options, value, onChange }) {
    return (
        <fieldset>
            <legend>{legend}</legend>
            <div className="switch">
                {options.map((option) => (
                    <label key={String(option.value)}>
                        <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
                        {option.label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/** Bife pentru „cine participă”. people: [{ id, name, tone }], selected: id-uri. */
export function PeoplePicker({ legend, people, selected, onChange, hideLegend = false }) {
    const toggle = (id) => onChange(
        selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]
    );

    return (
        <fieldset className="people-picker">
            <legend className={hideLegend ? 'visually-hidden' : undefined}>{legend}</legend>
            <div className="people-picker-options">
                {people.map((person) => (
                    <label className="person-toggle" data-tone={person.tone} key={person.id}>
                        <input type="checkbox" checked={selected.includes(person.id)} onChange={() => toggle(person.id)} />
                        <PersonMark name={person.name} tone={person.tone} size="s" />
                        <span>{person.name}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
