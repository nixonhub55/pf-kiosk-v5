import { create } from 'zustand';

interface HighlightResourceState {
    highlightResourceId: number | null;
    setHighlightResourceId: (resourceId: number | null) => void;
}

export const useHighlightResourceStore = create<HighlightResourceState>((set) => ({
    highlightResourceId: null,

    setHighlightResourceId: (resourceId: number | null) => {
        set({ highlightResourceId: resourceId });

        setTimeout(() => {
            set({ highlightResourceId: null });
        }, 3000);
    },
}));
