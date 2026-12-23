export type OperationalAIEmbedMode = 'iframe' | 'external';

const enabledValue = import.meta.env.VITE_OPERATIONAL_AI_ENABLED;

export const operationalAIConfig = {
    enabled: enabledValue === 'true',

    url: import.meta.env.VITE_OPERATIONAL_AI_URL || '',

    apiUrl: import.meta.env.VITE_OPERATIONAL_AI_API_URL || '',

    dataMode: import.meta.env.VITE_OPERATIONAL_AI_DATA_MODE === 'live' ? 'live' : 'demo',

    clientId: import.meta.env.VITE_OPERATIONAL_AI_CLIENT_ID || import.meta.env.VITE_CHATBOT_CLIENT_ID || '',

    chatbotType: import.meta.env.VITE_OPERATIONAL_AI_TYPE || import.meta.env.VITE_CHATBOT_TYPE || 'admin_ai',

    embedMode: (import.meta.env.VITE_OPERATIONAL_AI_EMBED_MODE || 'iframe') as OperationalAIEmbedMode,
};
