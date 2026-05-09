import api from './axios.config';

const PaymentService = {
    processPayment: (data) =>
        api.post('/api/payments', data),

    getAllPayments: (page = 0, size = 10) =>
        api.get(`/api/payments?page=${page}&size=${size}`),

    getPaymentById: (id) =>
        api.get(`/api/payments/${id}`),

    getPaymentsByUser: (userId) =>
        api.get(`/api/payments/user/${userId}`),

    getPaymentsByAccount: (accountId) =>
        api.get(`/api/payments/account/${accountId}`),

    updatePayment: (id, data) =>
        api.put(`/api/payments/${id}`, data),

    updatePaymentStatus: (id, status) =>
        api.put(`/api/payments/${id}/status`, { status }),
};

export default PaymentService;