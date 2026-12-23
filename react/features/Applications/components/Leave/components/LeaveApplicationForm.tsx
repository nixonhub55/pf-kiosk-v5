import { useCallback, useEffect, useRef, useState } from 'react';

import { ActionIcon, Alert, Button, Card, Checkbox, Group, Loader, Modal, Select, Text, Textarea, TextInput } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconInfoCircle, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { getEmpScheduleService, getLeaveBalanceService, parseSPErrorMessage } from '@features/Applications/components/Leave/services';
import { useLeaveStore } from '@features/Applications/components/Leave/store';
import type {
    LeaveFormData,
    LeaveFormValues,
    LeaveScheduleEntry,
    LeaveSubmitPayload,
    LockedPeriod,
} from '@features/Applications/components/Leave/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

type LeaveApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<LeaveFormValues>;
    formData?: LeaveFormData | null;
};

const resource = 'Leave Application';

type DisplayEntry =
    | { kind: 'sched'; date: string; val: string }
    | { kind: 'holiday'; date: string; name: string };

// Locked periods arrive as d/m/Y (Blade datepicker); normalize to Y-m-d.
const toYMD = (value: string): string => {
    if (!value) return '';

    if (value.includes('/')) {
        const [day, month, year] = value.split('/');
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return value.slice(0, 10);
};

const parseYMD = (value: string): Date => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, (month ?? 1) - 1, day ?? 1);
};

const formatYMD = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const formatVal = (value?: string | null): string => {
    const parsed = parseFloat(value ?? '');
    return Number.isFinite(parsed) ? parsed.toFixed(2) : (value ?? '1.00');
};

const LeaveApplicationForm = ({ mode, onClose, form, formData }: LeaveApplicationFormProps) => {
    const submitApplication = useLeaveStore((s) => s.submitApplication);
    const updating = useLeaveStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<LeaveSubmitPayload | null>(null);
    const [entries, setEntries] = useState<DisplayEntry[]>([]);
    const [generating, setGenerating] = useState(false);
    const lastRangeKeyRef = useRef<string | null>(null);
    const generationRef = useRef(0);
    const validationRef = useRef<HTMLDivElement>(null);
    const leaveTypes = (formData?.leave_type?.rows ?? [])
        .filter((row) => row.leaveCode?.trim())
        .map((row) => ({ label: row.leaveName || row.leaveCode, value: row.leaveCode }));
    const validationMessage = error ?? (formData && leaveTypes.length === 0
        ? 'No eligible leave types are available for your account.'
        : null);

    const focusValidation = useCallback(() => {
        const alert = validationRef.current;
        if (!alert) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        alert.focus({ preventScroll: true });
        alert.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
    }, []);

    useEffect(() => {
        if (validationMessage && !confirmOpen) focusValidation();
    }, [validationMessage, confirmOpen, focusValidation]);

    const selected = formData?.item_detail?.rows?.[0];
    const movementLocked = mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.user_details?.rows?.[0];
    const holidays = formData?.holidays?.rows ?? [];
    const lockedRanges = (formData?.kiosklocked?.rows ?? [])
        .map((row: LockedPeriod) => ({ from: toYMD(row.from), to: toYMD(row.to) }))
        .filter((range) => range.from && range.to);

    const isLockedDate = (date: string) => lockedRanges.some((range) => date >= range.from && date <= range.to);
    const holidayOn = (date: string) => holidays.find((h) => h.holidayDate?.slice(0, 10) === date);

    // Edit mode: seed schedule entries from the stored per-day rows.
    useEffect(() => {
        if (!formData) return;
        lastRangeKeyRef.current = `${form.values.fromDate ?? ''}|${form.values.toDate ?? ''}`;
        setEntries(
            (formData.sched_list?.rows ?? []).map((row) => ({
                kind: 'sched' as const,
                date: (row.laLstDate ?? '').slice(0, 10),
                val: formatVal(row.laSched),
            }))
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData]);

    // Add mode: fetch the initial balance for the preselected leave type.
    useEffect(() => {
        if (!formData || mode !== 'add' || !form.values.leaveType) return;

        let cancelled = false;
        getLeaveBalanceService(form.values.leaveType)
            .then((balance) => {
                if (!cancelled) form.setFieldValue('balance', balance);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, mode]);

    // Date range changed: regenerate per-day entries (Blade SelectDateRange2).
    useEffect(() => {
        const from = form.values.fromDate;
        const to = form.values.toDate;
        if (!from || !to || !formData) return;

        const key = `${from}|${to}`;
        if (key === lastRangeKeyRef.current) return;
        lastRangeKeyRef.current = key;

        const generation = ++generationRef.current;
        setGenerating(true);

        (async () => {
            let empDays = new Set<string>();
            try {
                const rows = await getEmpScheduleService(from, to);
                empDays = new Set(rows.map((r) => r.day).filter(Boolean) as string[]);
            } catch {
                empDays = new Set();
            }

            if (generationRef.current !== generation) return;

            const next: DisplayEntry[] = [];
            const cursor = parseYMD(from);
            const end = parseYMD(to);
            while (cursor <= end) {
                const ds = formatYMD(cursor);
                const dayOfWeek = cursor.getDay();
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                if (!empDays.has(ds) && isWeekend) {
                    cursor.setDate(cursor.getDate() + 1);
                    continue;
                }

                const holiday = holidayOn(ds);
                if (holiday) {
                    next.push({ kind: 'holiday', date: ds, name: holiday.holidayName ?? '' });
                } else {
                    next.push({ kind: 'sched', date: ds, val: '1.00' });
                }

                cursor.setDate(cursor.getDate() + 1);
            }

            setEntries(next);
            setGenerating(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.values.fromDate, form.values.toDate, formData]);

    const schedEntries = entries.filter((e): e is Extract<DisplayEntry, { kind: 'sched' }> => e.kind === 'sched');

    const optionLabel = (date: string, txt: string): string => {
        const holiday = holidayOn(date);
        const jsDay = parseYMD(date).getDay();
        if (holiday) return `Holiday ${txt.slice(-5)}`;
        if (jsDay === 0 || jsDay === 6) return `Rest Day ${txt.slice(-5)}`;
        return txt;
    };

    const handleLeaveTypeChange = async (value: string | null) => {
        form.setFieldValue('leaveType', value ?? '');
        if (!value) return;

        try {
            const balance = await getLeaveBalanceService(value);
            form.setFieldValue('balance', balance);
        } catch {
            toast.error('Failed to fetch leave balance.');
        }
    };

    const buildPayload = (pintMode: 0 | 1): LeaveSubmitPayload | null => {
        if (schedEntries.length === 0) {
            setError('Invalid leave schedule!');
            return null;
        }

        const schedules: LeaveScheduleEntry[] = schedEntries.map((entry, index) => ({
            num: index + 1,
            date: entry.date,
            val: entry.val,
        }));

        return {
            pint_mode: pintMode,
            id: form.values.appIdEnc || '0',
            laType: form.values.leaveType,
            laBalace: form.values.balance,
            location: form.values.location,
            from_date: schedules[0].date,
            to_date: schedules[schedules.length - 1].date,
            reason: form.values.reason.trim(),
            schedules: JSON.stringify(schedules),
        };
    };

    const handleSubmit = async (values: LeaveFormValues) => {
        if (movementLocked) return;
        if (updating) return;
        setError(null);

        if (!values.verify) {
            setError('Please verify that all the information above is correct.');
            return;
        }

        const payload = buildPayload(0);
        if (!payload) return;

        try {
            // Blade step 1 (pint_mode 0): server-side validation only.
            const result = await submitApplication(payload);

            if (result.num !== 0) {
                const message = parseSPErrorMessage(result);
                setError(message);
                return;
            }

            setPendingPayload(payload);
            setConfirmOpen(true);
        } catch {
            setError('Failed to submit the leave application. Please try again.');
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
            setConfirmOpen(false);
            setError('Failed to submit the leave application. Please try again.');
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

    return (
        <>
            <form onSubmit={form.onSubmit(handleSubmit, (errors) =>
{
                const firstError = Object.values(errors)[0];
                if (typeof firstError === 'string') {
                    if (error === firstError) focusValidation();
                    else setError(firstError);
                }
            })}>
                <fieldset disabled={movementLocked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <EmployeeApplicationCardInfo
                    employeeId={user?.identityid != null ? String(user.identityid) : undefined}
                    employeeName={fullname || undefined}
                    costCenter={user?.costName}
                    department={user?.departmentName}
                    applicationNo={selected?.laAppNo != null ? String(selected.laAppNo) : 'N/A'}
                    applicationDate={selected?.laAppDate ?? today}
                />

                {validationMessage && (
                    <Alert
                        ref={validationRef}
                        tabIndex={-1}
                        data-autofocus
                        variant="light"
                        color={error ? 'red' : 'yellow'}
                        icon={<IconInfoCircle size={16} />}
                        mb="lg"
                    >
                        {validationMessage}
                    </Alert>
                )}

                <Card padding="lg" radius={20} withBorder>
                    <div className="space-y-3">
                        <Group grow={isWide}>
                            <Select
                                label="Leave Type"
                                placeholder="Select leave type"
                                searchable
                                data={leaveTypes}
                                disabled={leaveTypes.length === 0}
                                className="w-full"
                                value={form.values.leaveType || null}
                                onChange={handleLeaveTypeChange}
                            />
                            <TextInput label="Leave Balance" className="w-full" readOnly {...form.getInputProps('balance')} />
                        </Group>

                        <Group grow={isWide}>
                            <Select
                                label="Location"
                                placeholder="Select location"
                                searchable
                                data={(formData.locations?.rows ?? []).map((row) => ({
                                    label: row.locationName,
                                    value: row.locationCode,
                                }))}
                                className="w-full"
                                {...form.getInputProps('location')}
                            />
                            <DatePickerInput
                                label="From Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                excludeDate={isLockedDate}
                                {...form.getInputProps('fromDate')}
                            />
                            <DatePickerInput
                                label="To Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                minDate={form.values.fromDate ?? undefined}
                                excludeDate={isLockedDate}
                                {...form.getInputProps('toDate')}
                            />
                        </Group>

                        {generating && <Loader size="xs" />}

                        {entries.map((entry, index) =>
                            entry.kind === 'holiday' ? (
                                <Alert
                                    key={`${entry.date}-${index}`}
                                    variant="light"
                                    color="red"
                                    icon={<IconInfoCircle size={16} />}
                                >
                                    {entry.date} ({entry.name}) — You dont need to file a leave on this holiday date
                                </Alert>
                            ) : (
                                <Group key={`${entry.date}-${index}`} grow align="flex-end" wrap="nowrap">
                                    <div className="flex-1">
                                        <Text fw={700} size="lg">
                                            {entry.date}
                                        </Text>
                                        <Text size="sm" c="dimmed">
                                            {parseYMD(entry.date).toLocaleDateString('en-US', { weekday: 'long' })}
                                        </Text>
                                    </div>
                                    <Select
                                        label="Schedule"
                                        data={(formData.sched_ddl?.rows ?? []).map((row) => ({
                                            label: optionLabel(entry.date, row.txt ?? row.val),
                                            value: row.val,
                                        }))}
                                        value={entry.val}
                                        onChange={(val) =>
                                            setEntries((prev) =>
                                                prev.map((e, i) =>
                                                    i === index && e.kind === 'sched' ? { ...e, val: val ?? e.val } : e
                                                )
                                            )
                                        }
                                    />
                                    <ActionIcon
                                        variant="subtle"
                                        color="red"
                                        aria-label="Remove date"
                                        onClick={() => setEntries((prev) => prev.filter((_, i) => i !== index))}
                                    >
                                        <IconX size={16} />
                                    </ActionIcon>
                                </Group>
                            )
                        )}

                        <div>
                            <Textarea
                                label="Leave Reason"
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
                        disabled={movementLocked || updating || (mode === 'add' && leaveTypes.length === 0)}
                    >
                        {mode === 'add' ? 'Add Application' : 'Save Changes'}
                    </Button>
                </Group>
            </form>

            <Modal
                title={<ModalTitle title="Submit Confirmation" />}
                opened={confirmOpen}
                onExitTransitionEnd={focusValidation}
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

export default LeaveApplicationForm;
