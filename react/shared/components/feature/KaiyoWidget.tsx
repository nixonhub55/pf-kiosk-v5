import { useEffect } from 'react';

declare global {
    interface Window {
        Kaiyo?: {
            init: (options: { clientId: string; chatbotType: string }) => void;
        };
    }
}

const KaiyoWidget = () => {
    useEffect(() => {
        const widgetUrl = import.meta.env.VITE_CHATBOT_WIDGET_URL?.trim();
        if (!widgetUrl) return;

        const script = document.createElement('script');
        script.src = widgetUrl;
        script.async = true;

        script.onload = () => {
            if (!window.Kaiyo) return;

            window.Kaiyo.init({
                clientId: import.meta.env.VITE_CHATBOT_CLIENT_ID,
                chatbotType: import.meta.env.VITE_CHATBOT_TYPE,
            });
        };

        script.onerror = (e) => {
            console.error('Failed to load widget.js', e);
        };

        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        };
    }, []);

    return null;
};

export default KaiyoWidget;
