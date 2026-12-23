import { useMemo } from 'react';

import { MantineProvider } from '@mantine/core';
import { Toaster } from 'react-hot-toast';
import { RouterProvider } from 'react-router-dom';

import { useAuthStore } from '@features/Auth/store';

import AuthGate from '@layouts/AuthGate';

import { createAppRouter } from '@routes/index';

import { useThemeStore } from '@shared/store/theme.store';
import { appTheme, customMantineComponent } from '@shared/theme';

import '@mantine/core/styles.css';
import '@mantine/spotlight/styles.css';
import '@mantine/charts/styles.css';
import '@mantine/dropzone/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/schedule/styles.css';

function App() {
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const colorScheme = useThemeStore((s) => s.colorScheme);
    const toastPosition = useThemeStore((s) => s.toastPosition);

    const { user } = useAuthStore();

    const router = useMemo(() => createAppRouter(user?.menus), [user?.menus]);

    return (
        <>
            <MantineProvider
                theme={{
                    ...appTheme,
                    primaryColor,
                    components: customMantineComponent,
                }}
                forceColorScheme={colorScheme}
            >
                <AuthGate>
                    <Toaster
                        position={toastPosition}
                        toastOptions={{
                            style: {
                                fontSize: '12px',
                            },
                        }}
                    />
                    <RouterProvider router={router} />
                </AuthGate>
            </MantineProvider>
        </>
    );
}

export default App;
