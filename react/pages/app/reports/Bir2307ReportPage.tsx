import { Card, Divider } from '@mantine/core';

import Bir2307ReportForm from '@features/Reports/components/EmployeeReports/components/Bir2307ReportForm';

import PageTitle from '@shared/components/common/PageTitle';

const Bir2307ReportPage = () => {
    return (
        <Card padding="lg" radius={20} withBorder>
            <PageTitle
                title="2307 Report"
                subtitle="Generate your BIR Form 2307 (Certificate of Creditable Tax Withheld at Source)."
                order={3}
            />
            <Divider my="lg" />
            <Bir2307ReportForm />
        </Card>
    );
};

export default Bir2307ReportPage;
