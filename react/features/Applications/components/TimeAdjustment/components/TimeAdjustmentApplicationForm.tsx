import { useState } from 'react';

import { Alert, Button, Card, Checkbox, Group, Loader, Modal, Select, Text, Textarea } from '@mantine/core';
import { DatePickerInput, TimePicker } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconClock, IconInfoCircle, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { parseSPErrorMessage } from '@features/Applications/components/TimeAdjustment/services';
import { useTimeAdjustmentStore } from '@features/Applications/components/TimeAdjustment/store';
import type {
    LockedPeriod,
    TimeAdjustmentFormData,
    TimeAdjustmentFormValues,
    TimeAdjustmentSubmitPayload,
} from '@features/Applications/components/TimeAdjustment/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

type TimeAdjustmentApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<TimeAdjustmentFormValues>;
    formData?: TimeAdjustmentFormData | null;
};

const resource = 'Time Adjustment Application';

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

const TimeAdjustmentApplicationForm = ({ mode, onClose, form, formData }: TimeAdjustmentApplicationFormProps) => {
    const submitApplication = useTimeAdjustmentStore((s) => s.submitApplication);
    const updating = useTimeAdjustmentStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<TimeAdjustmentSubmitPayload | null>(null);

    const selected = formData?.selected_row?.rows?.[0];
    const movementLocked = mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.user_details?.rows?.[0];
    const lockedRanges = (formData?.kiosklocked?.rows ?? [])
        .map((row: LockedPeriod) => ({ from: toYMD(row.from), to: toYMD(row.to) }))
        .filter((range) => range.from && range.to);

    const isLockedDate = (date: string) => lockedRanges.some((range) => date >= range.from && date <= range.to);

    const buildPayload = (pintMode: 0 | 1): TimeAdjustmentSubmitPayload => ({
        pint_mode: pintMode,
        r_id: form.values.appIdEnc || '0',
        r_date: form.values.taDate ?? '',
        r_location: form.values.location,
        r_type: form.values.taType,
        r_time: form.values.taTime,
        r_reason: form.values.reason.trim(),
    });

    const handleSubmit = async (values: TimeAdjustmentFormValues) => {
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
    const appNo = Number(selected?.taAppNo ?? formData.id ?? 0) > 0 ? String(selected?.taAppNo ?? formData.id) : 'N/A';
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
                    applicationNo={appNo}
                    applicationDate={selected?.taAppDate ?? today}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />} mb="lg">
                        {error}
                    </Alert>
                )}

                <Card padding="lg" radius={20} withBorder>
                    <div className="space-y-3">
                        <Group grow={isWide}>
                            <DatePickerInput
                                label="Adjustment Date"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                excludeDate={isLockedDate}
                                {...form.getInputProps('taDate')}
                            />
                            <Select
                                label="Adjustment Type"
                                placeholder="Select type"
                                searchable
                                data={(formData.in_out?.rows ?? []).map((row) => ({
                                    label: row.val,
                                    value: row.val,
                                }))}
                                className="w-full"
                                {...form.getInputProps('taType')}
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
                        </Group>

                        <Group grow={isWide}>
                            <TimePicker
                                label="Time"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('taTime')}
                            />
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
                        </Group>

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

export default TimeAdjustmentApplicationForm;
