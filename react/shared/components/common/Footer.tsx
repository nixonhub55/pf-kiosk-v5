import { AppShell, Text } from '@mantine/core';

import { useAuthStore } from '@features/Auth/store';

import ProductBuildInfo from '@shared/components/common/ProductBuildInfo';
import { useLayoutBreakpoint } from '@shared/hooks/useLayoutBreakpoint';

const Footer = () => {
    const { user } = useAuthStore();
    const { mobile } = useLayoutBreakpoint();

    const year = new Date().getFullYear();

    return (
        <AppShell.Footer className="px-5 flex justify-between items-center bg-gray-100">
            <Text size="sm" c="dimmed">
                {year} {user?.companyName}
            </Text>
            {!mobile && <ProductBuildInfo />}
        </AppShell.Footer>
    );
};

export default Footer;
