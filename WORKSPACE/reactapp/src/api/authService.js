import api from './axios.config';

const AuthService = {
    login: (credentials) =>
        api.post('/api/auth/login', credentials),

    register: (data) =>
        api.post('/api/auth/register', data),

    refreshToken: (refreshToken) =>
        api.post('/api/auth/refresh', { refreshToken }),

    validateToken: () =>
        api.post('/api/auth/validate'),

    changePassword: (data) =>
        api.post('/api/auth/change-password', data),
};

export default AuthService;