import React from 'react';

const initials = (name) => (name === 'Tu' ? name : (name || '?').charAt(0).toUpperCase());

function PersonMark({ name, tone, size = 'm' }) {
    return <span className="mark" data-tone={tone} data-size={size} aria-hidden="true">{initials(name)}</span>;
}

/** Mai mulți oameni, suprapuși. people: [{ id, name, tone, detail }] */
export function PersonStack({ people, label, max = 5 }) {
    const visible = people.length > max ? people.slice(0, max - 1) : people;
    const hidden = people.length - visible.length;
    const text = `${label}: ${people.map((p) => p.detail || p.name).join(', ')}`;

    return (
        <span className="stack" role="img" aria-label={text} title={text}>
            {visible.map((person) => <PersonMark key={person.id} name={person.name} tone={person.tone} size="s" />)}
            {hidden > 0 && <span className="stack-more">+{hidden}</span>}
        </span>
    );
}

export default PersonMark;
