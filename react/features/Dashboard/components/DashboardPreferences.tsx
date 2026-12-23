import { useState } from 'react';

import { Alert, Button, Checkbox, Group, Modal, Stack } from '@mantine/core';
import { IconSettings } from '@tabler/icons-react';

import api from '@app/apiClient';

interface Preference {
    id: string;
    name: string;
    group: string;
    visible: boolean;
}

const DashboardPreferences = () => {
    const [opened, setOpened] = useState(false);
    const [busy, setBusy] = useState(false);
    const [preferences, setPreferences] = useState<Preference[]>([]);
    const [changes, setChanges] = useState<Record<string, boolean>>({});
    const [error, setError] = useState('');
    const [confirmReset, setConfirmReset] = useState(false);

    const open = async () => {
        setOpened(true);
        setBusy(true);
        setError('');
        setChanges({});
        setConfirmReset(false);
        setPreferences([]);
        try {
            const { data } = await api.get<{ preferences: Preference[] }>('/api/dashboard/widgets/visibility', {
                params: { preferences: 1 },
            });
            setPreferences(data.preferences);
        } catch {
            setError('Could not load dashboard preferences.');
        } finally {
            setBusy(false);
        }
    };

    const save = async (reset = false) => {
        setBusy(true);
        setError('');
        try {
            await api.post('/api/dashboard/widgets/visibility', reset ? { reset: true } : { preferences: changes });
            window.location.reload();
        } catch {
            setError('Could not save dashboard preferences.');
            setBusy(false);
        }
    };

    return (
        <>
            <Button variant="default" size="compact-sm" leftSection={<IconSettings size={16} />} onClick={open}>
                Customize dashboard
            </Button>
            <Modal opened={opened} onClose={() => setOpened(false)} title="Dashboard preferences">
                <Stack>
                    {error && <Alert color="red">{error}</Alert>}
                    {preferences.map((preference) => (
                        <Checkbox
                            key={preference.id}
                            label={preference.group ? `${preference.group} / ${preference.name}` : preference.name}
                            checked={changes[preference.id] ?? preference.visible}
                            disabled={busy}
                            onChange={(event) => {
                                const checked = event.currentTarget.checked;
                                setChanges((current) => ({ ...current, [preference.id]: checked }));
                            }}
                        />
                    ))}
                    {confirmReset && <Alert color="yellow">Restore the default dashboard preferences?</Alert>}
                    <Group justify="space-between">
                        <Button variant="default" disabled={busy}
                            onClick={() => (confirmReset ? void save(true) : setConfirmReset(true))}>
                            {confirmReset ? 'Confirm reset' : 'Reset to defaults'}
                        </Button>
                        <Button loading={busy} disabled={Object.keys(changes).length === 0} onClick={() => void save()}>
                            Save
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    );
};

export default DashboardPreferences;
