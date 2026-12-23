import { useEffect, useState } from 'react';
import { Alert, Button, Card, Modal, Stack, Text } from '@mantine/core';

import api from '@app/apiClient';
import PageTitle from '@shared/components/common/PageTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';

type ClearanceRow = Record<string, string | number | null>;
const route = '/api/for-approval/hr-clearance';

const HrClearancePage = () => {
    const [queue, setQueue] = useState<ClearanceRow[] | null>(null);
    const [selected, setSelected] = useState<ClearanceRow | null>(null);
    const [details, setDetails] = useState<ClearanceRow[] | null>(null);
    const [error, setError] = useState('');
    const [detailError, setDetailError] = useState('');

    useEffect(() => {
        const abort = new AbortController();
        api.get<{ rows: ClearanceRow[] }>(route, { signal: abort.signal })
            .then(({ data }) => setQueue(data.rows))
            .catch((err) => { if (!abort.signal.aborted) setError(err?.response?.data?.message ?? 'Could not load HR clearance.'); });
        return () => abort.abort();
    }, []);

    useEffect(() => {
        setDetails(null);
        setDetailError('');
        if (!selected) return;
        const abort = new AbortController();
        api.get<{ rows: ClearanceRow[] }>(route, { params: { clearance: selected.cfAppNo }, signal: abort.signal })
            .then(({ data }) => setDetails(data.rows))
            .catch((err) => { if (!abort.signal.aborted) setDetailError(err?.response?.data?.message ?? 'Could not load the clearance details.'); });
        return () => abort.abort();
    }, [selected]);

    return (
        <Card padding="lg" radius={20} withBorder>
            <Stack>
                <PageTitle title="HR Clearance" order={3} />
                {error && <Alert color="red">{error}</Alert>}
                <PaginatedTable data={queue ?? []} loading={!queue && !error} columns={[
                    { key: 'cfAppNo', label: 'Clearance no.' }, { key: 'cfID', label: 'Employee ID' },
                    { key: 'Name', label: 'Employee' }, { key: 'cfApprovedDateTime', label: 'Last review date' },
                    { key: 'action', label: 'Action', render: (row) => <Button size="xs" onClick={() => setSelected(row)}>View clearance</Button> },
                ]} />
            </Stack>
            <Modal opened={selected !== null} onClose={() => setSelected(null)} title="Clearance details" size="lg">
                <Stack>
                    <Text fw={600}>{selected?.Name}</Text>
                    {detailError && <Alert color="red">{detailError}</Alert>}
                    <PaginatedTable data={details ?? []} loading={!details && !detailError} columns={[
                        { key: 'departmentName', label: 'Department' }, { key: 'cfApproverName', label: 'Approver' },
                        { key: 'cfClearanceItems', label: 'Clearance items' }, { key: 'cfStatus', label: 'Status' },
                        { key: 'cfRemarks', label: 'Remarks' },
                    ]} />
                </Stack>
            </Modal>
        </Card>
    );
};

export default HrClearancePage;
