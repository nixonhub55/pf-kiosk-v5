import type { ToastPosition } from 'react-hot-toast';
import { create } from 'zustand';

import { TOAST_POSITIONS_TYPES } from '@common/constants';

type ThemeStore = {
    primaryColor: string;
    setPrimaryColor: (color: string) => void;

    toastPosition: ToastPosition;
    setToastPosition: (pos: ToastPosition) => void;

    colorScheme: 'light' | 'dark';
    toggleColorScheme: () => void;
};

const storedScheme = localStorage.getItem('scheme');
const colorScheme: 'light' | 'dark' = storedScheme === 'dark' || storedScheme === 'light' ? storedScheme : 'light';

const storedColor = localStorage.getItem('themeColor') ?? 'ogis';

const storedToast = localStorage.getItem('toastPosition');
const toastPosition: ToastPosition = TOAST_POSITIONS_TYPES.includes(storedToast as ToastPosition)
    ? (storedToast as ToastPosition)
    : 'top-center';

export const useThemeStore = create<ThemeStore>((set) => ({
    primaryColor: storedColor,
    setPrimaryColor: (color) => {
        localStorage.setItem('themeColor', color);
        set({ primaryColor: color });
    },

    toastPosition,
    setToastPosition: (pos: ToastPosition) => {
        localStorage.setItem('toastPosition', pos);
        set({ toastPosition: pos });
    },

    colorScheme,
    toggleColorScheme: () => {
        set((state) => {
            const next = state.colorScheme === 'dark' ? 'light' : 'dark';
            localStorage.setItem('scheme', next);
            return { colorScheme: next };
        });
    },
}));
