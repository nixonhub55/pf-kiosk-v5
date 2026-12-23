import { useMemo } from 'react';

import { ActionIcon, Box, Button, Divider, Group, NumberInput, Select, Switch, Text, TextInput } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useDisclosure } from '@mantine/hooks';
import { IconPencil } from '@tabler/icons-react';
import { toast } from 'react-hot-toast';

import { isRequiredField } from '@common/helpers';

import { Permissions } from '@features/Auth/constants';
import { usePermission } from '@features/Auth/helpers';
import { useProfileStore } from '@features/Profile/PersonalInformation/store';

import SectionTitle from '@shared/components/common/SectionTitle';
import { useBreakpoint } from '@shared/hooks/useBreakpoint';

const GENDERS = ['Male', 'Female'];
const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Divorced', 'Separated'];
const PAYMENT_TYPES = ['ATM', 'Check', 'Cash'];

const PersonalInformationTabForm = ({ form, requiredFields = [] }: any) => {
    const { can } = usePermission();
    const saveDetails = useProfileStore((s) => s.saveDetails);
    const saving = useProfileStore((s) => s.saving);
    const payrollGroups = useProfileStore((s) => s.details?.payrollgroup);

    const payrollGroupOptions = useMemo(
        () =>
            (payrollGroups ?? []).map((group: any) => ({
                value: String(group.payrollGroupCode ?? ''),
                label: group.payrollGroupName ?? String(group.payrollGroupCode ?? ''),
            })),
        [payrollGroups]
    );

    const handleSave = async () => {
        const values = form.values;
        try {
            const result = await saveDetails({
                firstName: values.firstName,
                middleName: values.middleName,
                lastName: values.lastName,
                suffix: values.suffix,
                birthPlace: values.birthPlace,
                birthdate: values.birthdate,
                age: values.age,
                address: values.address,
                address2: values.address2,
                address3: values.address3,
                citizenship: values.citizenship,
                religion: values.religion,
                gender: values.gender,
                civilStatus: values.civilStatus,
                contactNo: values.contactNo,
                emailAddress: values.emailAddress,
                batchId: values.batchId,
                paymentType: values.paymentType,
                tinNo: values.tinNo,
                BankAccountNo: values.BankAccountNo,
                sssNo: values.sssNo,
                pagibigNo: values.pagibigNo,
                hmoNo: values.hmoNo,
                prcNo: values.prcNo,
                dateIssued: values.dateIssued,
                dateExpired: values.dateExpired,
            });

            if (result.status === 0) {
                toast.success(result.message || 'Profile saved successfully.');
            } else {
                toast.error(result.message || 'Failed to save profile.');
            }
        } catch {
            toast.error('Failed to save profile. Please try again.');
        }
    };

    const validateExactLength = (value: string, length: number, fieldName: string) => {
        const cleaned = value.replace(/\D/g, '');

        if (cleaned.length !== length) {
            toast.error(`${fieldName} must contain exactly ${length} digits.`);
            return false;
        }

        return true;
    };

    const [showModalForm, { open, close }] = useDisclosure(false);

    return (
        <section>
            <Group justify="space-between" align="baseline">
                <SectionTitle title="Personal Information" subtitle="View/Update your personal information" />
            </Group>

            <Divider mb="lg" mt="xs" />

            <Box>
                <Box className="space-y-3">
                    <SectionTitle title="Basic Information" order={5} />
                    <Group grow={useBreakpoint(550)}>
                        <TextInput
                            label="Employee ID"
                            placeholder="Enter Employee ID"
                            disabled
                            rightSection={
                                can(Permissions.Hris.ChangeIdentityId) ? (
                                    <ActionIcon onClick={open}>
                                        <IconPencil size={18} />
                                    </ActionIcon>
                                ) : null
                            }
                            className="w-full"
                            {...form.getInputProps('identityId')}
                        />
                    </Group>

                    <Group grow={useBreakpoint(650)}>
                        <TextInput
                            label="First Name"
                            placeholder="Enter first name"
                            withAsterisk={isRequiredField(requiredFields, 'firstName')}
                            className="w-full"
                            {...form.getInputProps('firstName')}
                        />
                        <TextInput
                            label="Middle Name"
                            placeholder="Enter middle name"
                            withAsterisk={isRequiredField(requiredFields, 'middleName')}
                            className="w-full"
                            {...form.getInputProps('middleName')}
                        />
                        <TextInput
                            label="Last Name"
                            placeholder="Enter last name"
                            withAsterisk={isRequiredField(requiredFields, 'lastName')}
                            className="w-full"
                            {...form.getInputProps('lastName')}
                        />
                    </Group>

                    <Group grow={useBreakpoint(650)}>
                        <Select
                            label="Gender"
                            placeholder="Select gender"
                            searchable
                            data={GENDERS}
                            withAsterisk={isRequiredField(requiredFields, 'gender')}
                            className="w-full"
                            {...form.getInputProps('gender')}
                        />
                        <TextInput
                            label="Suffix"
                            placeholder="Enter suffix"
                            withAsterisk={isRequiredField(requiredFields, 'suffix')}
                            className="w-full"
                            {...form.getInputProps('suffix')}
                        />
                    </Group>

                    <Group grow={useBreakpoint(650)}>
                        <DatePickerInput
                            label="Birthdate"
                            placeholder="Select date"
                            maxDate={new Date()}
                            fullWidth
                            withAsterisk={isRequiredField(requiredFields, 'birthdate')}
                            className="w-full"
                            {...form.getInputProps('birthdate')}
                        />
                        <TextInput
                            label="Place of Birth"
                            placeholder="Enter birth place"
                            withAsterisk={isRequiredField(requiredFields, 'birthPlace')}
                            className="w-full"
                            {...form.getInputProps('birthPlace')}
                        />

                        <NumberInput
                            label="Age"
                            placeholder="Enter age"
                            allowNegative={false}
                            withAsterisk={isRequiredField(requiredFields, 'age')}
                            className="w-full"
                            {...form.getInputProps('age')}
                        />
                    </Group>

                    <Group grow={useBreakpoint(650)}>
                        <TextInput
                            label="Citizenship"
                            placeholder="Enter citizenship"
                            withAsterisk={isRequiredField(requiredFields, 'citizenship')}
                            className="w-full"
                            {...form.getInputProps('citizenship')}
                        />
                        <TextInput
                            label="Religion"
                            placeholder="Enter religion"
                            withAsterisk={isRequiredField(requiredFields, 'religion')}
                            className="w-full"
                            {...form.getInputProps('religion')}
                        />

                        <Select
                            label="Civil Status"
                            placeholder="Select civil status"
                            searchable
                            withAsterisk={isRequiredField(requiredFields, 'civilStatus')}
                            data={CIVIL_STATUSES}
                            className="w-full"
                            {...form.getInputProps('civilStatus')}
                        />
                    </Group>

                    <Group grow={useBreakpoint(550)}>
                        <TextInput
                            label="Contact No."
                            placeholder="Enter contact number"
                            withAsterisk={isRequiredField(requiredFields, 'contactNo')}
                            className="w-full"
                            {...form.getInputProps('contactNo')}
                        />
                        <TextInput
                            label="Email Address"
                            type="email"
                            placeholder="Enter email address"
                            withAsterisk={isRequiredField(requiredFields, 'emailAddress')}
                            className="w-full"
                            {...form.getInputProps('emailAddress')}
                        />
                    </Group>
                </Box>

                <Divider my="xl" />

                <Box className="space-y-3">
                    <SectionTitle title="Address" order={5} />
                    <TextInput
                        label="Present Address"
                        placeholder="Enter present address"
                        withAsterisk={isRequiredField(requiredFields, 'address')}
                        className="w-full"
                        {...form.getInputProps('address')}
                    />
                    <TextInput
                        label="Registered Address"
                        placeholder="Enter registered address"
                        withAsterisk={isRequiredField(requiredFields, 'address2')}
                        className="w-full"
                        {...form.getInputProps('address2')}
                    />
                    <TextInput
                        label="Provincial Address"
                        placeholder="Enter provincial address"
                        withAsterisk={isRequiredField(requiredFields, 'address3')}
                        className="w-full"
                        {...form.getInputProps('address3')}
                    />
                </Box>

                <Divider my="xl" />

                <Box className="space-y-3">
                    <SectionTitle title="Payroll Classification" order={5} />
                    <Group grow={useBreakpoint(650)}>
                        <Select
                            label="Payroll Group"
                            placeholder="Select payroll group"
                            searchable
                            data={payrollGroupOptions}
                            withAsterisk={isRequiredField(requiredFields, 'batchId')}
                            className="w-full"
                            {...form.getInputProps('batchId')}
                        />
                        <Select
                            label="Payment Type"
                            placeholder="Select payment type"
                            data={PAYMENT_TYPES}
                            withAsterisk={isRequiredField(requiredFields, 'paymentType')}
                            className="w-full"
                            {...form.getInputProps('paymentType')}
                        />
                    </Group>
                </Box>

                <Divider my="xl" />

                <Box className="space-y-3">
                    <SectionTitle title="Government IDs" order={5} />
                    <Group grow={useBreakpoint(650)}>
                        <TextInput
                            label="Pag-ibig No."
                            placeholder="Enter Pag-ibig number"
                            withAsterisk={isRequiredField(requiredFields, 'pagibigNo')}
                            {...form.getInputProps('pagibigNo')}
                            onBlur={(e) => {
                                form.getInputProps('pagibigNo').onBlur(e);

                                validateExactLength(e.target.value, 12, 'Pag-ibig Number');
                            }}
                            className="w-full"
                        />

                        <TextInput
                            label="T.I.N."
                            placeholder="Enter TIN number"
                            withAsterisk={isRequiredField(requiredFields, 'tinNo')}
                            {...form.getInputProps('tinNo')}
                            onBlur={(e) => {
                                form.getInputProps('tinNo').onBlur(e);

                                validateExactLength(e.target.value, 14, 'Tax Identification Number');
                            }}
                            className="w-full"
                        />

                    </Group>
                    <Group grow={useBreakpoint(650)}>
                        <TextInput
                            label="SSS No."
                            placeholder="Enter SSS number"
                            withAsterisk={isRequiredField(requiredFields, 'sssNo')}
                            {...form.getInputProps('sssNo')}
                            onBlur={(e) => {
                                form.getInputProps('sssNo').onBlur(e);
                                validateExactLength(e.target.value, 12, 'SSS Number');
                            }}
                            className="w-full"
                        />

                        <TextInput
                            label="HMO No."
                            placeholder="Enter HMO number"
                            withAsterisk={isRequiredField(requiredFields, 'hmoNo')}
                            className="w-full"
                            {...form.getInputProps('hmoNo')}
                        />
                        <TextInput
                            label="PRC No."
                            placeholder="Enter PRC number"
                            withAsterisk={isRequiredField(requiredFields, 'prcNo')}
                            className="w-full"
                            {...form.getInputProps('prcNo')}
                        />
                        <TextInput
                            label="Bank Account No."
                            placeholder="Enter bank account number"
                            withAsterisk={isRequiredField(requiredFields, 'BankAccountNo')}
                            className="w-full"
                            {...form.getInputProps('BankAccountNo')}
                        />
                    </Group>
                </Box>

                <Divider my="xl" />

                <Box className="space-y-3">
                    <SectionTitle title="Document Dates" order={5} />
                    <Group grow={useBreakpoint(850, 550)}>
                        <DatePickerInput
                            label="Date Issued"
                            placeholder="Select date"
                            withAsterisk={isRequiredField(requiredFields, 'dateIssued')}
                            maxDate={new Date()}
                            {...form.getInputProps('dateIssued')}
                            className={useBreakpoint(650) ? 'w-58' : 'w-full'}
                        />
                        <DatePickerInput
                            label="Date Expired"
                            placeholder="Select date"
                            withAsterisk={isRequiredField(requiredFields, 'dateExpired')}
                            {...form.getInputProps('dateExpired')}
                            className={useBreakpoint(650) ? 'w-58' : 'w-full'}
                        />
                    </Group>
                </Box>

                <Divider my="xl" />

                <Group justify="flex-end">
                    <Button loading={saving} disabled={saving} onClick={handleSave}>
                        Save Personal Information
                    </Button>
                </Group>

            </Box>
        </section>
    );
};

export default PersonalInformationTabForm;
