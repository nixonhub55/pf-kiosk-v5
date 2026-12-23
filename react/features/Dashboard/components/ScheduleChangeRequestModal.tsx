import { useEffect, useState } from 'react';

import { Alert, Center, Loader, Modal } from '@mantine/core';
import { useForm } from '@mantine/form';
import { isAxiosError } from 'axios';

import SCApplicationForm from '@features/Applications/components/ScheduleChange/components/SCApplicationForm';
import { getScheduleChangeFormService } from '@features/Applications/components/ScheduleChange/services';
import type {
    ScheduleChangeFormData,
    ScheduleChangeFormValues,
} from '@features/Applications/components/ScheduleChange/types';

import type { DashboardScheduleEvent } from '@features/Dashboard/types';

type Props = {
    event: DashboardScheduleEvent;
    onClose: () => void;
    onSaved: () => void;
};

const CalendarScheduleChangeForm = ({
    data,
    onClose,
    onSaved,
}: {
    data: ScheduleChangeFormData;
    onClose: () => void;
    onSaved: () => void;
}) => {
    const request = data.sched_details.rows[0];
    const form = useForm<ScheduleChangeFormValues>({
        initialValues: {
            appIdEnc: data.request_token ?? '0',
            scSchedule: request?.scSchedule != null ? String(request.scSchedule) : '0',
            reason: request?.scReason ?? '',
            verify: false,
        },
        validate: {
            scSchedule: (value) => (value && value !== '0' ? null : 'Requested schedule is required'),
        },
    });

    return <SCApplicationForm form={form} formData={data} onClose={onClose} onSaved={onSaved} />;
};

const ScheduleChangeRequestModal = ({ event, onClose, onSaved }: Props) => {
    const [data, setData] = useState<ScheduleChangeFormData | null>(null);
    const [error, setError] = useState<string | null>(null);
    const date = event.date.slice(0, 10);

    useEffect(() => {
        let cancelled = false;

        getScheduleChangeFormService('0', date)
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((failure: unknown) => {
                if (cancelled) return;
                const message = isAxiosError<{ message?: string }>(failure) ? failure.response?.data?.message : null;
                setError(message || 'The schedule change form could not be loaded.');
            });

        return () => {
            cancelled = true;
        };
    }, [date]);

    return (
        <Modal opened onClose={onClose} title="Schedule Change Request" centered size="lg" withCloseButton={false}>
            {error ? (
                <Alert color="red" role="alert">
                    {error}
                </Alert>
            ) : data ? (
                <CalendarScheduleChangeForm data={data} onClose={onClose} onSaved={onSaved} />
            ) : (
                <Center py="xl">
                    <Loader aria-label="Loading schedule change form" />
                </Center>
            )}
        </Modal>
    );
};

export default ScheduleChangeRequestModal;
