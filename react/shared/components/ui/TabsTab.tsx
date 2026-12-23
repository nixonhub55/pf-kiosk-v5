import { Tabs } from '@mantine/core';
import clsx from 'clsx';
import type { ReactNode } from 'react';

type TabsTabProps = {
    label: string;
    isFirst?: boolean;
    isLast?: boolean;
    key?: number;
    value: string;
    leftSection?: ReactNode;
    disabled?: boolean;
};

const TabsTab = ({ label, isFirst, isLast, key, value, leftSection, disabled }: TabsTabProps) => {
    return (
        <Tabs.Tab
            key={key}
            value={value}
            leftSection={leftSection}
            className={clsx(
                'font-semibold! text-gray-500! rounded-none! border-0! text-xs!',
                isFirst && 'rounded-l-lg!',
                isLast && 'rounded-r-lg!',
                'data-[active=true]:font-semibold! data-[active=true]:text-white!'
            )}
            px="sm"
            disabled={disabled}
        >
            {label}
        </Tabs.Tab>
    );
};

export default TabsTab;
