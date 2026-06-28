import api from './api';

export const getComplaints = (params) => api.get('/complaints', { params });

export const getComplaint = (id) => api.get(`/complaints/${id}`);

export const createComplaint = (formData) => api.post('/complaints', formData);

export const updateComplaint = (id, data) => api.put(`/complaints/${id}`, data);

export const deleteComplaint = (id) => api.delete(`/complaints/${id}`);

export const submitFeedback = (id, data) => api.post(`/complaints/${id}/feedback`, data);
