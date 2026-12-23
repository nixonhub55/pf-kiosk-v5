import type { AuthorityToDeductRow } from './types';

export const formatPeso = (value?: string | number | null): string => {
    const amount = Number(value ?? 0);

    if (!Number.isFinite(amount)) return String(value ?? '');

    return `Php ${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

export const formatDate = (value?: string | null): string => (value ? String(value).slice(0, 10) : '');

export const employeeName = (row?: AuthorityToDeductRow | null): string => {
    if (!row) return '';

    const given = [row.firstName, row.middleName].filter(Boolean).join(' ');

    return row.lastName ? `${row.lastName}, ${given}` : given;
};

export const coverPeriod = (row: AuthorityToDeductRow): string =>
    [formatDate(row.effectiveDate), formatDate(row.lastDateofDeduction)].filter(Boolean).join(' - ');

// isAcknowledge stays null until the employee acts; '1' / '0' are decided.
export const isUnacknowledged = (row?: AuthorityToDeductRow | null): boolean =>
    !!row && (row.isAcknowledge === null || row.isAcknowledge === undefined || row.isAcknowledge === '');
