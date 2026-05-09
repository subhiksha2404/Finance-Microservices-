import api from './axios.config';

const AccountRequestService = {
    submitRequest:      (data)   => api.post('/api/accounts/requests', data),
    getMyRequests:      (userId) => api.get(`/api/accounts/requests/user/${userId}`),
    getAllRequests:      ()       => api.get('/api/accounts/requests'),
    getPendingRequests: ()       => api.get('/api/accounts/requests/pending'),
    getRequestById:     (id)     => api.get(`/api/accounts/requests/${id}`),
    getDocument:        (id)     => api.get(`/api/accounts/requests/${id}/document`, { responseType: 'blob' }),
    approveRequest:     (id, data) => api.put(`/api/accounts/requests/${id}/approve`, data),
    rejectRequest:      (id, data) => api.put(`/api/accounts/requests/${id}/reject`, data),
};

export default AccountRequestService;