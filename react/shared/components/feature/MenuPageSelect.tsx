import { ActionIcon, Box, Menu } from '@mantine/core';
import { IconSelector, type TablerIcon } from '@tabler/icons-react';

import { useThemeStore } from '@shared/store/theme.store';

interface MenuPageSelectProps {
    pages: { label: string; value?: string; icon?: TablerIcon }[];
    value: string | null;
    onChange: (value: string) => void;
    label?: string;
    labelAsValue?: boolean;
}

const MenuPageSelect = ({ pages, value, onChange, label, labelAsValue }: MenuPageSelectProps) => {
    const primaryColor = useThemeStore((s) => s.primaryColor);

    return (
        <Menu shadow="md" width={220} position="bottom-end" withArrow>
            <Menu.Target>
                <ActionIcon variant="light" aria-label={label ?? 'Select section'}>
                    <IconSelector size={18} />
                </ActionIcon>
            </Menu.Target>

            <Menu.Dropdown>
                {label && <Menu.Label>{label}</Menu.Label>}

                <Box className="space-y-1">
                    {pages.map((page, index) => {
                        const pageValue = labelAsValue ? page.label : (page.value ?? (index + 1).toString());

                        const isActive = value === pageValue;

                        return (
                            <Menu.Item
                                key={pageValue}
                                onClick={() => onChange(pageValue)}
                                color={isActive ? 'white' : undefined}
                                bg={isActive ? primaryColor : undefined}
                                leftSection={page.icon ? <page.icon size={16} /> : undefined}
                            >
                                {page.label}
                            </Menu.Item>
                        );
                    })}
                </Box>
            </Menu.Dropdown>
        </Menu>
    );
};

export default MenuPageSelect;
