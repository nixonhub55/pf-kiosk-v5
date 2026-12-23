import { useCallback, useEffect } from 'react';

import { useDashboardMonitoringStore } from '@features/Dashboard/store/monitoring.store';

export const useDashboardMonitoring = () => {
    const { approver, monitoring, totals, fetching, fetched, lastUpdated, fetchMonitoring } =
        useDashboardMonitoringStore();

    useEffect(() => {
        if (!fetched) fetchMonitoring().catch(() => undefined);
    }, [fetched, fetchMonitoring]);

    /** Force-refetches the charts, bypassing the fetched-cache guard. */
    const refresh = useCallback(() => {
        fetchMonitoring(true).catch(() => undefined);
    }, [fetchMonitoring]);

    return {
        approver,
        monitoring,
        totals,
        fetching,
        lastUpdated,
        refresh,
    };
};
