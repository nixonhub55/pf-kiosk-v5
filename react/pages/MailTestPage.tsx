import { useState } from 'react';

import { Alert, Button, Card, Stack, Text, Title } from '@mantine/core';

import api from '@app/apiClient';

const MailTestPage = () => {
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState('');

    const send = async () => {
        setBusy(true);
        setResult('');
        try {
            const { data } = await api.post<{ message: string }>('/api/mail-test', {});
            setResult(data.message);
        } catch (error: any) {
            setResult(error?.response?.data?.message ?? 'Could not send the test email.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card maw={560} mx="auto" mt="xl" padding="xl" radius="lg" withBorder>
            <Stack>
                <Title order={2}>Kiosk Mail Test</Title>
                <Text>Send a test message to nixonisomail@gmail.com using the SMTP settings in companysetting.</Text>
                {result && <Alert color={result.startsWith('The mail server accepted') ? 'green' : 'red'}>{result}</Alert>}
                <Button onClick={send} loading={busy}>Send test email</Button>
            </Stack>
        </Card>
    );
};

export default MailTestPage;
