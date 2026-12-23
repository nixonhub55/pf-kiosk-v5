import Cookies from 'js-cookie';

export const setAppCookies = (username: string, database: string) => {
    Cookies.set('bankFileServer', import.meta.env.VITE_BANK_FILE_SERVER);
    Cookies.set('dashboard', import.meta.env.VITE_DASHBOARD);
    Cookies.set('reportserver', import.meta.env.VITE_REPORT_SERVER);
    Cookies.set('server', `${import.meta.env.VITE_SERVER}api/`);

    Cookies.set('current_user', username);
    Cookies.set('database', database);

    Cookies.set('mode', '1');

    Cookies.set('portalserver', '');
};

export const clearAppCookies = () => {
    const cookies = [
        'bankFileServer',
        'current_user',
        'dashboard',
        'database',
        'mode',
        'portalserver',
        'reportserver',
        'server',
    ];

    cookies.forEach((cookie) => Cookies.remove(cookie));
};
