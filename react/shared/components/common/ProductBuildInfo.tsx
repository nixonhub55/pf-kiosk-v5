import { Text } from '@mantine/core';

import { buildInfo } from '@shared/config/buildInfo';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const ProductBuildInfo = () => {
    const buildTime = new Date(buildInfo.buildTime);

    return (
        <Text size="xs" c="dimmed" fw={500}>
            Payfactor Kiosk • v{buildInfo.version} • ({buildInfo.commit}) •{' '}
            {useBreakpoint(393) ? buildTime.toLocaleString() : buildTime.toLocaleDateString()}
        </Text>
    );
};

export default ProductBuildInfo;
