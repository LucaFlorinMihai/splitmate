import React from 'react';
import { EmptyPlate } from '../table/dishes';

function EmptyState({ title, children, action }) {
    return (
        <div className="empty">
            <div className="empty-plate" aria-hidden="true"><EmptyPlate /></div>
            <h2>{title}</h2>
            <p>{children}</p>
            {action}
        </div>
    );
}

export default EmptyState;
