export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

export const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path}`;
};

export const COMPLAINT_CATEGORIES = [
  'Water Leakage',
  'Road Problems',
  'Street Light Issue',
  'Drainage Issue',
  'Garbage Issue',
  'Electricity Problem',
  'Other',
];

export const COMPLAINT_STATUS = [
  'Pending',
  'Assigned',
  'Inspection Scheduled',
  'In Progress',
  'Awaiting Verification',
  'Resolved',
  'Reopened',
  'Closed',
];

export const COMPLAINT_PRIORITY = ['Low', 'Medium', 'High'];

export const ACTIVITY_ACTIONS = {
  complaint_status_update: 'Status Update',
  user_blocked: 'User Blocked',
  user_unblocked: 'User Unblocked',
  complaint_deleted: 'Complaint Deleted',
  ADMIN_TRANSFER: 'Admin Transfer',
};
