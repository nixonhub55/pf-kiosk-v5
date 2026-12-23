import { useState } from 'react';

import { Button, Container, MantineProvider, Stack, Title } from '@mantine/core';
import { createRoot } from 'react-dom/client';

import FaceGeometryModal from '@features/Dashboard/components/FaceGeometryModal';

import '@mantine/core/styles.css';

const GeometryPreview = () => {
    const [opened, setOpened] = useState(false);
    return (
        <MantineProvider>
            <Container py="xl" size="sm">
                <Stack>
                    <Title order={2}>Face Geometry Preview</Title>
                    <Button onClick={() => setOpened(true)}>Open camera preview</Button>
                </Stack>
            </Container>
            {opened && <FaceGeometryModal opened={opened} onClose={() => setOpened(false)} />}
        </MantineProvider>
    );
};

const root = document.getElementById('geometry-root');
if (root) createRoot(root).render(<GeometryPreview />);
