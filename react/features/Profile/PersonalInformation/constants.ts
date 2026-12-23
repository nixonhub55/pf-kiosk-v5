export const STATUS_OPTIONS = [
    { value: 'In Used', label: 'In Used' },
    { value: 'Returned', label: 'Returned' },
    { value: 'Damaged', label: 'Damaged' },
    { value: 'Replaced', label: 'Replaced' },
    { value: 'Lost', label: 'Lost' },
];

export const STATUS_LABELS: Record<string, { label: string; color: string }> = {
    'In Used': { label: 'In Used', color: 'blue' },
    Returned: { label: 'Returned', color: 'green' },
    Damaged: { label: 'Damaged', color: 'orange' },
    Replaced: { label: 'Replaced', color: 'violet' },
    Lost: { label: 'Lost', color: 'red' },
};
