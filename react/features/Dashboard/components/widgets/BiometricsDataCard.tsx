import { useState } from 'react';

import { Button } from '@mantine/core';
import { IconFingerprint, IconPlus } from '@tabler/icons-react';

import AddDtrModal from '@features/Dashboard/components/widgets/AddDtrModal';
import DashboardWidgetCard from '@features/Dashboard/components/widgets/DashboardWidgetCard';
import { useDashboardWidget } from '@features/Dashboard/hooks/useDashboardWidget';
import { getBiometricsDataService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardBiometricsLog, DashboardDtrTypeOption } from '@features/Dashboard/types';

import { PaginatedTable } from '@shared/components/common/PaginatedTable';

/** Biometrics Data (Blade: show_dtr_logs / dtr_logs), with Add DTR when enabled. */
const BiometricsDataCard = () => {
    const [dtrOpened, setDtrOpened] = useState(false);

    const { rows, data, visible, fetching, lastUpdated, refresh } = useDashboardWidget<DashboardBiometricsLog>(() =>
        getBiometricsDataService()
    );

    const onlineDtrEnabled = Boolean(data?.onlineDtrEnabled);
    const dtrTypes = (data?.dtrTypes as DashboardDtrTypeOption[] | undefined) ?? [];

    return (
        <>
            <DashboardWidgetCard
                id="widget-biometrics-data"
                title="Biometrics Data"
                subtitle="Your biometric time logs"
                icon={IconFingerprint}
                visible={visible}
                fetching={fetching}
                lastUpdated={lastUpdated}
                onRefresh={refresh}
                filters={
                    onlineDtrEnabled ? (
                        <Button size="xs" leftSection={<IconPlus size={14} />} onClick={() => setDtrOpened(true)}>
                            Add DTR
                        </Button>
                    ) : undefined
                }
            >
                <PaginatedTable<DashboardBiometricsLog>
                    data={rows}
                    loading={fetching}
                    rowKey={(row) => `${row.date}-${row.time}-${row.biometricsId}`}
                    columns={[
                        { key: 'date', label: 'Date' },
                        { key: 'time', label: 'Time' },
                        { key: 'dtrType', label: 'Type' },
                        { key: 'biometricsId', label: 'Biometrics ID' },
                        { key: 'machineID', label: 'Machine ID' },
                    ]}
                />
            </DashboardWidgetCard>

            <AddDtrModal
                opened={dtrOpened}
                types={dtrTypes}
                onClose={() => setDtrOpened(false)}
                onSubmitted={() => refresh()}
            />
        </>
    );
};

export default BiometricsDataCard;
