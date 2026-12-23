import { useMediaQuery } from '@mantine/hooks';

export const useLayoutBreakpoint = () => {
    const desktop = useMediaQuery('(min-width: 1790px)');
    const mobile = useMediaQuery('(max-width: 767px)');

    const tabletLayout = !desktop && !mobile;

    return {
        desktop,
        mobile,
        tabletLayout,
    };
};
