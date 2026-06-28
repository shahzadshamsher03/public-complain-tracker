const {
  COMPLAINT_STATUS,
  COMPLAINT_PRIORITY,
  COMPLAINT_CATEGORIES,
  COMPLAINT_SORT_FIELDS,
  ROLES,
  ACTIVITY_ACTION,
} = require('../utils/constants');

const success = (data) => ({ success: true, data });
const failure = (errors) => ({ success: false, errors });

const validateAdminComplaintQuery = (query) => {
  const errors = [];

  if (query.status && !Object.values(COMPLAINT_STATUS).includes(query.status)) {
    errors.push(`Status must be one of: ${Object.values(COMPLAINT_STATUS).join(', ')}`);
  }
  if (query.priority && !Object.values(COMPLAINT_PRIORITY).includes(query.priority)) {
    errors.push(`Priority must be one of: ${Object.values(COMPLAINT_PRIORITY).join(', ')}`);
  }
  if (query.category && !COMPLAINT_CATEGORIES.includes(query.category)) {
    errors.push(`Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`);
  }
  if (query.sortBy && !COMPLAINT_SORT_FIELDS.includes(query.sortBy)) {
    errors.push(`sortBy must be one of: ${COMPLAINT_SORT_FIELDS.join(', ')}`);
  }
  if (query.sortOrder && !['asc', 'desc'].includes(query.sortOrder)) {
    errors.push('sortOrder must be asc or desc');
  }

  if (errors.length) return failure(errors);
  return success(query);
};

const validateStatusUpdate = (body) => {
  const errors = [];
  const { status, remarks, title } = body;

  if (!status) {
    errors.push('Please select a progress status.');
  } else if (!Object.values(COMPLAINT_STATUS).includes(status)) {
    errors.push('Please select a valid progress status.');
  }

  if (remarks !== undefined && typeof remarks !== 'string') {
    errors.push('The detailed notes must be text.');
  }

  if (title !== undefined && typeof title !== 'string') {
    errors.push('The update title must be text.');
  }

  if (errors.length) return failure(errors);
  return success({ status, remarks: remarks?.trim(), title: title?.trim() });
};

const validateDeleteSpam = (body) => {
  const errors = [];
  const { reason } = body;

  if (reason !== undefined && (typeof reason !== 'string' || !reason.trim())) {
    errors.push('Please provide a reason for deleting this spam complaint.');
  }

  if (errors.length) return failure(errors);
  return success({ reason: reason?.trim() });
};

const validateBlockUser = (body) => {
  const errors = [];
  const { reason } = body;

  if (reason !== undefined && typeof reason !== 'string') {
    errors.push('The block reason must be text.');
  }

  if (errors.length) return failure(errors);
  return success({ reason: reason?.trim() });
};

const validateAdminUserQuery = (query) => {
  const errors = [];

  if (query.role && !Object.values(ROLES).includes(query.role)) {
    errors.push(`Role must be one of: ${Object.values(ROLES).join(', ')}`);
  }
  if (query.isBlocked !== undefined && !['true', 'false'].includes(query.isBlocked)) {
    errors.push('isBlocked must be true or false');
  }
  if (query.isVerified !== undefined && !['true', 'false'].includes(query.isVerified)) {
    errors.push('isVerified must be true or false');
  }
  if (query.sortBy && !['createdAt', 'fullName', 'username'].includes(query.sortBy)) {
    errors.push('sortBy must be createdAt, fullName, or username');
  }
  if (query.sortOrder && !['asc', 'desc'].includes(query.sortOrder)) {
    errors.push('sortOrder must be asc or desc');
  }

  if (errors.length) return failure(errors);
  return success(query);
};

const validateActivityLogQuery = (query) => {
  const errors = [];

  if (query.action && !Object.values(ACTIVITY_ACTION).includes(query.action)) {
    errors.push(`Action must be one of: ${Object.values(ACTIVITY_ACTION).join(', ')}`);
  }

  if (errors.length) return failure(errors);
  return success(query);
};

const validateResolutionUpload = (body) => {
  const errors = [];
  const { remarks } = body;

  if (!remarks || typeof remarks !== 'string' || !remarks.trim()) {
    errors.push('Please provide a summary of the resolution.');
  }

  if (errors.length) return failure(errors);
  return success({ remarks: remarks?.trim() });
};

module.exports = {
  validateAdminComplaintQuery,
  validateStatusUpdate,
  validateDeleteSpam,
  validateBlockUser,
  validateAdminUserQuery,
  validateActivityLogQuery,
  validateResolutionUpload,
};
