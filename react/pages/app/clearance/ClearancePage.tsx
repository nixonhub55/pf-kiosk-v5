import { Card, Divider } from '@mantine/core';

import PageTitle from '@shared/components/common/PageTitle';

const ClearancePage = () => {
    return (
        <Card padding="lg" radius={20} withBorder>
            <PageTitle title="Clearance Form - HR" subtitle="View clearance form" order={3} />
            <Divider my="lg" />
        </Card>
    );
};

export default ClearancePage;
