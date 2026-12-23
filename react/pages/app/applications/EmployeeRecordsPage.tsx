import { useEffect, useState } from 'react';

import { Alert, Button, Card, Group, Modal, Stack, Text } from '@mantine/core';

import api from '@app/apiClient';
import PageTitle from '@shared/components/common/PageTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';

type EmployeeRecords = {
    rows: Record<string, string | number | null>[];
    canAcknowledge?: boolean;
    acknowledged?: boolean;
};

const clearanceColumns = [
    { key: 'departmentName', label: 'Department' },
    { key: 'cfApproverName', label: 'Approver' },
    { key: 'cfClearanceItems', label: 'Clearance items' },
    { key: 'cfStatus', label: 'Status', render: (row: EmployeeRecords['rows'][number]) => (
        row.cfStatus === 'A' ? 'Approved' : row.cfStatus === 'D' ? 'Disapproved' : 'Pending'
    ) },
    { key: 'cfApprovedDateTime', label: 'Decision date' },
    { key: 'cfRemarks', label: 'Remarks' },
];

const appraisalColumns = [
    { key: 'afAppNo', label: 'Appraisal no.' },
    { key: 'afAppDate', label: 'Application date' },
    { key: 'afReviewDateFrom', label: 'Review start' },
    { key: 'afReviewDateTo', label: 'Review end' },
    { key: 'afStatus', label: 'Status' },
    { key: 'perfomanceRatings', label: 'Rating' },
    { key: 'performanceEquivalent', label: 'Rating description' },
    { key: 'performanceComments', label: 'Comments' },
];

const EmployeeRecordsPage = ({ section }: { section: 'clearance' | 'appraisal' }) => {
    const [records, setRecords] = useState<EmployeeRecords | null>(null);
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const route = `/api/applications/${section}`;
    const title = section === 'clearance' ? 'My Clearance' : 'My Appraisals';

    useEffect(() => {
        const abort = new AbortController();
        setRecords(null);
        setError('');
        api.get<EmployeeRecords>(route, { signal: abort.signal })
            .then(({ data }) => setRecords(data))
            .catch(() => {
                if (!abort.signal.aborted) setError('Could not load your records.');
            });
        return () => abort.abort();
    }, [route]);

    const acknowledge = async () => {
        if (!records?.canAcknowledge) return;
        setBusy(true);
        setError('');
        try {
            await api.post(route, {});
            setRecords({ ...records, acknowledged: true });
            setConfirming(false);
        } catch {
            setError('Could not acknowledge your clearance.');
            setConfirming(false);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card padding="lg" radius={20} withBorder>
            <Stack gap="md">
                <PageTitle title={title} order={3} />
                {error && <Alert color="red">{error}</Alert>}
                <PaginatedTable data={records?.rows ?? []} loading={records === null && !error}
                    columns={section === 'clearance' ? clearanceColumns : appraisalColumns} />
                {records?.canAcknowledge && (
                    records.acknowledged ? <Text size="sm">Clearance acknowledged</Text> : (
                        <Group><Button onClick={() => setConfirming(true)}>Acknowledge clearance</Button></Group>
                    )
                )}
            </Stack>
            <Modal opened={confirming} onClose={() => !busy && setConfirming(false)} title="Acknowledge clearance">
                <Stack>
                    <Text size="sm">Confirm that you have reviewed your clearance form.</Text>
                    <Button loading={busy} onClick={acknowledge}>Confirm acknowledgment</Button>
                </Stack>
            </Modal>
        </Card>
    );
};

export default EmployeeRecordsPage;
