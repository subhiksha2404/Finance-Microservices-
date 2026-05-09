import api from './axios.config';

const UserService = {
    getAllUsers:       ()           => api.get('/api/users'),
    getUserById:      (id)         => api.get(`/api/users/${id}`),
    searchUsers:      (name)       => api.get(`/api/users/search?name=${name}`),
    getUsersByRole:   (role)       => api.get(`/api/users/role/${role}`),
    updateUser:       (id, data)   => api.put(`/api/users/${id}`, data),
    updateUserProfile:(id, data)   => api.put(`/api/users/${id}/profile`, data),
    changeUserRole:   (id, data)   => api.put(`/api/users/${id}/role`, data),
    activateUser:     (id)         => api.post(`/api/users/${id}/activate`),
    deactivateUser:   (id)         => api.delete(`/api/users/${id}`),
    deleteUser:       (id)         => api.delete(`/api/users/${id}/delete`),
};

export default UserService;