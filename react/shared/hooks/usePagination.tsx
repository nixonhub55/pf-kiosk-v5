import { useMemo, useState } from 'react';

interface UsePaginationOptions<T> {
    data: T[];
    initialPage?: number;
    initialRowsPerPage?: number;
}

export const usePagination = <T,>({ data, initialPage = 1, initialRowsPerPage = 10 }: UsePaginationOptions<T>) => {
    const [activePage, setActivePage] = useState(initialPage);
    const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);

    const totalRows = data.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);

    const currentRows = useMemo(() => {
        const startIndex = (activePage - 1) * rowsPerPage;
        const endIndex = startIndex + rowsPerPage;
        return data.slice(startIndex, endIndex);
    }, [activePage, rowsPerPage, data]);

    const start = totalRows === 0 ? 0 : (activePage - 1) * rowsPerPage + 1;
    const end = Math.min(activePage * rowsPerPage, totalRows);

    return {
        activePage,
        setActivePage,
        rowsPerPage,
        setRowsPerPage,
        totalPages,
        totalRows,
        currentRows,
        start,
        end,
    };
};
