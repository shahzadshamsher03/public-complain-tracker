import api from './api';

export const getDashboardStats = () => api.get('/admin/dashboard');

export const getAdminComplaints = (params) => api.get('/admin/complaints', { params });

export const getAdminComplaint = (id) => api.get(`/admin/complaints/${id}`);

export const updateComplaintStatus = (id, payload) =>
  api.patch(`/admin/complaints/${id}/status`, payload);

export const uploadResolutionImage = (id, formData) =>
  api.patch(`/admin/complaints/${id}/resolution-image`, formData);

export const deleteSpamComplaint = (id, reason) =>
  api.delete(`/admin/complaints/${id}`, { data: { reason } });

export const getUsers = (params) => api.get('/admin/users', { params });

export const getUser = (id) => api.get(`/admin/users/${id}`);

export const getUserComplaints = (id, params) =>
  api.get(`/admin/users/${id}/complaints`, { params });

export const blockUser = (id, reason) => api.patch(`/admin/users/${id}/block`, { reason });

export const unblockUser = (id) => api.patch(`/admin/users/${id}/unblock`);

export const deleteUser = (id) => api.delete(`/admin/users/${id}`);

export const getActivityLogs = (params) => api.get('/admin/activity-logs', { params });

export const sendTransferOtp = (password) => api.post('/admin/transfer/send-otp', { password });
export const verifyTransferOtp = (otp) => api.post('/admin/transfer/verify-otp', { otp });
export const completeTransfer = (payload) => api.post('/admin/transfer/complete', payload);
export const getTransferHistory = (params) => api.get('/admin/transfer/history', { params });
