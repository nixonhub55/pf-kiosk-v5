import { useMemo, useState } from 'react';

export const useSearch = <T extends Record<string, any>>(data: T[]) => {
    const [search, setSearch] = useState('');

    const filteredData = useMemo(() => {
        if (!search) return data;

        return data.filter((item) =>
            Object.values(item).some((val) => String(val).toLowerCase().includes(search.toLowerCase()))
        );
    }, [search, data]);

    return { search, setSearch, filteredData };
};
