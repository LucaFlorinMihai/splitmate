import React from 'react';
import { formatMoney } from '../format';
import PersonMark from './PersonMark';

/** O sumă tăiată în părți proporționale. segments: [{ key, name, amount, tone }] */
function SplitBar({ segments, label }) {
    return (
        <div className="split">
            <div className="split-line" aria-hidden="true">
                {segments.map((segment) => (
                    <i key={segment.key} data-tone={segment.tone} style={{ flexGrow: Math.max(segment.amount, 0) }} />
                ))}
            </div>
            <ul className="split-people" aria-label={label}>
                {segments.map((segment) => (
                    <li key={segment.key}>
                        <PersonMark name={segment.name} tone={segment.tone} size="s" />
                        <span>{segment.name} <b className="amount">{formatMoney(segment.amount)}</b></span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default SplitBar;
