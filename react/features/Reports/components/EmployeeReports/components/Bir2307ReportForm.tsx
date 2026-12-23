import { useState } from 'react';

import { Alert, Box, Button, Group, Select, Stack } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { IconInfoCircle, IconReport } from '@tabler/icons-react';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

import { openReportLink } from '../hooks/openReportLink';
import { useSignatories } from '../hooks/useSignatories';
import { createTwentyReportLinkService, getReportApiErrorMessage } from '../services';

type TwentyReportFormValues = {
    dateFrom: string;
    dateTo: string;
    signatory: string;
};

const Bir2307ReportForm = () => {
    const isWide = useBreakpoint(700);
    const { options, fetching } = useSignatories();

    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const form = useForm<TwentyReportFormValues>({
        initialValues: {
            dateFrom: '',
            dateTo: '',
            signatory: '',
        },
        validate: (values) => ({
            dateFrom: values.dateFrom ? null : 'Please enter date from.',
            dateTo: !values.dateTo
                ? 'Please enter date to.'
                : values.dateFrom && values.dateTo < values.dateFrom
                  ? 'Date to must be on or after date from.'
                  : null,
        }),
    });

    const handleSubmit = form.onSubmit(async (values) => {
        setError(null);
        setSubmitting(true);

        try {
            await openReportLink(() =>
                createTwentyReportLinkService({
                    dateFrom: values.dateFrom,
                    dateTo: values.dateTo,
                    signatory: values.signatory || undefined,
                })
            );
        } catch (submitError) {
            setError(getReportApiErrorMessage(submitError));
        } finally {
            setSubmitting(false);
        }
    });

    return (
        <Box component="form" onSubmit={handleSubmit}>
            <Stack gap="lg">
                <Group align="flex-end" wrap={isWide ? 'nowrap' : 'wrap'} grow>
                    <DatePickerInput
                        label="Date From"
                        placeholder="Select date"
                        valueFormat="YYYY-MM-DD"
                        clearable
                        value={form.values.dateFrom || null}
                        onChange={(value) => form.setFieldValue('dateFrom', value ?? '')}
                        error={form.errors.dateFrom}
                    />
                    <DatePickerInput
                        label="Date To"
                        placeholder="Select date"
                        valueFormat="YYYY-MM-DD"
                        clearable
                        value={form.values.dateTo || null}
                        onChange={(value) => form.setFieldValue('dateTo', value ?? '')}
                        error={form.errors.dateTo}
                    />
                </Group>

                <Select
                    label="Select Signatory"
                    placeholder="Choose..."
                    data={options}
                    searchable
                    clearable
                    disabled={fetching}
                    {...form.getInputProps('signatory')}
                />

                {error && (
                    <Alert variant="light" color="red" icon={<IconInfoCircle size={16} />}>
                        {error}
                    </Alert>
                )}

                <Group>
                    <Button type="submit" loading={submitting} leftSection={<IconReport size={16} />}>
                        Generate Report
                    </Button>
                </Group>
            </Stack>
        </Box>
    );
};

export default Bir2307ReportForm;
