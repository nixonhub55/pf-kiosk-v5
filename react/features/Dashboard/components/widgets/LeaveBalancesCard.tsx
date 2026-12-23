import { IconBeach } from '@tabler/icons-react';

import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getLeaveBalancesService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardLeaveBalance } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

/** Leave Balances (Blade: ShowLeaveBal / leaveBal). */
const LeaveBalancesCard = () => {
    const { rows, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardLeaveBalance>(() =>
        getLeaveBalancesService()
    );

    return (
        <DashboardWidgetCard
            id="widget-leave-balances"
            title="Leave Balances"
            subtitle="Your current leave credits"
            icon={IconBeach}
            visible={visible}
            fetching={fetching}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
        >
            <PaginatedTable<DashboardLeaveBalance>
                data={rows}
                loading={fetching}
                rowKey={(row) => row.leaveName}
                columns={[
                    { key: 'index', label: '#', render: (_row, index) => index + 1 },
                    { key: 'leaveName', label: 'Leave Type' },
                    { key: 'currentBalance', label: 'Balance Leave' },
                ]}
            />
        </DashboardWidgetCard>
    );
};

export default LeaveBalancesCard;
