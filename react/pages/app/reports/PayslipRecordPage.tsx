import { Card, Divider } from '@mantine/core';

import PayslipRecordTable from '@features/Reports/components/EmployeeReports/components/PayslipRecordTable';

import PageTitle from '@shared/components/common/PageTitle';

const PayslipRecordPage = () => {
    return (
        <Card padding="lg" radius={20} withBorder>
            <PageTitle
                title="Payslip Record"
                subtitle="View the payslips released to you and generate a copy for any payroll period."
                order={3}
            />
            <Divider my="lg" />
            <PayslipRecordTable />
        </Card>
    );
};

export default PayslipRecordPage;
