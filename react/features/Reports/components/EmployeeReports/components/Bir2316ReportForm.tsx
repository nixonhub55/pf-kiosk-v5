import { useState } from 'react';

import { Alert, Box, Button, Group, Select, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconInfoCircle, IconReport } from '@tabler/icons-react';

import { useBreakpoint } from '@shared/hooks/useBreakpoint';

import { openReportLink } from '../hooks/openReportLink';
import { useSignatories } from '../hooks/useSignatories';
import { createBir2316LinkService, getReportApiErrorMessage } from '../services';

type Bir2316FormValues = {
    taxYear: string;
    signatory: string;
};

const Bir2316ReportForm = () => {
    const isWide = useBreakpoint(700);
    const { options, fetching } = useSignatories();

    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const form = useForm<Bir2316FormValues>({
        initialValues: {
            taxYear: '',
            signatory: '',
        },
        validate: (values) => {
            if (!values.taxYear) return { taxYear: 'Please enter tax year.', signatory: null };

            const year = Number(values.taxYear);
            if (!Number.isInteger(year) || year < 1900 || year > 2100) {
                return { taxYear: 'Enter a valid tax year.', signatory: null };
            }

            return { taxYear: null, signatory: null };
        },
    });

    const handleSubmit = form.onSubmit(async (values) => {
        setError(null);
        setSubmitting(true);

        try {
            await openReportLink(() =>
                createBir2316LinkService({
                    taxYear: values.taxYear,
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
                    <TextInput
                        label="Tax Year"
                        placeholder="e.g. 2025"
                        type="number"
                        min={1900}
                        max={2100}
                        {...form.getInputProps('taxYear')}
                    />
                    <Select
                        label="Select Signatory"
                        placeholder="Choose..."
                        data={options}
                        searchable
                        clearable
                        disabled={fetching}
                        {...form.getInputProps('signatory')}
                    />
                </Group>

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

export default Bir2316ReportForm;
