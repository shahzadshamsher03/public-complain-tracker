const ROLES = {
  CITIZEN: 'citizen',
  OFFICER: 'officer',
  ADMIN: 'admin',
};

const OTP_PURPOSE = {
  EMAIL_VERIFICATION: 'email_verification',
  FORGOT_PASSWORD: 'forgot_password',
  ADMIN_TRANSFER: 'admin_transfer',
  PASSWORD_CHANGE: 'password_change',
};

const OTP_LENGTH = 6;
const MAX_OTP_ATTEMPTS = 5;

const COMPLAINT_STATUS = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  INSPECTION_SCHEDULED: 'Inspection Scheduled',
  IN_PROGRESS: 'In Progress',
  AWAITING_VERIFICATION: 'Awaiting Verification',
  RESOLVED: 'Resolved',
  REOPENED: 'Reopened',
  CLOSED: 'Closed',
};

const COMPLAINT_PRIORITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

const COMPLAINT_CATEGORIES = [
  'Water Leakage',
  'Road Problems',
  'Street Light Issue',
  'Drainage Issue',
  'Garbage Issue',
  'Electricity Problem',
  'Other',
];

const NOTIFICATION_TYPE = {
  COMPLAINT_STATUS_UPDATED: 'complaint_status_updated',
  COMPLAINT_RESOLVED: 'complaint_resolved',
  COMPLAINT_DELETED: 'complaint_deleted',
  ACCOUNT_BLOCKED: 'account_blocked',
  ACCOUNT_UNBLOCKED: 'account_unblocked',
  GENERAL: 'general',
  COMPLAINT_CREATED: 'complaint_created',
  COMPLAINT_ASSIGNED: 'complaint_assigned',
  COMPLAINT_IN_PROGRESS: 'complaint_in_progress',
  COMPLAINT_REMARKS_ADDED: 'complaint_remarks_added',
  COMPLAINT_REJECTED: 'complaint_rejected',
  NEW_COMPLAINT: 'new_complaint',
  HIGH_PRIORITY_COMPLAINT: 'high_priority_complaint',
  COMPLAINT_REOPENED: 'complaint_reopened',
  USER_REGISTERED: 'user_registered',
  USER_DELETED: 'user_deleted',
  USER_BLOCKED: 'user_blocked',
  USER_UNBLOCKED: 'user_unblocked',
};

const ACTIVITY_ACTION = {
  COMPLAINT_STATUS_UPDATE: 'complaint_status_update',
  USER_BLOCKED: 'user_blocked',
  USER_UNBLOCKED: 'user_unblocked',
  COMPLAINT_DELETED: 'complaint_deleted',
  ADMIN_TRANSFER: 'ADMIN_TRANSFER',
};

const COMPLAINT_SORT_FIELDS = ['createdAt', 'updatedAt', 'priority', 'status', 'complaintId'];

module.exports = {
  ROLES,
  OTP_PURPOSE,
  OTP_LENGTH,
  MAX_OTP_ATTEMPTS,
  COMPLAINT_STATUS,
  COMPLAINT_PRIORITY,
  COMPLAINT_CATEGORIES,
  NOTIFICATION_TYPE,
  ACTIVITY_ACTION,
  COMPLAINT_SORT_FIELDS,
};
