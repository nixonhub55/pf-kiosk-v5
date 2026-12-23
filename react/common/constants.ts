import type { ToastPosition } from 'react-hot-toast';

export const API_URL = import.meta.env.VITE_API_URL;

export const MOCK_ADMIN_ACCOUNT = {
    username: 'ftsi2',
    password: '1234',
};

export const PAGE_SIZES = [5, 10, 20, 50];

export const THEME_COLORS: { color: string; label: string }[] = [
    { color: 'ogis', label: 'Ocean' },
    { color: 'fasttrack', label: 'Fresh' },
    { color: 'payfactor', label: 'Safe' },
    { color: 'ogisRed', label: 'Rose' },
    { color: 'navyCorporate', label: 'Navy' },
    { color: 'tintCorporate', label: 'Tint' },
    { color: 'blueCorporate', label: 'Blue' },
    { color: 'slateCorporate', label: 'Slate' },
    { color: 'blueSwatch', label: 'Royal' },
];

export const TOAST_POSITIONS = [
    { label: 'Top Left', position: 'top-left' },
    { label: 'Top Center', position: 'top-center' },
    { label: 'Top Right', position: 'top-right' },
    { label: 'Bottom Left', position: 'bottom-left' },
    { label: 'Bottom Center', position: 'bottom-center' },
] as const;

export const TOAST_POSITIONS_TYPES: ToastPosition[] = TOAST_POSITIONS.map((p) => p.position);

export const MONTH_OPTIONS = [
    { value: 'January', label: 'January' },
    { value: 'February', label: 'February' },
    { value: 'March', label: 'March' },
    { value: 'April', label: 'April' },
    { value: 'May', label: 'May' },
    { value: 'June', label: 'June' },
    { value: 'July', label: 'July' },
    { value: 'August', label: 'August' },
    { value: 'September', label: 'September' },
    { value: 'October', label: 'October' },
    { value: 'November', label: 'November' },
    { value: 'December', label: 'December' },
];
