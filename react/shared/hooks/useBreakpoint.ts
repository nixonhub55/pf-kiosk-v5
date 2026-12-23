import { useMediaQuery } from '@mantine/hooks';

export const useBreakpoint = (min?: number, max?: number) => {
    const conditions: string[] = [];

    if (min !== undefined) {
        conditions.push(`(min-width: ${min}px)`);
    }

    if (max !== undefined) {
        conditions.push(`(max-width: ${max}px)`);
    }

    return useMediaQuery(conditions.join(' and '));
};
