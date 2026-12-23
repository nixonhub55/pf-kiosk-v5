import { matchRoutes, useLocation } from 'react-router-dom';

import { routes } from '@routes/index';

export const useBreadcrumbs = () => {
    const location = useLocation();

    const matches = matchRoutes(routes, location);
    if (!matches) return [];

    return matches
        .map((match) => {
            const route = match.route as (typeof routes)[number];

            if (route.handle?.label) {
                return {
                    path: match.pathname,
                    label: route.handle.label,
                    icon: route.handle.icon,
                    disabled: route.handle.sidebar,
                };
            }

            return null;
        })
        .filter(Boolean);
};
