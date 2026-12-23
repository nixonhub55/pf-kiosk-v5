import { useAuthStore } from '@features/Auth/store';
import type { Menus, Permission } from '@features/Auth/types';

import type { AppRoute } from '@shared/types';

export const hasPermission = (menus?: Menus, permission?: Permission): boolean => {
    if (!permission) return true;

    let current: any = menus;

    for (const key of permission.split('.')) {
        current = current?.[key];

        if (!current || current.show === false) {
            return false;
        }
    }

    return true;
};

export const usePermission = () => {
    const user = useAuthStore((s) => s.user);

    const can = (permission?: string) => {
        if (!user?.menus) return false;
        if (!permission) return true;
        return hasPermission(user.menus, permission as any);
    };

    return { can };
};

export const filterRoutes = (routes: AppRoute[], menus?: Menus): AppRoute[] => {
    return routes
        .map((route) => {
            const permission = route.handle?.permission;

            // if permission exists and user has no access → remove route
            if (permission && menus && !hasPermission(menus, permission)) {
                return null;
            }

            // recursively filter children
            const children = route.children ? filterRoutes(route.children, menus) : undefined;

            return {
                ...route,
                children,
            };
        })
        .filter(Boolean) as AppRoute[];
};
