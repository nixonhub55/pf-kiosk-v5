import { useEffect, useState } from 'react';
import { Alert, Button, Card, Group, Modal, NumberInput, Stack, Table, Text, Textarea, TextInput } from '@mantine/core';
import api from '@app/apiClient';
import PageTitle from '@shared/components/common/PageTitle';
import { PaginatedTable } from '@shared/components/common/PaginatedTable';

type RecordRow = Record<string, string | number | null>;
type Form = { header: RecordRow; sections: Record<string, RecordRow[]>; stage: number | null; canSign: boolean; signed: boolean; canReview: boolean };

const sections: Record<string, { title: string; fields: Record<string, string> }> = {
    core: { title: 'Core competencies', fields: { afRequiredProficiency: 'Required', afActualProficiency: 'Actual', afGap: 'Gap', afRemarks: 'Remarks' } },
    job: { title: 'Job competencies', fields: { afJobDescription: 'Competency', afRequiredProficiency: 'Required', afActualProficiency: 'Actual', afGap: 'Gap', afRemarks: 'Remarks' } },
    goals: { title: 'Goals and outcomes', fields: { afGoal: 'Goal', afEquivalentScore: 'Score', afComments: 'Comments' } },
    annualGoals: { title: 'Next review goals', fields: { afGoal: 'Goal', afKeyPerformance: 'Performance measure', afRemarks: 'Remarks' } },
    development: { title: 'Development plan', fields: { afSummaryCompetency: 'Competency', afRequired: 'Required', afActual: 'Actual', afGap: 'Gap', afDevAction: 'Development action' } },
};

const AppraisalPage = ({ reviewer = false }: { reviewer?: boolean }) => {
    const listRoute = reviewer ? '/api/for-approval/appraisals' : '/api/applications/appraisal';
    const detailRoute = reviewer ? listRoute : `${listRoute}/details`;
    const [rows, setRows] = useState<RecordRow[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [form, setForm] = useState<Form | null>(null);
    const [rating, setRating] = useState<string | number>('');
    const [equivalent, setEquivalent] = useState('');
    const [comments, setComments] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [error, setError] = useState('');
    const [detailError, setDetailError] = useState('');
    const [notice, setNotice] = useState('');
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const abort = new AbortController();
        setLoading(true);
        setError('');
        api.get<{ rows: RecordRow[] }>(listRoute, { signal: abort.signal })
            .then(({ data }) => setRows(data.rows))
            .catch(() => { if (!abort.signal.aborted) setError('Could not load appraisals.'); })
            .finally(() => { if (!abort.signal.aborted) setLoading(false); });
        return () => abort.abort();
    }, [listRoute, revision]);

    useEffect(() => {
        setForm(null);
        setDetailError('');
        setConfirm(false);
        if (!selected) return;
        const abort = new AbortController();
        api.get<Form>(detailRoute, { params: { appraisal: selected }, signal: abort.signal })
            .then(({ data }) => {
                setForm(data);
                setRating(data.header.perfomanceRatings ?? '');
                setEquivalent(String(data.header.performanceEquivalent ?? ''));
                setComments(String(data.header.performanceComments ?? ''));
            })
            .catch((err) => {
                if (!abort.signal.aborted) setDetailError(err?.response?.data?.message ?? 'Could not load the appraisal.');
            });
        return () => abort.abort();
    }, [detailRoute, selected]);

    const submit = async () => {
        if (!form || !selected) return;
        setBusy(true);
        setDetailError('');
        try {
            const payload = reviewer
                ? { appraisal: selected, stage: form.stage, rating: String(rating), equivalent, comments, sections: form.sections }
                : { appraisal: selected, confirmed: true };
            await api.post(detailRoute, payload);
            setSelected(null);
            setNotice(reviewer ? 'Appraisal review submitted.' : 'Appraisal signed.');
            setRevision((previous) => previous + 1);
        } catch (err: any) {
            setDetailError(err?.response?.data?.message ?? 'Could not submit the appraisal.');
        } finally {
            setBusy(false);
        }
    };

    const changeRows = (section: string, rows: RecordRow[]) => {
        setForm((current) => current && ({ ...current, sections: { ...current.sections, [section]: rows } }));
    };

    return (
        <Card padding="lg" radius={20} withBorder>
            <Stack>
                <PageTitle title={reviewer ? 'Appraisals for Approval' : 'My Appraisals'} order={3} />
                {notice && <Alert color="green">{notice}</Alert>}
                {error && <Alert color="red">{error}</Alert>}
                <PaginatedTable data={rows} loading={loading} columns={[
                    { key: 'afAppNo', label: 'Appraisal no.' }, { key: 'afName', label: 'Employee' },
                    { key: 'afReviewDateFrom', label: 'Review start' }, { key: 'afReviewDateTo', label: 'Review end' },
                    reviewer ? { key: 'templateLineId', label: 'Approval stage' } : { key: 'afStatus', label: 'Status' },
                    { key: 'view', label: 'Action', render: (row) => <Button size="xs" onClick={() => setSelected(String(row.afAppNo))}>View appraisal</Button> },
                ]} />
            </Stack>
            <Modal opened={selected !== null} onClose={() => !busy && setSelected(null)} title="Appraisal details" size="xl">
                <Stack>
                    {detailError && <Alert color="red">{detailError}</Alert>}
                    {!form && !detailError && <Text>Loading appraisal…</Text>}
                    {form && (
                        <>
                            <Text fw={600}>{form.header.afName} · {form.header.afReviewDateFrom} to {form.header.afReviewDateTo}</Text>
                            {form.signed && (
                                <Alert color="green">Signed by employee{form.header.afSignedByEmployeeDate ? ` on ${form.header.afSignedByEmployeeDate}` : ''}.</Alert>
                            )}
                            {reviewer && !form.canReview && <Alert color="yellow">This appraisal is locked or requires a personnel action in Payfactor.</Alert>}
                            <Group grow>
                                <NumberInput label="Overall rating" value={rating} onChange={setRating} min={0} max={100}
                                    readOnly={!form.canReview || confirm || busy} />
                                <TextInput label="Rating description" value={equivalent} maxLength={100}
                                    readOnly={!form.canReview || confirm || busy} onChange={(event) => setEquivalent(event.currentTarget.value)} />
                            </Group>
                            <Textarea label="Comments" value={comments} maxLength={250} readOnly={!form.canReview || confirm || busy}
                                onChange={(event) => setComments(event.currentTarget.value)} />
                            {Object.entries(sections).map(([key, definition]) => {
                                const detailRows = form.sections[key] ?? [];
                                if (!detailRows.length && !form.canReview) return null;
                                return (
                                    <Stack key={key} gap="xs">
                                        <Group justify="space-between">
                                            <Text fw={600}>{definition.title}</Text>
                                            {form.canReview && !confirm && (
                                                <Button size="compact-xs" variant="light"
                                                    onClick={() => {
                                                        const used = new Set(detailRows.map((row) => String(row.afLineId)));
                                                        let line = detailRows.length + 1;
                                                        while (used.has(String(line))) line++;
                                                        changeRows(key, [...detailRows, { afLineId: line }]);
                                                    }}>Add row</Button>
                                            )}
                                        </Group>
                                        <Table.ScrollContainer minWidth={440}>
                                            <Table>
                                                <Table.Thead><Table.Tr>{Object.values(definition.fields).map((label) => <Table.Th key={label}>{label}</Table.Th>)}
                                                    {form.canReview && !confirm && <Table.Th>Action</Table.Th>}
                                                </Table.Tr></Table.Thead>
                                                <Table.Tbody>
                                                    {detailRows.map((row, index) => (
                                                        <Table.Tr key={index}>{Object.entries(definition.fields).map(([field, label]) => (
                                                            <Table.Td key={field}>{form.canReview && !confirm ? (
                                                                <TextInput aria-label={`${label} row ${index + 1}`} value={String(row[field] ?? '')}
                                                                    onChange={(event) => {
                                                                        const value = event.currentTarget.value;
                                                                        changeRows(key, detailRows.map((item, at) => at === index ? { ...item, [field]: value } : item));
                                                                    }} />
                                                            ) : String(row[field] ?? '—')}</Table.Td>
                                                        ))}
                                                        {form.canReview && !confirm && <Table.Td><Button size="compact-xs" color="red" variant="subtle"
                                                            onClick={() => changeRows(key, detailRows.filter((_, at) => at !== index))}>Remove</Button></Table.Td>}
                                                        </Table.Tr>
                                                    ))}
                                                </Table.Tbody>
                                            </Table>
                                        </Table.ScrollContainer>
                                    </Stack>
                                );
                            })}
                            {(form.canSign || form.canReview) && (
                                confirm ? (
                                    <>
                                        <Alert color="yellow">{reviewer ? 'Submit this review to the approval route?' : 'Confirm that you have reviewed this appraisal and want to sign it.'}</Alert>
                                        <Group><Button onClick={submit} loading={busy}>Confirm {reviewer ? 'submission' : 'signature'}</Button>
                                            <Button variant="default" disabled={busy} onClick={() => setConfirm(false)}>Back</Button></Group>
                                    </>
                                ) : (
                                    <Group><Button disabled={reviewer && (rating === '' || !equivalent.trim())} onClick={() => setConfirm(true)}>
                                        {reviewer ? 'Submit review' : 'Sign appraisal'}
                                    </Button></Group>
                                )
                            )}
                        </>
                    )}
                </Stack>
            </Modal>
        </Card>
    );
};

export default AppraisalPage;
