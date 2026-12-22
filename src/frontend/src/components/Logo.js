import React from 'react';

/** O monedă tăiată în două părți. */
function Logo() {
    return (
        <span className="logo">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
                <path className="logo-a" d="M19.6 3.200A13 13 0 1 0 8.200 26.200Z" />
                <path className="logo-b" d="M23.800 5.800A13 13 0 0 1 12.400 28.800Z" />
            </svg>
            SplitMate
        </span>
    );
}

export default Logo;
