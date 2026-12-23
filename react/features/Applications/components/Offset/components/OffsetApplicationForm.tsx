import { useState } from 'react';

import {
    ActionIcon,
    Alert,
    Button,
    Card,
    Checkbox,
    Group,
    Loader,
    Modal,
    Select,
    Table,
    Text,
    Textarea,
    TextInput,
} from '@mantine/core';
import { DatePickerInput, TimePicker } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconCheckFilled, IconClock, IconInfoCircle, IconSearch, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import { parseSPErrorMessage } from '@features/Applications/components/Offset/services';
import { useOffsetStore } from '@features/Applications/components/Offset/store';
import type {
    LockedPeriod,
    OffsetFormData,
    OffsetFormValues,
    OffsetSubmitPayload,
} from '@features/Applications/components/Offset/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';
import type { ModalMode } from '@shared/types';

type OffsetApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<OffsetFormValues>;
    formData?: OffsetFormData | null;
};

const resource = 'Offset Application';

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

const OffsetApplicationForm = ({ mode, onClose, form, formData }: OffsetApplicationFormProps) => {
    const submitApplication = useOffsetStore((s) => s.submitApplication);
    const updating = useOffsetStore((s) => s.updating);
    const refList = useOffsetStore((s) => s.refList);
    const fetchingRefList = useOffsetStore((s) => s.fetchingRefList);
    const fetchRefList = useOffsetStore((s) => s.fetchRefList);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<OffsetSubmitPayload | null>(null);
    const [showRefList, setShowRefList] = useState(false);

    const selected = formData?.app_details?.rows?.[0];
    const movementLocked = mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected);

    const user = formData?.identityid?.rows?.[0];
    const lockedRanges = (formData?.kiosklocked?.rows ?? [])
        .map((row: LockedPeriod) => ({ from: toYMD(row.from), to: toYMD(row.to) }))
        .filter((range) => range.from && range.to);

    const isLockedDate = (date: string) => lockedRanges.some((range) => date >= range.from && date <= range.to);

    const toggleRefList = async () => {
        if (!showRefList && refList.length === 0) {
            try {
                await fetchRefList();
            } catch {
                toast.error('Failed to load reference list.');
            }
        }
        setShowRefList((open) => !open);
    };

    const pickReference = (biometricsIn?: string, biometricsOut?: string) => {
        form.setFieldValue('reference', `From: ${biometricsIn ?? ''} To: ${biometricsOut ?? ''}`);
        setShowRefList(false);
    };

    const buildPayload = (pintMode: 0 | 1): OffsetSubmitPayload => ({
        pint_mode: pintMode,
        r_osAppNo: form.values.appIdEnc || '0',
        r_osTimeFrom: form.values.osTimeFrom,
        r_osTimeTo: form.values.osTimeTo,
        r_osDateFrom: form.values.osDateFrom ?? '',
        r_osDateTo: form.values.osDateTo ?? '',
        r_osReason: form.values.reason.trim(),
        r_Reference: form.values.reference,
        r_location: form.values.location,
    });

    const handleSubmit = async (values: OffsetFormValues) => {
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
            toast.success(mode === 'add' ? `${resource} submitted successfully` : `${resource} updated successfully`);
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
                    applicationNo={selected?.osAppNo != null ? String(selected.osAppNo) : 'N/A'}
                    applicationDate={selected?.osAppDate ?? today}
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
                                label="Offset Date From"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                excludeDate={isLockedDate}
                                {...form.getInputProps('osDateFrom')}
                            />
                            <DatePickerInput
                                label="Offset Date To"
                                placeholder="Select date"
                                valueFormat="YYYY-MM-DD"
                                className="w-full"
                                clearable
                                minDate={form.values.osDateFrom ?? undefined}
                                excludeDate={isLockedDate}
                                {...form.getInputProps('osDateTo')}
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
                                label="Time From"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('osTimeFrom')}
                            />
                            <TimePicker
                                label="Time To"
                                withDropdown
                                format="24h"
                                rightSection={<IconClock size={18} />}
                                className="w-full"
                                {...form.getInputProps('osTimeTo')}
                            />
                        </Group>

                        <div>
                            <Textarea
                                label="Remarks"
                                description="include the date to be offset. Please use YYY-MM-DD format."
                                maxLength={200}
                                autosize
                                minRows={2}
                                {...form.getInputProps('reason')}
                            />
                            <Text size="xs" c="dimmed" ta="right">
                                {form.values.reason?.length ?? 0} / 200
                            </Text>
                        </div>

                        <div>
                            <Group wrap="nowrap" align="flex-end">
                                <TextInput
                                    label="Reference"
                                    description="Reference DTR"
                                    placeholder="Pick from reference list"
                                    className="flex-1"
                                    readOnly
                                    {...form.getInputProps('reference')}
                                />
                                <ActionIcon
                                    variant="light"
                                    size="lg"
                                    aria-label="Search reference"
                                    loading={fetchingRefList}
                                    onClick={toggleRefList}
                                >
                                    <IconSearch size={18} />
                                </ActionIcon>
                            </Group>

                            {showRefList && (
                                <div className="mt-3 border rounded-lg">
                                    <Table.ScrollContainer minWidth={500}>
                                        <Table highlightOnHover verticalSpacing="xs">
                                            <Table.Thead>
                                                <Table.Tr>
                                                    <Table.Th>Date</Table.Th>
                                                    <Table.Th>Day</Table.Th>
                                                    <Table.Th>Biometrics In</Table.Th>
                                                    <Table.Th>Biometrics Out</Table.Th>
                                                </Table.Tr>
                                            </Table.Thead>
                                            <Table.Tbody>
                                                {refList.length > 0 ? (
                                                    refList.map((row, index) => (
                                                        <Table.Tr
                                                            key={index}
                                                            style={{ cursor: 'pointer' }}
                                                            onClick={() =>
                                                                pickReference(row.biometricsIn, row.biometricsOut)
                                                            }
                                                        >
                                                            <Table.Td>{row.date}</Table.Td>
                                                            <Table.Td>{row.day}</Table.Td>
                                                            <Table.Td>{row.biometricsIn}</Table.Td>
                                                            <Table.Td>{row.biometricsOut}</Table.Td>
                                                        </Table.Tr>
                                                    ))
                                                ) : (
                                                    <Table.Tr>
                                                        <Table.Td colSpan={4}>
                                                            <Text c="dimmed" ta="center" py="sm">
                                                                No records found
                                                            </Text>
                                                        </Table.Td>
                                                    </Table.Tr>
                                                )}
                                            </Table.Tbody>
                                        </Table>
                                    </Table.ScrollContainer>
                                </div>
                            )}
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

export default OffsetApplicationForm;
