import { useEffect } from 'react';

export function usePageTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} | SplitMate` : 'SplitMate: împarte cheltuielile cu prietenii';
    }, [title]);
}
