import { Card, Divider } from '@mantine/core';

import ThirteenthMonthPayslipTable from '@features/Reports/components/EmployeeReports/components/ThirteenthMonthPayslipTable';

import PageTitle from '@shared/components/common/PageTitle';

const ThirteenthMonthPayslipPage = () => {
    return (
        <Card padding="lg" radius={20} withBorder>
            <PageTitle
                title="13th Month Payslip"
                subtitle="View your 13th month pay records and generate a payslip for a selected payout date."
                order={3}
            />
            <Divider my="lg" />
            <ThirteenthMonthPayslipTable />
        </Card>
    );
};

export default ThirteenthMonthPayslipPage;
