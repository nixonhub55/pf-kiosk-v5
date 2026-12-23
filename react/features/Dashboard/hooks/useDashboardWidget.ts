import { useCallback, useEffect, useRef, useState } from 'react';

type WidgetFetchResult<T> = {
    visible: boolean;
    rows: T[];
    [key: string]: unknown;
};

/**
 * Loads one Blade dashboard widget's rows. `visible` comes from the API's
 * customization gate: null while the first load is in flight, false when
 * the widget is hidden (components render nothing in both cases).
 * `refresh` force-refetches, bypassing any caching.
 */
export const useDashboardWidget = <T>(fetchFn: () => Promise<WidgetFetchResult<T>>, resetKey: unknown[] = []) => {
    const [rows, setRows] = useState<T[]>([]);
    const [data, setData] = useState<WidgetFetchResult<T> | null>(null);
    const [visible, setVisible] = useState<boolean | null>(null);
    const [fetching, setFetching] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<number | null>(null);

    const fetchRef = useRef(fetchFn);
    fetchRef.current = fetchFn;

    const load = useCallback(async () => {
        setFetching(true);

        try {
            const result = await fetchRef.current();
            setVisible(Boolean(result?.visible));
            setRows(result?.rows ?? []);
            setData(result ?? null);
            setLastUpdated(Date.now());
        } catch {
            setVisible(false);
        } finally {
            setFetching(false);
        }
    }, []);

    const resetSignal = JSON.stringify(resetKey);

    useEffect(() => {
        load().catch(() => undefined);
    }, [load, resetSignal]);

    return { rows, data, visible, fetching, lastUpdated, refresh: load };
};
