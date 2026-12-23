import { Button, Menu } from '@mantine/core';
import { IconChevronDown, IconExternalLink } from '@tabler/icons-react';
import toast from 'react-hot-toast';

import api from '@app/apiClient';
import { usePermission } from '@features/Auth/helpers';
import { useThemeStore } from '@shared/store/theme.store';

const DropdownResourcesLinks = () => {
    const { can } = usePermission();
    const primaryColor = useThemeStore((s) => s.primaryColor);
    const trainingUrl = import.meta.env.VITE_KIOSK;
    const recruitmentEnabled = can('Resources.Recruitment');

    const openRecruitment = async () => {
        try {
            const { data } = await api.post<{ url: string }>('/api/resources/rbp', {});
            if (data.url !== '/rbp/') throw new Error('Invalid recruitment destination.');
            window.location.assign(data.url);
        } catch (error: any) {
            toast.error(error?.response?.data?.message ?? 'Could not open Recruitment Business Process.');
        }
    };

    if (!trainingUrl && !recruitmentEnabled) return null;

    return (
        <Menu shadow="md" position="bottom-end">
            <Menu.Target>
                <Button size="xs" px={0} variant="white" c={primaryColor} rightSection={<IconChevronDown />}>
                    Resources
                </Button>
            </Menu.Target>
            <Menu.Dropdown>
                {trainingUrl && (
                    <Menu.Item component="a" href={trainingUrl} target="_blank" rel="noopener noreferrer"
                        rightSection={<IconExternalLink size={14} />}>Training and Development</Menu.Item>
                )}
                {recruitmentEnabled && <Menu.Item onClick={openRecruitment}>Recruitment Business Process</Menu.Item>}
            </Menu.Dropdown>
        </Menu>
    );
};

export default DropdownResourcesLinks;
