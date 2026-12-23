import { NavLink } from '@mantine/core';
import { NavLink as RouterNavLink } from 'react-router-dom';

import { getStatusIndicator } from '@shared/components/common/Navbar/FullNavbar';

type MiniMenuItemProps = {
    item: any;
    parentPath: string;
};

const MiniMenuItem = ({ item, parentPath }: MiniMenuItemProps) => {
    const Icon = item.handle?.icon;

    const route = `/user/${parentPath}/${item.path}`;

    const children = item.children?.filter((child: any) => child.handle?.sidebar) ?? [];

    if (children.length > 0) {
        return (
            <NavLink
                label={item.handle?.label}
                leftSection={Icon ? <Icon size={18} /> : null}
                rightSection={getStatusIndicator(item.handle?.status)}
                childrenOffset={20}
                className="rounded-lg"
            >
                {children.map((child: any) => (
                    <MiniMenuItem key={child.path} item={child} parentPath={`${parentPath}/${item.path}`} />
                ))}
            </NavLink>
        );
    }

    return (
        <NavLink
            label={item.handle?.label}
            leftSection={Icon ? <Icon size={18} /> : null}
            rightSection={getStatusIndicator(item.handle?.status)}
            component={RouterNavLink}
            to={route}
            className="rounded-lg"
        />
    );
};

export default MiniMenuItem;
