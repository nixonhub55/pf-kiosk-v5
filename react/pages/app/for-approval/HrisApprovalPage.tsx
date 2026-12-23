import { useEffect, useState } from 'react';

import { Alert, Button, Card, Group, Modal, Select, Stack, Table, Text } from '@mantine/core';

import api from '@app/apiClient';
import PageTitle from '@shared/components/common/PageTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';

type Row = { employee: string; name: string; request: number; requestedAt: string; status: string };
type Review = {
    status: string;
    operation: string;
    reviewedBy: string | null;
    reviewedAt: string | null;
    changes: { field: string; before: string | number | null; after: string | number | null }[];
    canApprove: boolean;
    version: string;
};

const route = '/api/for-approval/hris';

const HrisApprovalPage = () => {
    const [section, setSection] = useState('personal');
    const [status, setStatus] = useState('P');
    const [rows, setRows] = useState<Row[]>([]);
    const [selected, setSelected] = useState<Row | null>(null);
    const [review, setReview] = useState<Review | null>(null);
    const [decision, setDecision] = useState<'A' | 'D' | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [reviewError, setReviewError] = useState('');
    const [success, setSuccess] = useState('');
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const abort = new AbortController();
        setLoading(true);
        setError('');
        api.get<{ rows: Row[] }>(route, { params: { section, status }, signal: abort.signal })
            .then(({ data }) => setRows(data.rows))
            .catch((err) => {
                if (!abort.signal.aborted) setError(err?.response?.data?.message ?? 'Could not load HRIS requests.');
            })
            .finally(() => {
                if (!abort.signal.aborted) setLoading(false);
            });
        return () => abort.abort();
    }, [section, status, revision]);

    useEffect(() => {
        if (!selected) return;
        const abort = new AbortController();
        setReview(null);
        setReviewError('');
        setDecision(null);
        api.get<Review>(route, { params: { section, employee: selected.employee, request: selected.request }, signal: abort.signal })
            .then(({ data }) => setReview(data))
            .catch((err) => {
                if (!abort.signal.aborted) setReviewError(err?.response?.data?.message ?? 'Could not load the request.');
            });
        return () => abort.abort();
    }, [selected, section]);

    const submit = async () => {
        if (!selected || !review || !decision) return;
        setBusy(true);
        setReviewError('');
        try {
            await api.post(route, { section, employee: selected.employee, request: selected.request, decision, version: review.version });
            setSelected(null);
            setSuccess(decision === 'A' ? 'HRIS request approved.' : 'HRIS request rejected.');
            setRevision((previous) => previous + 1);
        } catch (err: any) {
            setReviewError(err?.response?.data?.message ?? 'Could not save the decision.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card padding="lg" radius={20} withBorder>
            <Stack>
                <PageTitle title="HRIS Approvals" order={3} />
                {success && <Alert color="green">{success}</Alert>}
                {error && <Alert color="red">{error}</Alert>}
                <Group>
                    <Select label="Request type" allowDeselect={false} value={section} onChange={(value) => setSection(value ?? 'personal')}
                        data={[{ value: 'personal', label: 'Personal information' }, { value: 'dependents', label: 'Dependents' }]} />
                    <Select label="Status" allowDeselect={false} value={status} onChange={(value) => setStatus(value ?? 'P')}
                        data={[{ value: 'P', label: 'Pending' }, { value: 'A', label: 'Approved' }, { value: 'D', label: 'Rejected' }]} />
                </Group>
                <PaginatedTable data={rows} loading={loading} columns={[
                    { key: 'employee', label: 'Employee ID' },
                    { key: 'name', label: 'Employee' },
                    { key: 'request', label: 'Request no.' },
                    { key: 'requestedAt', label: 'Submitted' },
                    { key: 'action', label: 'Action', render: (row) => <Button size="xs" onClick={() => setSelected(row)}>View request</Button> },
                ]} />
            </Stack>
            <Modal opened={selected !== null} onClose={() => !busy && setSelected(null)}
                title={selected ? `Request ${selected.request} · ${selected.name}` : 'HRIS request'} size="lg">
                <Stack>
                    {reviewError && <Alert color="red">{reviewError}</Alert>}
                    {!review && !reviewError && <Text>Loading request…</Text>}
                    {review && (
                        <>
                            {review.reviewedAt && <Text size="sm">Reviewed by {review.reviewedBy} on {review.reviewedAt}</Text>}
                            <Table>
                                <Table.Thead><Table.Tr><Table.Th>Field</Table.Th><Table.Th>Before</Table.Th><Table.Th>Requested</Table.Th></Table.Tr></Table.Thead>
                                <Table.Tbody>
                                    {review.changes.map((change) => (
                                        <Table.Tr key={change.field}>
                                            <Table.Td>{change.field.replace(/([a-z])([A-Z])/g, '$1 $2')}</Table.Td>
                                            <Table.Td>{change.before ?? '—'}</Table.Td>
                                            <Table.Td>{change.after ?? '—'}</Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                            {review.status === 'P' && (
                                <>
                                    {!review.canApprove && <Alert color="yellow">This request conflicts with the current record.</Alert>}
                                    {decision ? (
                                        <Group>
                                            <Button loading={busy} color={decision === 'A' ? 'blue' : 'red'} onClick={submit}>
                                                Confirm {decision === 'A' ? 'approval' : 'rejection'}
                                            </Button>
                                            <Button variant="default" disabled={busy} onClick={() => setDecision(null)}>Back</Button>
                                        </Group>
                                    ) : (
                                        <Group>
                                            <Button disabled={!review.canApprove} onClick={() => setDecision('A')}>Approve</Button>
                                            <Button color="red" variant="light" onClick={() => setDecision('D')}>Reject</Button>
                                        </Group>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </Stack>
            </Modal>
        </Card>
    );
};

export default HrisApprovalPage;
