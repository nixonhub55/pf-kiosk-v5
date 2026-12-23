import { Text } from '@mantine/core';

import { useCurrentDateTime } from '@shared/hooks/useCurrentDateTime';

const DashboardDateTime = () => {
    const { date, time } = useCurrentDateTime();

    return (
        <Text size="sm">
            <b>{date}</b> • <b>{time}</b>
        </Text>
    );
};

export default DashboardDateTime;
