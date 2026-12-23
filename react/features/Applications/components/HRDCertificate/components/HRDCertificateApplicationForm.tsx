import { useState } from 'react';

import { Alert, Button, Card, Divider, Grid, Group, Loader, Modal, Paper, Radio, Stack, TextInput } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import {
    IconCheckFilled,
    IconCreditCard,
    IconEPassport,
    IconFileDescription,
    IconHospital,
    IconInfoCircle,
    IconLogicAnd,
    IconX,
} from '@tabler/icons-react';
import toast from 'react-hot-toast';

import EmployeeApplicationCardInfo from '@features/Applications/components/EmployeeApplicationCardInfo';
import CertificateRadioOption from '@features/Applications/components/HRDCertificate/components/CertificateRadioOption';
import PurposeOption from '@features/Applications/components/HRDCertificate/components/PurposeOption';
import { buildSubmitPayload, certTypeOptions } from '@features/Applications/components/HRDCertificate/helpers';
import { parseSPErrorMessage } from '@features/Applications/components/HRDCertificate/services';
import { useHrdCertificateStore } from '@features/Applications/components/HRDCertificate/store';
import type {
    HrdCertificateFormData,
    HrdCertificateFormValues,
    HrdCertificateSubmitPayload,
} from '@features/Applications/components/HRDCertificate/types';

import { ApprovalWizard, hasApprovalMovement } from '@shared/components/common/ApprovalWizard';
import ModalTitle from '@shared/components/common/ModalTitle';
import SectionTitle from '@shared/components/common/SectionTitle';
import type { ModalMode } from '@shared/types';

type HrdCertificateApplicationFormProps = {
    mode: ModalMode;
    onClose: () => void;
    form: UseFormReturnType<HrdCertificateFormValues>;
    formData?: HrdCertificateFormData | null;
    readOnly?: boolean;
};

const resource = 'HRD Certificate Application';

const HrdCertificateApplicationForm = ({ mode, onClose, form, formData, readOnly = false }: HrdCertificateApplicationFormProps) => {
    const submitApplication = useHrdCertificateStore((s) => s.submitApplication);
    const updating = useHrdCertificateStore((s) => s.updating);
    const [error, setError] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<HrdCertificateSubmitPayload | null>(null);

    const selected = formData?.app_details?.rows?.[0];
    const movementLocked = readOnly || (mode === 'edit' && hasApprovalMovement(formData?.wizard?.rows, selected));

    const user = formData?.user_details?.rows?.[0];

    const employeeName =
        selected?.name ??
        selected?.fullName ??
        user?.FullName ??
        [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ');

    // Blade clears the related free-text fields when a purpose is unchecked.
    const togglePurpose = (field: 'creditCard' | 'visa' | 'loan' | 'idApplication' | 'otherPurpose') => {
        const next = !form.values[field];
        form.setFieldValue(field, next);

        if (next) return;

        if (field === 'creditCard') form.setFieldValue('creditCardBank', '');
        if (field === 'visa') {
            form.setFieldValue('visaCountry', '');
            form.setFieldValue('visaForWhose', '');
            form.setFieldValue('visaForWhoseOther', '');
            form.setFieldValue('visaKind', '');
            form.setFieldValue('visaKindOther', '');
        }
        if (field === 'loan') form.setFieldValue('loanInstitution', '');
        if (field === 'idApplication') {
            form.setFieldValue('idHospital', '');
            form.setFieldValue('idRecipient', '');
        }
        if (field === 'otherPurpose') form.setFieldValue('otherPurposeDetail', '');
    };

    const handleSubmit = async (values: HrdCertificateFormValues) => {
        if (movementLocked) return;
        if (updating) return;
        setError(null);

        try {
            // Blade step 1 (pint_mode 0): server-side validation only.
            const payload = buildSubmitPayload(values, 0);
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

    if (!formData) {
        return (
            <Group justify="center" py="xl">
                <Loader size="sm" />
            </Group>
        );
    }

    const purposesDisabled = !form.values.certType;

    return (
        <>
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <fieldset disabled={movementLocked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <EmployeeApplicationCardInfo
                    employeeId={
                        selected?.identityID ??
                        (user?.identityid != null ? String(user.identityid) : undefined)
                    }
                    employeeName={employeeName}
                    costCenter={selected?.costCenter ?? user?.costName}
                    department={selected?.department ?? user?.departmentName}
                    applicationNo={selected?.appNo != null ? String(selected.appNo) : 'N/A'}
                    applicationDate={selected?.requestDate ?? new Date().toISOString().slice(0, 10)}
                />

                {!readOnly && error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />} mb="lg">
                        {error}
                    </Alert>
                )}

                <Stack gap="lg">
                    <Card padding="lg" radius={20} withBorder>
                        <DatePickerInput
                            label="Date Needed"
                            placeholder="Select date"
                            valueFormat="YYYY-MM-DD"
                            required
                            {...form.getInputProps('dateNeeded')}
                        />
                    </Card>

                    <Card padding="lg" radius={20} withBorder>
                        <SectionTitle
                            title="Certificate Requested"
                            subtitle="Select the certificate you need."
                            mb="md"
                        />
                        <Divider mb="md" />

                        <Radio.Group required {...form.getInputProps('certType')}>
                            <Stack gap="sm">
                                {certTypeOptions.map((option) => (
                                    <CertificateRadioOption
                                        key={option.value}
                                        value={option.value as string}
                                        label={option.label}
                                        description={option.description}
                                    />
                                ))}
                            </Stack>
                        </Radio.Group>

                        {form.values.certType === 'checkOC' && (
                            <TextInput
                                label="Please specify"
                                placeholder="Certificate name"
                                mt="md"
                                {...form.getInputProps('certOtherDetail')}
                            />
                        )}
                    </Card>

                    <Card padding="lg" radius={20} withBorder>
                        <SectionTitle
                            title="Purpose of Request"
                            subtitle={
                                purposesDisabled
                                    ? 'Select a certificate above to choose its purpose.'
                                    : 'Check the purpose and provide the corresponding information.'
                            }
                            mb="md"
                        />
                        <Divider mb="md" />

                        <Stack gap="sm">
                            <PurposeOption
                                icon={<IconCreditCard size={21} />}
                                label="Credit card application"
                                description="For a bank or credit card application"
                                checked={form.values.creditCard}
                                disabled={purposesDisabled}
                                onChange={() => togglePurpose('creditCard')}
                            />
                            {form.values.creditCard && (
                                <Paper withBorder p="md" radius="md" ml={{ base: 0, sm: 40 }}>
                                    <TextInput
                                        label="Name of bank or credit card company"
                                        placeholder="Enter company name"
                                        {...form.getInputProps('creditCardBank')}
                                    />
                                </Paper>
                            )}

                            <PurposeOption
                                icon={<IconEPassport size={21} />}
                                label="Visa application"
                                description="For travel, immigration, or visa requirements"
                                checked={form.values.visa}
                                disabled={purposesDisabled}
                                onChange={() => togglePurpose('visa')}
                            />
                            {form.values.visa && (
                                <Paper withBorder p="md" radius="md" ml={{ base: 0, sm: 40 }}>
                                    <Stack gap="lg">
                                        <TextInput
                                            label="Specify country"
                                            placeholder="Country"
                                            {...form.getInputProps('visaCountry')}
                                        />

                                        <Grid>
                                            <Grid.Col span={{ base: 12, md: 6 }}>
                                                <Radio.Group label="For whose application" required {...form.getInputProps('visaForWhose')}>
                                                    <Stack gap="sm" mt="xs">
                                                        <Radio value="checkEmp" label="Employee" />
                                                        <Radio value="checkSP" label="Spouse" />
                                                        <Radio
                                                            value="checkSPE"
                                                            label="Others (pls. specify)"
                                                        />
                                                        {form.values.visaForWhose === 'checkSPE' && (
                                                            <TextInput
                                                                size="sm"
                                                                placeholder="Please specify"
                                                                {...form.getInputProps('visaForWhoseOther')}
                                                            />
                                                        )}
                                                    </Stack>
                                                </Radio.Group>
                                            </Grid.Col>

                                            <Grid.Col span={{ base: 12, md: 6 }}>
                                                <Radio.Group label="Kind of visa" required {...form.getInputProps('visaKind')}>
                                                    <Stack gap="sm" mt="xs">
                                                        <Radio value="checkTR" label="Tourist" />
                                                        <Radio value="checkIM" label="Immigrant" />
                                                        <Radio
                                                            value="checkSPE2"
                                                            label="Others (pls. specify)"
                                                        />
                                                        {form.values.visaKind === 'checkSPE2' && (
                                                            <TextInput
                                                                size="sm"
                                                                placeholder="Please specify"
                                                                {...form.getInputProps('visaKindOther')}
                                                            />
                                                        )}
                                                    </Stack>
                                                </Radio.Group>
                                            </Grid.Col>
                                        </Grid>
                                    </Stack>
                                </Paper>
                            )}

                            <PurposeOption
                                icon={<IconLogicAnd size={21} />}
                                label="Loan application"
                                description="For a bank or financing institution"
                                checked={form.values.loan}
                                disabled={purposesDisabled}
                                onChange={() => togglePurpose('loan')}
                            />
                            {form.values.loan && (
                                <Paper withBorder p="md" radius="md" ml={{ base: 0, sm: 40 }}>
                                    <TextInput
                                        label="Name of financing institution"
                                        placeholder="Enter financing institution"
                                        {...form.getInputProps('loanInstitution')}
                                    />
                                </Paper>
                            )}

                            <PurposeOption
                                icon={<IconHospital size={21} />}
                                label="ID Application with Hospital/Outlet"
                                description="For hospital or outlet identification requirements"
                                checked={form.values.idApplication}
                                disabled={purposesDisabled}
                                onChange={() => togglePurpose('idApplication')}
                            />
                            {form.values.idApplication && (
                                <Paper withBorder p="md" radius="md" ml={{ base: 0, sm: 40 }}>
                                    <Stack gap="md">
                                        <TextInput
                                            label="Hospital"
                                            placeholder="Enter hospital or outlet"
                                            {...form.getInputProps('idHospital')}
                                        />
                                        <TextInput
                                            label="To whom letter should be addressed"
                                            placeholder="Enter recipient"
                                            {...form.getInputProps('idRecipient')}
                                        />
                                    </Stack>
                                </Paper>
                            )}

                            <PurposeOption
                                icon={<IconFileDescription size={21} />}
                                label="Other purpose"
                                description="Specify another purpose"
                                checked={form.values.otherPurpose}
                                disabled={purposesDisabled}
                                onChange={() => togglePurpose('otherPurpose')}
                            />
                            {form.values.otherPurpose && (
                                <Paper withBorder p="md" radius="md" ml={{ base: 0, sm: 40 }}>
                                    <TextInput
                                        label="Please specify"
                                        placeholder="Purpose"
                                        {...form.getInputProps('otherPurposeDetail')}
                                    />
                                </Paper>
                            )}
                        </Stack>
                    </Card>
                </Stack>

                </fieldset>
                {movementLocked && <Alert color="yellow">An approver has already acted on this application. It cannot be edited.</Alert>}
                <ApprovalWizard steps={formData.wizard?.rows} />

                {!readOnly && <Group className="mt-5" grow>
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
                </Group>}
            </form>

            {!readOnly && <Modal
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
            </Modal>}
        </>
    );
};

export default HrdCertificateApplicationForm;
