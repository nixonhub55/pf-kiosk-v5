import hotToast from 'react-hot-toast';

export const toast = Object.assign(hotToast, {
    warning: (message: string, options?: Parameters<typeof hotToast>[1]) =>
        hotToast(message, {
            icon: '⚠️',
            style: {
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fbbf24',
                ...options?.style,
            },
            ...options,
        }),
});
