import { useEffect, useRef, useState } from 'react';

import { ActionIcon, Alert, Button, Card, Checkbox, Group, Loader, Modal, Select, Table, Text, Textarea, TextInput } from '@mantine/core';
import { DatePickerInput, TimePicker } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconClock, IconInfoCircle, IconTrash, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { parseSPErrorMessage } from '@features/Applications/components/OfficialBusiness/services';
import { useOfficialBusinessStore } from '@features/Applications/components/OfficialBusiness/store';
import type {
    LockedPeriod,
    OfficialBusinessDayEntry,
    OfficialBusinessFormData,
    OfficialBusinessFormValues,
    OfficialBusinessSubmitPayload,
} from '@features/Applications/components/OfficialBusiness/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

type OBApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<OfficialBusinessFormValues>;
    formData?: OfficialBusinessFormData | null;
};

const resource = 'Official Business Application';

// Locked periods arrive as d/m/Y (Blade datepicker); normalize to Y-m-d.
const toYMD = (value: string): string => {
    if (!value) return '';

    if (value.includes('/')) {
        const [day, month, year] = value.split('/');
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return value.slice(0, 10);
};

const formatYMD = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const parseYMD = (value: string): Date => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, (month ?? 1) - 1, day ?? 1);
};

const computeRowTotal = (timeFrom: string, timeTo: string): string => {
    const toMinutes = (t: string) => {
        const [h, m] = (t ?? '').split(':').map(Number);
        return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
    };

    const net = toMinutes(timeTo) - toMinutes(timeFrom);
    if (!Number.isFinite(net) || net <= 0) return '00:00';

    return `${Math.floor(net / 60).toString().padStart(2, '0')}:${(net % 60).toString().padStart(2, '0')}`;
};

const OBApplicationForm = ({ mode, onClose, form, formData }: OBApplicationFormProps) => {
    const submitApplication = useOfficialBusinessStore((s) => s.submitApplication);
    const updating = useOfficialBusinessStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<OfficialBusinessSubmitPayload | null>(null);
    const [entries, setEntries] = useState<OfficialBusinessDayEntry[]>([]);
    const lastRangeKeyRef = useRef<string | null>(null);

    const selected = formData?.selected_row?.rows?.[0];
    const movementLocked = mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.user_details?.rows?.[0];
    const lockedRanges = (formData?.kiosklocked?.rows ?? [])
        .map((row: LockedPeriod) => ({ from: toYMD(row.from), to: toYMD(row.to) }))
        .filter((range) => range.from && range.to);

    const isLockedDate = (date: string) => lockedRanges.some((range) => date >= range.from && date <= range.to);
    const obType = form.values.obType;
    const isDays = obType === 'Days';
    const isInOut = obType === 'In' || obType === 'Out';

    // Edit mode: seed day entries from the stored per-day rows (Blade day_list).
    useEffect(() => {
        if (!formData) return;
        lastRangeKeyRef.current = `${form.values.daysFrom ?? ''}|${form.values.daysTo ?? ''}`;
        setEntries(
            (formData.officialbusinesslist?.rows ?? []).map((row) => ({
                date: (row.obLstDate ?? '').slice(0, 10),
                location: row.obLocation ?? '',
                locationName: row.locationName ?? '',
                timeFrom: (row.obLstTimeFrom ?? '00:00').slice(0, 5),
                timeTo: (row.obLstTimeTo ?? '00:00').slice(0, 5),
                sourceId: row.id,
                sourceAppNo: row.obLstAppNo,
            }))
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData]);

    // Days range changed: rebuild entries for the range, preserving existing
    // per-date values (Blade PickDate/LoopConfirmation).
    useEffect(() => {
        const from = form.values.daysFrom;
        const to = form.values.daysTo;
        if (!isDays || !from || !to) return;

        const key = `${from}|${to}`;
        if (key === lastRangeKeyRef.current) return;
        lastRangeKeyRef.current = key;

        const existing = new Map(entries.map((e) => [e.date, e]));
        const next: OfficialBusinessDayEntry[] = [];
        const cursor = parseYMD(from);
        const end = parseYMD(to);

        while (cursor <= end) {
            const ds = formatYMD(cursor);
            next.push(
                existing.get(ds) ?? {
                    date: ds,
                    location: '',
                    locationName: '',
                    timeFrom: '00:00',
                    timeTo: '00:00',
                    sourceId: user?.identityid,
                    sourceAppNo: 0,
                }
            );
            cursor.setDate(cursor.getDate() + 1);
        }

        setEntries(next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.values.daysFrom, form.values.daysTo, isDays]);

    const updateEntry = (index: number, patch: Partial<OfficialBusinessDayEntry>) => {
        setEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
    };

    const buildSchedulesJson = (): string => {
        const first = entries[0];
        const schedules = entries.map((entry, index) => ({
            id: first?.sourceId ?? user?.identityid ?? '',
            obLstAppNo: first?.sourceAppNo ?? 0,
            obLstDate: entry.date,
            obLstTimeFrom: entry.timeFrom,
            obLstTimeTo: entry.timeTo,
            obLstTotHours: computeRowTotal(entry.timeFrom, entry.timeTo),
            obLstID: index + 1,
            obLocation: entry.location,
            location: entry.location,
            locationName:
                entry.location === 'Others' && entry.locationName.trim()
                    ? entry.locationName
                    : (formData?.locations?.rows ?? []).find((l) => l.locationCode === entry.location)?.locationName ??
                      entry.locationName,
        }));
        return JSON.stringify(schedules);
    };

    const buildPayload = (pintMode: 0 | 1): OfficialBusinessSubmitPayload => ({
        pint_mode: pintMode,
        r_id: form.values.appIdEnc || '0',
        r_type: form.values.obType,
        r_reason: form.values.reason.trim(),
        r_inout_date: form.values.inoutDate ?? '',
        r_inout_time: form.values.inoutTime,
        r_inout_location:
            form.values.inoutLocation === 'Others' ? form.values.inoutLocationOthers : form.values.inoutLocation,
        r_days_df: form.values.daysFrom ?? '',
        r_days_dt: form.values.daysTo ?? '',
        json_schedules: buildSchedulesJson(),
    });

    const handleSubmit = async (values: OfficialBusinessFormValues) => {
        if (movementLocked) return;
        if (updating) return;
        setError(null);

        if (!values.verify) {
            setError('Please verify that all the information above is correct.');
            return;
        }

        try {
            // Blade step 1 (pint_mode 0): server-side validation only.
            const payload = buildPayload(0);
            const result = await submitApplication(payload);

            if (result.num !== 0) {
                const message = parseSPErrorMessage(result);
                setError(message);
                toast.error(message);
                return;
            }

            setPendingPayload(payload);
            setConfirmOpen(true);
        } catch {
            toast.error(`Failed to submit ${resource}. Please try again.`);
        }
    };

    const handleConfirmSubmit = async () => {
        if (!pendingPayload || updating) return;

        try {
            // Blade step 2 (pint_mode 1): actually save the request.
            const result = await submitApplication({ ...pendingPayload, pint_mode: 1 });

            if (result.num !== 0) {
                const message = parseSPErrorMessage(result);
                setError(message);
                toast.error(message);
                setConfirmOpen(false);
                return;
            }

            setConfirmOpen(false);
            form.reset();
            onClose();
            toast.success(
                mode === 'add' ? `${resource} submitted successfully` : `${resource} updated successfully`
            );
        } catch {
            toast.error(`Failed to submit ${resource}. Please try again.`);
        }
    };

    const isWide = useBreakpoint(625);

    if (!formData) {
        return (
            <Group justify="center" py="xl">
                <Loader size="sm" />
            </Group>
        );
    }

    const fullname = [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ');
    const today = formatYMD(new Date());
    const locationOptions = (formData.locations?.rows ?? []).map((row) => ({
        label: row.locationName,
        value: row.locationCode,
    }));

    return (
        <>
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <fieldset disabled={movementLocked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <EmployeeApplicationCardInfo
                    employeeId={user?.identityid != null ? String(user.identityid) : undefined}
                    employeeName={fullname || undefined}
                    costCenter={user?.costName}
                    department={user?.departmentName}
                    applicationNo={selected?.obAppNo != null ? String(selected.obAppNo) : 'N/A'}
                    applicationDate={selected?.obAppDate ?? today}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />} mb="lg">
                        {error}
                    </Alert>
                )}

                <Card padding="lg" radius={20} withBorder>
                    <div className="space-y-3">
                        <Select
                            label="OB Type"
                            placeholder="Select OB type"
                            data={(formData.in_out?.rows ?? []).map((row) => ({ label: row.val, value: row.val }))}
                            {...form.getInputProps('obType')}
                        />

                        {isDays && (
                            <>
                                <Group grow={isWide}>
                                    <DatePickerInput
                                        label="App. Date From"
                                        placeholder="Select date"
                                        valueFormat="YYYY-MM-DD"
                                        className="w-full"
                                        clearable
                                        excludeDate={isLockedDate}
                                        {...form.getInputProps('daysFrom')}
                                    />
                                    <DatePickerInput
                                        label="App. Date To"
                                        placeholder="Select date"
                                        valueFormat="YYYY-MM-DD"
                                        className="w-full"
                                        clearable
                                        minDate={form.values.daysFrom ?? undefined}
                                        excludeDate={isLockedDate}
                                        {...form.getInputProps('daysTo')}
                                    />
                                </Group>

                                <Table.ScrollContainer minWidth={620}>
                                    <Table striped>
                                        <Table.Thead>
                                            <Table.Tr>
                                                <Table.Th>#</Table.Th>
                                                <Table.Th>Date</Table.Th>
                                                <Table.Th>Location</Table.Th>
                                                <Table.Th>From</Table.Th>
                                                <Table.Th>To</Table.Th>
                                                <Table.Th>Total</Table.Th>
                                                <Table.Th>Action</Table.Th>
                                            </Table.Tr>
                                        </Table.Thead>
                                        <Table.Tbody>
                                            {entries.map((entry, index) => (
                                                <Table.Tr key={`${entry.date}-${index}`}>
                                                    <Table.Td>{index + 1}</Table.Td>
                                                    <Table.Td>
                                                        <Text fw={600}>{entry.date}</Text>
                                                        <Text size="xs" c="dimmed">
                                                            {parseYMD(entry.date).toLocaleDateString('en-US', {
                                                                weekday: 'long',
                                                            })}
                                                        </Text>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Select
                                                            placeholder="Select location"
                                                            searchable
                                                            data={locationOptions}
                                                            value={entry.location || null}
                                                            onChange={(val) =>
                                                                updateEntry(index, {
                                                                    location: val ?? '',
                                                                    locationName:
                                                                        locationOptions.find((o) => o.value === val)
                                                                            ?.label ?? '',
                                                                })
                                                            }
                                                        />
                                                        {entry.location === 'Others' && (
                                                            <TextInput
                                                                placeholder="Specify Others"
                                                                value={entry.locationName}
                                                                onChange={(e) =>
                                                                    updateEntry(index, {
                                                                        locationName: e.currentTarget.value,
                                                                    })
                                                                }
                                                            />
                                                        )}
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <TimePicker
                                                            withDropdown
                                                            format="24h"
                                                            rightSection={<IconClock size={16} />}
                                                            value={entry.timeFrom}
                                                            onChange={(val) =>
                                                                updateEntry(index, { timeFrom: val ?? '00:00' })
                                                            }
                                                        />
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <TimePicker
                                                            withDropdown
                                                            format="24h"
                                                            rightSection={<IconClock size={16} />}
                                                            value={entry.timeTo}
                                                            onChange={(val) =>
                                                                updateEntry(index, { timeTo: val ?? '00:00' })
                                                            }
                                                        />
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Text c="green" fw={600}>
                                                            {computeRowTotal(entry.timeFrom, entry.timeTo)}
                                                        </Text>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <ActionIcon
                                                            variant="filled"
                                                            color="red"
                                                            aria-label="Remove date"
                                                            onClick={() =>
                                                                setEntries((prev) => prev.filter((_, i) => i !== index))
                                                            }
                                                        >
                                                            <IconTrash size={16} />
                                                        </ActionIcon>
                                                    </Table.Td>
                                                </Table.Tr>
                                            ))}
                                        </Table.Tbody>
                                    </Table>
                                </Table.ScrollContainer>
                            </>
                        )}

                        {isInOut && (
                            <Group grow={isWide}>
                                <DatePickerInput
                                    label="Date"
                                    placeholder="Select date"
                                    valueFormat="YYYY-MM-DD"
                                    className="w-full"
                                    clearable
                                    excludeDate={isLockedDate}
                                    {...form.getInputProps('inoutDate')}
                                />
                                <div>
                                    <Select
                                        label="Location"
                                        placeholder="Select location"
                                        searchable
                                        data={locationOptions}
                                        className="w-full"
                                        {...form.getInputProps('inoutLocation')}
                                    />
                                    {form.values.inoutLocation === 'Others' && (
                                        <TextInput
                                            placeholder="Specify others"
                                            {...form.getInputProps('inoutLocationOthers')}
                                        />
                                    )}
                                </div>
                                <TimePicker
                                    label="Time"
                                    withDropdown
                                    format="24h"
                                    rightSection={<IconClock size={18} />}
                                    className="w-full"
                                    {...form.getInputProps('inoutTime')}
                                />
                            </Group>
                        )}

                        <div>
                            <Textarea
                                label="Reason"
                                maxLength={200}
                                autosize
                                minRows={2}
                                {...form.getInputProps('reason')}
                            />
                            <Text size="xs" c="dimmed" ta="right">
                                {form.values.reason?.length ?? 0} / 200
                            </Text>
                        </div>

                        <Checkbox
                            label="I verify that all the information above is correct."
                            {...form.getInputProps('verify', { type: 'checkbox' })}
                        />
                    </div>
                </Card>

                </fieldset>
                {movementLocked && <Alert color="yellow">An approver has already acted on this application. It cannot be edited.</Alert>}
                <ApprovalWizard steps={formData.wizard?.rows} />

                <Group className="mt-5" grow>
                    <Button
                        fullWidth
                        variant="default"
                        onClick={() => {
                            form.reset();
                            onClose();
                        }}
                        rightSection={<IconX size={16} />}
                    >
                        Close
                    </Button>

                    <Button
                        type="submit"
                        fullWidth
                        rightSection={<IconCheckFilled size={16} />}
                        color="green"
                        loading={updating}
                        disabled={movementLocked || updating}
                    >
                        {mode === 'add' ? 'Add Application' : 'Save Changes'}
                    </Button>
                </Group>
            </form>

            <Modal
                title={<ModalTitle title="Submit Confirmation" />}
                opened={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                withCloseButton={false}
                centered
            >
                <Alert variant="light" color="yellow" title="Confirmation" icon={<IconInfoCircle />}>
                    Are you sure you want to submit this?
                </Alert>
                <Group className="mt-5" grow>
                    <Button
                        fullWidth
                        variant="default"
                        onClick={() => setConfirmOpen(false)}
                        rightSection={<IconX size={16} />}
                    >
                        Cancel
                    </Button>
                    <Button
                        fullWidth
                        color="green"
                        onClick={handleConfirmSubmit}
                        loading={updating}
                        rightSection={<IconCheckFilled size={16} />}
                    >
                        Yes, Submit
                    </Button>
                </Group>
            </Modal>
        </>
    );
};

export default OBApplicationForm;
