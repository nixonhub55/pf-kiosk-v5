import { useCallback, useEffect } from 'react';

import { useDashboardCardsStore } from '@features/Dashboard/store/cards.store';

export const useDashboardCards = () => {
    const { applications, approvals, approver, fetching, fetched, lastUpdated, fetchCards } = useDashboardCardsStore();

    useEffect(() => {
        if (!fetched) fetchCards().catch(() => undefined);
    }, [fetched, fetchCards]);

    /** Force-refetches the counts, bypassing the fetched-cache guard. */
    const refresh = useCallback(() => {
        fetchCards(true).catch(() => undefined);
    }, [fetchCards]);

    return {
        applications,
        approvals,
        approver,
        fetching,
        lastUpdated,
        refresh,
    };
};
