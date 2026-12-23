import { useRef, useState, type ComponentProps } from 'react';

import { Alert, Button, Checkbox, Group, Modal, Stack, Textarea } from '@mantine/core';
import toast from 'react-hot-toast';

import api from '@app/apiClient';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';

type ApprovalRow = Record<string, any> & { enc_id?: string; approverLocked?: string | number };
type Props<T extends ApprovalRow> = Pick<ComponentProps<typeof PaginatedTable<T>>, 'data' | 'columns' | 'loading'> & {
    queue: string;
    onComplete: () => void;
};

const BulkApprovalTable = <T extends ApprovalRow>({ data, columns, loading, queue, onComplete }: Props<T>) => {
    const [selection, setSelection] = useState<string[]>([]);
    const [decision, setDecision] = useState<0 | 1 | null>(null);
    const [remarks, setRemarks] = useState('');
    const [itemRemarks, setItemRemarks] = useState<Record<string, string>>({});
    const remarkRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [tablePage, setTablePage] = useState(1);
    const [tableRowsPerPage, setTableRowsPerPage] = useState(10);

    const eligible = [...new Set(data.flatMap((row) => (row.enc_id && Number(row.approverLocked) !== 1 ? [row.enc_id] : [])))];
    const selected = selection.filter((id) => eligible.includes(id));

    const selectEligible = (checked: boolean) => {
        setSelection(checked ? eligible.slice(0, 50) : []);
    };

    const submit = async () => {
        const firstMissingRemark = decision === 0 ? selected.find((id) => !itemRemarks[id]?.trim()) : undefined;
        if (firstMissingRemark) {
            setError('Enter rejection remarks for every selected request.');
            setDecision(null);
            setTablePage(Math.floor(data.findIndex((row) => row.enc_id === firstMissingRemark) / tableRowsPerPage) + 1);
            window.setTimeout(() => remarkRefs.current[firstMissingRemark]?.focus(), 200);
            return;
        }
        setBusy(true);
        setError('');
        try {
            const { data: result } = await api.post<{
                updated: number;
                failed: string[];
                notificationFailed?: string[];
            }>(`/api/for-approval/${queue}/respond`, {
                ids: selected,
                val: decision,
                remarks: decision === 1 ? remarks : undefined,
                itemRemarks: decision === 0 ? Object.fromEntries(selected.map((id) => [id, itemRemarks[id].trim()])) : undefined,
            });
            setSelection([]);
            setItemRemarks({});
            setDecision(null);
            onComplete();
            if (result.failed.length > 0) {
                toast.error(`${result.updated} updated. Failed requests: ${result.failed.join(', ')}.`);
            } else {
                toast.success(`${result.updated} requests updated.`);
            }
            if (result.notificationFailed?.length) {
                toast.error(`Notifications could not be sent for requests: ${result.notificationFailed.join(', ')}.`);
            }
        } catch (requestError: any) {
            setError(requestError?.response?.data?.message ?? 'Could not update the selected requests.');
        } finally {
            setBusy(false);
        }
    };

    const choose = (value: 0 | 1) => {
        if (value === 0) {
            const firstMissingRemark = selected.find((id) => !itemRemarks[id]?.trim());
            if (firstMissingRemark) {
                setError('Enter rejection remarks for every selected request.');
                setTablePage(Math.floor(data.findIndex((row) => row.enc_id === firstMissingRemark) / tableRowsPerPage) + 1);
                window.setTimeout(() => remarkRefs.current[firstMissingRemark]?.focus(), 250);
                return;
            }
        }
        setDecision(value);
        setRemarks('');
        setError('');
    };

    return (
        <>
            <Group mb="sm">
                <Checkbox
                    label="Select all eligible requests (up to 50)"
                    checked={eligible.length > 0 && selected.length === Math.min(eligible.length, 50)}
                    indeterminate={selected.length > 0 && selected.length < Math.min(eligible.length, 50)}
                    disabled={loading || eligible.length === 0}
                    onChange={(event) => selectEligible(event.currentTarget.checked)}
                />
            </Group>
            {selected.length > 0 && (
                <Group mb="sm">
                    <Button size="xs" onClick={() => choose(1)}>Approve selected ({selected.length})</Button>
                    <Button size="xs" color="red" variant="light" onClick={() => choose(0)}>
                        Reject selected ({selected.length})
                    </Button>
                </Group>
            )}
            <PaginatedTable
                data={data}
                currentPage={tablePage}
                onPaginationChange={(_page, rowsPerPage) => setTableRowsPerPage(rowsPerPage)}
                columns={[
                    {
                        key: 'selection',
                        label: 'Select',
                        render: (row) => (
                            <Checkbox
                                aria-label="Select request"
                                checked={selected.includes(row.enc_id ?? '')}
                                disabled={!row.enc_id || Number(row.approverLocked) === 1 || loading
                                    || (selected.length >= 50 && !selected.includes(row.enc_id))}
                                onChange={(event) => {
                                    const id = row.enc_id;
                                    if (!id) return;
                                    const checked = event.currentTarget.checked;
                                    setSelection((current) => checked ? [...new Set([...current, id])].slice(0, 50) : current.filter((key) => key !== id));
                                }}
                            />
                        ),
                    },
                    ...columns,
                    ...(selected.length > 0 ? [{
                        key: 'rejectionRemarks',
                        label: 'Rejection Remarks',
                        render: (row: T) => {
                            const id = row.enc_id;
                            if (!id || !selected.includes(id)) return <span>—</span>;
                            return (
                                <Textarea
                                    aria-label={`Rejection remarks for request ${row.appNo ?? row.r_appNo ?? id}`}
                                    required
                                    maxLength={100}
                                    value={itemRemarks[id] ?? ''}
                                    error={!itemRemarks[id]?.trim() && error ? 'Required' : undefined}
                                    ref={(element) => { remarkRefs.current[id] = element; }}
                                    onChange={(event) => {
                                        const value = event.currentTarget.value;
                                        setItemRemarks((current) => ({ ...current, [id]: value }));
                                    }}
                                />
                            );
                        },
                    }] : []),
                ]}
                loading={loading}
            />
            <Modal opened={decision !== null} onClose={() => !busy && setDecision(null)}
                title={decision === 1 ? 'Approve selected requests' : 'Reject selected requests'}>
                <Stack>
                    {error && <Alert color="red">{error}</Alert>}
                    {decision === 1 ? (
                        <Textarea label="Remarks (optional)" maxLength={100} value={remarks}
                            onChange={(event) => setRemarks(event.currentTarget.value)} />
                    ) : <Alert color="blue">Enter rejection remarks in the table for each selected request.</Alert>}
                    <Button loading={busy} disabled={selected.length === 0} onClick={submit}>
                        Confirm {selected.length} requests
                    </Button>
                </Stack>
            </Modal>
        </>
    );
};

export default BulkApprovalTable;
