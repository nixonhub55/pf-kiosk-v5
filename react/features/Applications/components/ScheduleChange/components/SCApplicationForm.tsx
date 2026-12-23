import { useState } from 'react';

import { Alert, Button, Card, Checkbox, Group, Loader, Modal, Select, Textarea, TextInput } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconInfoCircle, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { parseSPErrorMessage } from '@features/Applications/components/ScheduleChange/services';
import { useScheduleChangeStore } from '@features/Applications/components/ScheduleChange/store';
import type {
    ScheduleChangeFormData,
    ScheduleChangeFormValues,
    ScheduleChangeSubmitPayload,
} from '@features/Applications/components/ScheduleChange/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';

type SCApplicationFormProps = {
    onClose: () => void;
    onSaved?: () => void;
    form: UseFormReturnType<ScheduleChangeFormValues>;
    formData?: ScheduleChangeFormData | null;
};

const resource = 'Schedule Change Application';

const SCApplicationForm = ({ onClose, onSaved, form, formData }: SCApplicationFormProps) => {
    const submitApplication = useScheduleChangeStore((s) => s.submitApplication);
    const updating = useScheduleChangeStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<ScheduleChangeSubmitPayload | null>(null);

    const selected = formData?.sched_details?.rows?.[0];
    const movementLocked = form.values.appIdEnc !== '0' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.user_details?.rows?.[0];
    const scheduleDate = formData?.schedule_date;
    const creating = Boolean(scheduleDate && form.values.appIdEnc === '0');

    const buildPayload = (pintMode: 0 | 1): ScheduleChangeSubmitPayload => ({
        pint_mode: pintMode,
        appNo: form.values.appIdEnc || '0',
        r_Day: creating ? (scheduleDate ?? '') : '',
        r_scSchedule: form.values.scSchedule,
        r_scReason: form.values.reason.trim(),
    });

    const handleSubmit = async (values: ScheduleChangeFormValues) => {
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
            onSaved?.();
            toast.success(creating ? resource + ' submitted successfully' : resource + ' updated successfully');
        } catch {
            toast.error(`Failed to submit ${resource}. Please try again.`);
        }
    };

    if (!formData) {
        return (
            <Group justify="center" py="xl">
                <Loader size="sm" />
            </Group>
        );
    }

    return (
        <>
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <fieldset disabled={movementLocked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <EmployeeApplicationCardInfo
                    employeeId={selected?.scID != null ? String(selected.scID) : user?.identityid != null ? String(user.identityid) : undefined}
                    employeeName={selected?.scName ?? [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ')}
                    costCenter={selected?.center ?? user?.costName}
                    department={selected?.department ?? user?.departmentName}
                    applicationNo={selected?.scAppNo != null ? String(selected.scAppNo) : 'N/A'}
                    applicationDate={selected?.scAppDate}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />} mb="lg">
                        {error}
                    </Alert>
                )}

                <Card padding="lg" radius={20} withBorder>
                    <div className="space-y-3">
                        <Group grow>
                            {scheduleDate && <TextInput label="Schedule Change Date" readOnly value={scheduleDate} />}
                            <TextInput label="Payroll Period" readOnly value={selected?.scPayrollPeriod ?? ''} />
                        </Group>

                        <Group grow>
                            <TextInput label="Previous Schedule" readOnly value={selected?.scPreviousSched ?? ''} />
                            <Select
                                label="Requested Schedule"
                                placeholder="Select Schedule name"
                                searchable
                                data={[
                                    { label: 'Select Schedule name', value: '0' },
                                    ...(formData.schedules?.rows ?? []).map((row) => ({
                                        label: row.scheduleName,
                                        value: String(row.scheduleCode),
                                    })),
                                ]}
                                {...form.getInputProps('scSchedule')}
                            />
                        </Group>

                        <Textarea label="Reason" autosize minRows={2} {...form.getInputProps('reason')} />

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
                        {creating ? 'Submit Request' : 'Save Changes'}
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

export default SCApplicationForm;
