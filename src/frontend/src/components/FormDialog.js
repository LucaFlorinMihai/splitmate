import React, { useEffect, useId, useRef, useState } from 'react';

/**
 * Fereastră modală cu formular, pe elementul nativ <dialog>: focusul, Escape și fundalul
 * sunt gestionate de browser. onSubmit poate arunca o eroare, care se afișează aici.
 */
function FormDialog({ title, submitLabel, busyLabel, onSubmit, onClose, canSubmit = true, danger = false, wide = false, children }) {
    const dialogRef = useRef(null);
    const titleId = useId();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog.open) dialog.showModal();
        return () => dialog.close();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (busy || !canSubmit) return;
        setBusy(true);
        setError('');
        try {
            await onSubmit();
            onClose();
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="dialog"
            data-wide={wide || undefined}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                if (!busy) onClose();
            }}
        >
            <form onSubmit={handleSubmit} noValidate>
                <h2 id={titleId}>{title}</h2>
                <div className="dialog-body">{children}</div>
                <div className="dialog-error" role="alert">{error}</div>
                <div className="dialog-actions">
                    <button type="button" className="button" onClick={onClose} disabled={busy}>Renunță</button>
                    <button
                        type="submit"
                        className={`button ${danger ? 'button-danger' : 'button-primary'}`}
                        disabled={!canSubmit || busy}
                    >
                        {busy ? (busyLabel || 'Se salvează…') : submitLabel}
                    </button>
                </div>
            </form>
        </dialog>
    );
}

export default FormDialog;
