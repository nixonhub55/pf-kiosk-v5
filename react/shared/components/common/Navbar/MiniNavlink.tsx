import { NavLink, Tooltip } from '@mantine/core';
import { NavLink as RouterNavLink } from 'react-router-dom';

type MiniNavLinkProps = {
    collapsed: boolean;
    label: string;
    icon?: React.ReactNode;
    to?: string;
    children?: React.ReactNode;
    opened?: boolean;
    onChange?: () => void;
};

const MiniNavLink = ({ collapsed, label, icon, to, children, opened, onChange }: MiniNavLinkProps) => {
    const nav = (
        <NavLink
            label={collapsed ? undefined : label}
            leftSection={icon}
            childrenOffset={20}
            opened={opened}
            onChange={onChange}
            component={to ? RouterNavLink : undefined}
            to={to}
            className="rounded-lg mb-1"
            styles={{
                root: {
                    justifyContent: collapsed ? 'center' : undefined,
                    paddingInline: collapsed ? 10 : undefined,
                },
                section: {
                    marginRight: collapsed ? 0 : undefined,
                },
                body: {
                    display: collapsed ? 'none' : undefined,
                },
            }}
        >
            {!collapsed && children}
        </NavLink>
    );

    if (!collapsed) return nav;

    return (
        <Tooltip label={label} position="right" withArrow openDelay={200}>
            {nav}
        </Tooltip>
    );
};

export default MiniNavLink;
