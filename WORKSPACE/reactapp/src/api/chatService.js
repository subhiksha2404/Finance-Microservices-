import api from './axios.config';

const ChatService = {
    sendMessage: (data) =>
        api.post('/api/chat/send', data),

    getChatHistory: (sessionId) =>
        api.get(`/api/chat/${sessionId}`),

    getAllMessages: () =>
        api.get('/api/chat/messages'),

    getUnrepliedChats: () =>
        api.get('/api/chat/unreplied'),
};

export default ChatService;