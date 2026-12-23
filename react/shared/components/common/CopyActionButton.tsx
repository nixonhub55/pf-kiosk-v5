import { ActionIcon, CopyButton, Tooltip } from '@mantine/core';
import { IconCircleCheck, IconCopy } from '@tabler/icons-react';

import { useThemeStore } from '@shared/store/theme.store';

const CopyActionButton = () => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    return (
        <CopyButton value={window.location.href} timeout={2000}>
            {({ copied, copy }) => (
                <Tooltip
                    label={copied ? 'Copied' : 'Copy Link'}
                    withArrow
                    position="bottom"
                    color={primaryColor}
                    className="text-xs!"
                >
                    <ActionIcon
                        visibleFrom="sm"
                        variant="white"
                        c={copied ? 'teal' : primaryColor}
                        size="sm"
                        onClick={copy}
                    >
                        {copied ? <IconCircleCheck /> : <IconCopy />}
                    </ActionIcon>
                </Tooltip>
            )}
        </CopyButton>
    );
};

export default CopyActionButton;
