import { useEffect, useMemo, useState } from 'react';

import { Button, Group, Table, Text, TextInput, useMantineTheme } from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { useProfileStore } from '@features/Profile/PersonalInformation/store';
import type { ProfileSaveResult } from '@features/Profile/PersonalInformation/types';

import SectionTitle from '@shared/components/common/SectionTitle';
import { useThemeStore } from '@shared/store/theme.store';

type Column = { key: string; label: string };

type SectionProps = {
    title: string;
    subtitle?: string;
    columns: Column[];
    initialRows: Record<string, any>[];
    onSave: (rows: Record<string, any>[], deletedRows: Record<string, any>[]) => Promise<ProfileSaveResult>;
};

const RepeatableSection = ({ title, subtitle, columns, initialRows, onSave }: SectionProps) => {
    const theme = useMantineTheme();
    const colorScheme = useThemeStore((s) => s.colorScheme);
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const headerBg = theme.colors[primaryColor][colorScheme === 'dark' ? 9 : 1];

    const [rows, setRows] = useState<Record<string, any>[]>([]);
    const [deletedRows, setDeletedRows] = useState<Record<string, any>[]>([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setRows(initialRows.map((row) => ({ ...row })));
        setDeletedRows([]);
    }, [initialRows]);

    const updateCell = (index: number, key: string, value: string) =>
        setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

    const addRow = () => setRows((prev) => [...prev, {}]);

    const removeRow = (index: number) => {
        const row = rows[index];

        if (row?.lineId != null || row?.code != null) {
            setDeletedRows((prev) => [...prev, row]);
        }

        setRows((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        setSaving(true);

        try {
            const result = await onSave(rows, deletedRows);

            if (result.status === 0) {
                toast.success(result.message || 'Saved successfully.');
                setDeletedRows([]);
            } else {
                toast.error(result.message || 'Failed to save. Please try again.');
            }
        } catch {
            toast.error('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-3">
            <Group justify="space-between" align="center" mb="lg">
                <SectionTitle title={title} subtitle={subtitle} mb="0" />
                <Group>
                    <Button variant="subtle" size="xs" leftSection={<IconPlus size={14} />} onClick={addRow}>
                        Add Row
                    </Button>
                    <Button size="xs" loading={saving} disabled={saving} onClick={handleSave}>
                        Save
                    </Button>
                </Group>
            </Group>

            {rows.length === 0 ? (
                <Text size="sm" c="dimmed">
                    No records yet.
                </Text>
            ) : (
                <div className="border rounded-lg border-gray-200 relative">
                    <Table.ScrollContainer minWidth={800}>
                        <Table highlightOnHover withColumnBorders withRowBorders verticalSpacing="sm">
                            <Table.Thead>
                                <Table.Tr>
                                    {columns.map((col) => (
                                        <Table.Th
                                            key={col.key}
                                            c={colorScheme === 'dark' ? '' : primaryColor}
                                            bg={headerBg}
                                            style={{ whiteSpace: 'nowrap' }}
                                        >
                                            {col.label}
                                        </Table.Th>
                                    ))}
                                    <Table.Th w={50} bg={headerBg} />
                                </Table.Tr>
                            </Table.Thead>
                        <Table.Tbody>
                            {rows.map((row, index) => (
                                <Table.Tr key={index}>
                                    {columns.map((col) => (
                                        <Table.Td key={col.key}>
                                            <TextInput
                                                value={row[col.key] ?? ''}
                                                onChange={(e) => updateCell(index, col.key, e.currentTarget.value)}
                                            />
                                        </Table.Td>
                                    ))}
                                    <Table.Td>
                                        <Button
                                            variant="filled"
                                            color="red"
                                            size="xs"
                                            px="xs"
                                            aria-label="Delete row"
                                            onClick={() => removeRow(index)}
                                        >
                                            <IconTrash size={16} />
                                        </Button>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                            </Table.Tbody>
                        </Table>
                    </Table.ScrollContainer>
                </div>
            )}
        </div>
    );
};

/**
 * Repeatable profile sections, one tab each, aligned with the details
 * bundle returned by GET /api/profile/details. Read-row keys are mapped
 * to the Blade save handlers' payload keys (education/training use
 * yearFrom/dateFrom and location on save).
 */
const SECTIONS = {
    contacts: {
        title: 'Emergency Contacts',
        subtitle: 'People to contact in case of an emergency',
        columns: [
            { key: 'name', label: 'Name' },
            { key: 'relationship', label: 'Relationship' },
            { key: 'mobileNo', label: 'Mobile No.' },
            { key: 'alt_mobileNo', label: 'Alt Mobile No.' },
            { key: 'email', label: 'Email' },
        ],
        rows: (details: any) => details?.emergencycontacts ?? [],
        save: 'saveContacts',
        payloadKey: 'contacts',
    },
    education: {
        title: 'Education',
        subtitle: 'Schools attended and degrees earned',
        columns: [
            { key: 'school', label: 'School' },
            { key: 'degree', label: 'Degree' },
            { key: 'major', label: 'Major' },
            { key: 'yearFrom', label: 'Year From' },
            { key: 'yearTo', label: 'Year To' },
        ],
        rows: (details: any) =>
            (details?.education ?? []).map((row: any) => ({
                ...row,
                yearFrom: row.yearFrom ?? row.from ?? '',
                yearTo: row.yearTo ?? row.to ?? '',
            })),
        save: 'saveEducation',
        payloadKey: 'educations',
    },
    employment: {
        title: 'Employment',
        subtitle: 'Previous employers and employment dates',
        columns: [
            { key: 'tin', label: 'TIN' },
            { key: 'employerName', label: 'Employer Name' },
            { key: 'dateFrom', label: 'Date From' },
            { key: 'dateTo', label: 'Date To' },
        ],
        rows: (details: any) => details?.employment ?? [],
        save: 'saveEmployment',
        payloadKey: 'employments',
    },
    training: {
        title: 'Training',
        subtitle: 'Trainings and seminars attended',
        columns: [
            { key: 'description', label: 'Description' },
            { key: 'dateFrom', label: 'Date From' },
            { key: 'dateTo', label: 'Date To' },
            { key: 'location', label: 'Location' },
        ],
        rows: (details: any) =>
            (details?.training ?? []).map((row: any) => ({
                ...row,
                dateFrom: row.dateFrom ?? row.from ?? '',
                dateTo: row.dateTo ?? row.to ?? '',
                location: row.location ?? row.places ?? '',
            })),
        save: 'saveTraining',
        payloadKey: 'trainings',
    },
    hmo: {
        title: 'HMO Dependents',
        subtitle: 'Dependents covered by your HMO',
        columns: [
            { key: 'firstName', label: 'First Name' },
            { key: 'middleName', label: 'Middle Name' },
            { key: 'lastName', label: 'Last Name' },
            { key: 'birthDate', label: 'Birth Date' },
            { key: 'relationship', label: 'Relationship' },
            { key: 'civilStatus', label: 'Civil Status' },
            { key: 'gender', label: 'Gender' },
            { key: 'hmoDependent', label: 'HMO Dependent' },
            { key: 'hmoId', label: 'HMO ID' },
            { key: 'startDate', label: 'Start Date' },
            { key: 'renewalDate', label: 'Renewal Date' },
        ],
        rows: (details: any) => details?.hmo ?? [],
        save: 'saveHmoDependents',
        payloadKey: 'hmos',
    },
} as const;

type SectionKey = keyof typeof SECTIONS;

const ProfileSectionTab = ({ section }: { section: SectionKey }) => {
    const details = useProfileStore((s) => s.details);
    const fetched = useProfileStore((s) => s.fetched);
    const fetchDetails = useProfileStore((s) => s.fetchDetails);
    const config = SECTIONS[section];

    useEffect(() => {
        if (fetched) return;
        fetchDetails().catch(() => undefined);
    }, [fetched, fetchDetails]);

    const save = useProfileStore((s) => s[config.save]) as (payload: Record<string, any>) => Promise<ProfileSaveResult>;

    const handleSave = async (rows: Record<string, any>[], deletedRows: Record<string, any>[]) => {
        const result = await save({ [config.payloadKey]: rows, deletedRows });

        if (result.status === 0) {
            await fetchDetails().catch(() => undefined);
        }

        return result;
    };

    const initialRows = useMemo(() => config.rows(details), [config, details]);

    return (
        <RepeatableSection
            title={config.title}
            subtitle={config.subtitle}
            columns={[...config.columns]}
            initialRows={initialRows}
            onSave={handleSave}
        />
    );
};

export const EmergencyContactsTab = () => <ProfileSectionTab section="contacts" />;
export const EducationTab = () => <ProfileSectionTab section="education" />;
export const EmploymentTab = () => <ProfileSectionTab section="employment" />;
export const TrainingTab = () => <ProfileSectionTab section="training" />;
export const HmoDependentsTab = () => <ProfileSectionTab section="hmo" />;

export default ProfileSectionTab;
