import { useEffect, useState } from 'react';

import { Alert, Button, Group, Modal, Select, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconMapPin } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import { submitDtrService } from '@features/Dashboard/services/dashboard.service';
import type { DashboardDtrTypeOption } from '@features/Dashboard/types';

type AddDtrModalProps = {
    opened: boolean;
    types: DashboardDtrTypeOption[];
    onClose: () => void;
    /** Called after a successful submit so the biometrics list refreshes. */
    onSubmitted: () => void;
};

const GEO_ERROR_MESSAGES: Record<number, string> = {
    [GeolocationPositionError.PERMISSION_DENIED]: 'User denied the request for Geolocation.',
    [GeolocationPositionError.POSITION_UNAVAILABLE]: 'Location information is unavailable.',
    [GeolocationPositionError.TIMEOUT]: 'The request to get user location timed out.',
};

/**
 * Online DTR entry (Blade: AddDTR modal / add_dtr). Captures the browser
 * geolocation exactly like Blade, validates first (pint_mode 0), asks for
 * confirmation, then submits (pint_mode 1).
 */
const AddDtrModal = ({ opened, types, onClose, onSubmitted }: AddDtrModalProps) => {
    const [dtrType, setDtrType] = useState<string | null>(null);
    const [geo, setGeo] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!opened) return;

        setDtrType(types[0]?.value ?? null);
        setGeo('');
        setError(null);
        setConfirming(false);

        if (!navigator.geolocation) {
            setGeo('Geolocation is not supported by this browser.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setGeo(`Latitude: ${position.coords.latitude}<br>Longitude: ${position.coords.longitude}`);
            },
            (geoError) => {
                setGeo(GEO_ERROR_MESSAGES[geoError.code] ?? 'An unknown error occurred.');
            }
        );
    }, [opened, types]);

    const parseValidationMessage = (msg: unknown): string => {
        if (typeof msg !== 'string') return 'Failed to submit DTR.';

        try {
            const parsed = JSON.parse(msg) as { msg?: string };

            return parsed.msg ?? msg;
        } catch {
            return msg;
        }
    };

    const handleSubmit = async () => {
        if (!dtrType) {
            setError('Please select a DTR type.');
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const validation = await submitDtrService(0, dtrType, geo);

            if (Number(validation?.num ?? 0) !== 0) {
                setError(parseValidationMessage(validation?.msg));
                return;
            }

            setConfirming(true);
        } catch {
            setError('Failed to submit DTR.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirm = async () => {
        if (!dtrType) return;

        setSubmitting(true);
        setError(null);

        try {
            const result = await submitDtrService(1, dtrType, geo);

            if (Number(result?.num ?? 1) !== 0) {
                setError(parseValidationMessage(result?.msg));
                return;
            }

            toast.success('DTR submitted successfully.');
            onSubmitted();
            onClose();
        } catch {
            setError('Failed to submit DTR.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal opened={opened} onClose={onClose} title="Online DTR" centered>
            <Stack gap="md">
                {error && (
                    <Alert icon={<IconAlertTriangle size={18} />} color="red" variant="light">
                        {error}
                    </Alert>
                )}

                {confirming && (
                    <Alert color="yellow" variant="light">
                        Are you sure, you want to submit this DTR?
                    </Alert>
                )}

                <Select label="Type" data={types} value={dtrType} onChange={setDtrType} disabled={confirming} />

                <Stack gap={4}>
                    <Text size="sm" fw={500}>
                        Location:
                    </Text>

                    <Group gap="xs" wrap="nowrap">
                        <IconMapPin size={16} />
                        <Text size="sm" c="dimmed" dangerouslySetInnerHTML={{ __html: geo || 'Detecting location…' }} />
                    </Group>
                </Stack>

                <Group justify="flex-end" gap="sm">
                    <Button variant="default" onClick={onClose} disabled={submitting}>
                        Close
                    </Button>

                    {confirming ? (
                        <Button color="green" loading={submitting} onClick={handleConfirm}>
                            Confirm
                        </Button>
                    ) : (
                        <Button color="green" loading={submitting} onClick={handleSubmit}>
                            Submit
                        </Button>
                    )}
                </Group>
            </Stack>
        </Modal>
    );
};

export default AddDtrModal;
