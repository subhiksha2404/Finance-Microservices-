import api from './axios.config';

const AccountService = {
    // ── Basic CRUD ──
    createAccount: (accountData) =>
        api.post('/api/accounts', accountData),

    getAllAccounts: () =>
        api.get('/api/accounts'),

    getAccountsByUser: (userId) =>
        api.get(`/api/accounts/user/${userId}`),

    getAccountById: (id) =>
        api.get(`/api/accounts/${id}`),

    updateAccount: (id, data) =>
        api.put(`/api/accounts/${id}`, data),

    getAccountBalance: (id) =>
        api.get(`/api/accounts/${id}/balance`),

    // ── PIN management ──
    generatePin: (id) =>
        api.post(`/api/accounts/${id}/generate-pin`),

    setPin: (id, data) =>
        api.post(`/api/accounts/${id}/set-pin`, data),

    verifyPin: (id, data) =>
        api.post(`/api/accounts/${id}/verify-pin`, data),

    resetPin: (id) =>
        api.post(`/api/accounts/${id}/reset-pin`),
};

export default AccountService;