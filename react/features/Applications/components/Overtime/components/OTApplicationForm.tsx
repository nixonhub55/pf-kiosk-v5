import { useMemo, useState } from 'react';

import { Alert, Button, Card, Checkbox, Group, Loader, Modal, Select, Text, Textarea, TextInput } from '@mantine/core';
import { DatePickerInput, TimePicker } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconClock, IconInfoCircle, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { parseSPErrorMessage } from '@features/Applications/components/Overtime/services';
import { useOvertimeStore } from '@features/Applications/components/Overtime/store';
import type {
    LockedPeriod,
    OvertimeFormData,
    OvertimeFormValues,
    OvertimeSubmitPayload,
} from '@features/Applications/components/Overtime/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

type OTApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<OvertimeFormValues>;
    formData?: OvertimeFormData | null;
};

const resource = 'Overtime Application';

// Locked periods arrive as d/m/Y (Blade datepicker); normalize to Y-m-d so
// they can be compared lexicographically with DatePickerInput string values.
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

const timeToMinutes = (time: string): number => {
    const [hours, minutes] = (time ?? '').split(':').map(Number);
    return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : 0;
};

// Blade time_validator(): (ToDate+ToTime) - (FromDate+FromTime) - break.
export const computeTotalTime = (values: OvertimeFormValues): string => {
    if (!values.otFrom || !values.otTo || !values.otTimeFrom || !values.otTimeTo) return '00:00';

    const start = new Date(`${values.otFrom}T${values.otTimeFrom}:00`).getTime();
    const end = new Date(`${values.otTo}T${values.otTimeTo}:00`).getTime();
    const netMinutes = Math.round((end - start) / 60000) - timeToMinutes(values.otBreak);

    if (!Number.isFinite(netMinutes) || netMinutes <= 0) return '00:00';

    const hours = Math.floor(netMinutes / 60).toString().padStart(2, '0');
    const mins = (netMinutes % 60).toString().padStart(2, '0');
    return `${hours}:${mins}`;
};

const OTApplicationForm = ({ mode, onClose, form, formData }: OTApplicationFormProps) => {
    const submitApplication = useOvertimeStore((s) => s.submitApplication);
    const updating = useOvertimeStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<OvertimeSubmitPayload | null>(null);

    const selected = formData?.overtime?.rows?.[0];
    const movementLocked = mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.user_details?.rows?.[0];
    const lockedRanges = (formData?.kiosklocked?.rows ?? [])
        .map((row: LockedPeriod) => ({ from: toYMD(row.from), to: toYMD(row.to) }))
        .filter((range) => range.from && range.to);

    const isLockedDate = (date: string) => lockedRanges.some((range) => date >= range.from && date <= range.to);

    const totalTime = useMemo(() => computeTotalTime(form.values), [form.values]);

    const buildPayload = (pintMode: 0 | 1): OvertimeSubmitPayload => ({
        pint_mode: pintMode,
        otAppNo: form.values.appIdEnc || '0',
        ot_type: form.values.otType,
        ot_location: form.values.location,
        ot_date: form.values.otDate ?? '',
        ot_from: form.values.otFrom ?? '',
        ot_to: form.values.otTo ?? '',
        ot_tot_break: form.values.otBreak,
        ot_time_from: form.values.otTimeFrom,
        ot_time_to: form.values.otTimeTo,
        time_tot: computeTotalTime(form.values),
        Remarks: form.values.reason.trim(),
    });

    const handleSubmit = async (values: OvertimeFormValues) => {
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

    return (
        <>
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <fieldset disabled={movementLocked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <EmployeeApplicationCardInfo
                    employeeId={user?.identityid != null ? String(user.identityid) : undefined}
                    employeeName={fullname || undefined}
                    costCenter={user?.costName}
                    department={user?.departmentName}
                    applicationNo={selected?.otAppNo != null ? String(selected.otAppNo) : 'N/A'}
                    applicationDate={selected?.otAppDate ?? today}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />} mb="lg">
                        {error}
                    </Alert>
                )}

                <Card padding="lg" radius={20} withBorder>
                    <div className="space-y-3">
                        <Group grow={isWide}>
                            <Select
                                label="Overtime Type"
                                placeholder="Select overtime type"
                                searchable
                                data={(formData.ot_types?.rows ?? []).map((row) => ({
                                    label: row.val,
                                    value: row.val,
                                }))}
                                className="w-full"
                                {...form.getInputProps('otType')}
                            />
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
                                label="Overtime Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                excludeDate={isLockedDate}
                                {...form.getInputProps('otDate')}
                            />
                        </Group>

                        <Group grow={isWide}>
                            <DatePickerInput
                                label="From Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                excludeDate={isLockedDate}
                                {...form.getInputProps('otFrom')}
                            />
                            <DatePickerInput
                                label="To Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                minDate={form.values.otFrom ?? undefined}
                                excludeDate={isLockedDate}
                                {...form.getInputProps('otTo')}
                            />
                            <TimePicker
                                label="Total No. of Break Time"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('otBreak')}
                            />
                        </Group>

                        <Group grow={isWide}>
                            <TimePicker
                                label="From Time"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('otTimeFrom')}
                            />
                            <TimePicker
                                label="To Time"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('otTimeTo')}
                            />
                            <TextInput label="Total Time" className="w-full" readOnly value={totalTime} />
                        </Group>

                        <div>
                            <Textarea
                                label="OT Remarks"
                                description="Please add your remarks."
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

export default OTApplicationForm;
