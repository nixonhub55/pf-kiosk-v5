import { lazy } from 'react';

const MailTestPage = lazy(() => import('@pages/MailTestPage'));

export const mailTestRoute = {
    path: '/mail-test',
    element: <MailTestPage />,
};
