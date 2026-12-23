import { Card, Divider } from '@mantine/core';

import Bir2316ReportForm from '@features/Reports/components/EmployeeReports/components/Bir2316ReportForm';

import PageTitle from '@shared/components/common/PageTitle';

const Bir2316ReportPage = () => {
    return (
        <Card padding="lg" radius={20} withBorder>
            <PageTitle
                title="BIR Form 2316"
                subtitle="Generate your BIR Form 2316 (Certificate of Compensation Payment/Tax Withheld)."
                order={3}
            />
            <Divider my="lg" />
            <Bir2316ReportForm />
        </Card>
    );
};

export default Bir2316ReportPage;
