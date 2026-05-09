import api from './axios.config';

const TransactionService = {
    getAllTransactions: (page = 0, size = 10) =>
        api.get(`/api/transactions?page=${page}&size=${size}`),

    getTransactionById: (id) =>
        api.get(`/api/transactions/${id}`),

    getTransactionsByAccount: (accountId) =>
        api.get(`/api/transactions/account/${accountId}`),

    getTransactionsByUser: (userId) =>
        api.get(`/api/transactions/user/${userId}`),

    createTransaction: (data) =>
        api.post('/api/transactions', data),

    updateTransactionStatus: (id, status) =>
        api.put(`/api/transactions/${id}/status`, { status }),
};

export default TransactionService;