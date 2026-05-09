import api from './axios.config';

const NotificationService = {
    getNotifications: (userId) =>
        api.get(`/api/notifications/user/${userId}`),

    createNotification: (data) =>
        api.post('/api/notifications', data),

    markAsRead: (id) =>
        api.put(`/api/notifications/${id}/read`),

    getUnreadCount: (userId) =>
        api.get(`/api/notifications/user/${userId}/unread-count`),

    markAllAsRead: (userId) =>
        api.put(`/api/notifications/user/${userId}/read-all`),
};

export default NotificationService;