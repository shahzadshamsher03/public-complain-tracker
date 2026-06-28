const {
  COMPLAINT_STATUS,
  COMPLAINT_PRIORITY,
  COMPLAINT_CATEGORIES,
} = require('../utils/constants');

const success = (data) => ({ success: true, data });
const failure = (errors) => ({ success: false, errors });

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const parseNumber = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
};

const validateCreateComplaint = (body) => {
  const errors = [];
  const {
    title,
    category,
    customCategory,
    description,
    area,
    landmark,
    street,
    wardNumber,
    pincode,
    latitude,
    longitude,
    priority,
  } = body;

  if (!isNonEmptyString(title)) {
    errors.push('Title is required');
  } else if (title.trim().length < 3) {
    errors.push('Title must be at least 3 characters');
  }

  if (!isNonEmptyString(category)) {
    errors.push('Category is required');
  } else if (!COMPLAINT_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`);
  }

  if (category === 'Other' && !isNonEmptyString(customCategory)) {
    errors.push('Custom category is required when category is Other');
  }

  if (!isNonEmptyString(description)) {
    errors.push('Description is required');
  } else if (description.trim().length < 10) {
    errors.push('Description must be at least 10 characters');
  }

  if (!isNonEmptyString(area)) errors.push('Area is required');
  if (!isNonEmptyString(landmark)) errors.push('Landmark is required');
  if (!isNonEmptyString(street)) errors.push('Street/Address is required');

  const lat = parseNumber(latitude);
  const lng = parseNumber(longitude);

  if (latitude !== undefined && latitude !== null && latitude !== '') {
    if (Number.isNaN(lat)) {
      errors.push('Valid latitude is required');
    } else if (lat < -90 || lat > 90) {
      errors.push('Latitude must be between -90 and 90');
    }
  }

  if (longitude !== undefined && longitude !== null && longitude !== '') {
    if (Number.isNaN(lng)) {
      errors.push('Valid longitude is required');
    } else if (lng < -180 || lng > 180) {
      errors.push('Longitude must be between -180 and 180');
    }
  }

  if (priority && !Object.values(COMPLAINT_PRIORITY).includes(priority)) {
    errors.push(`Priority must be one of: ${Object.values(COMPLAINT_PRIORITY).join(', ')}`);
  }

  if (errors.length) return failure(errors);

  return success({
    title: title.trim(),
    category: category.trim(),
    customCategory: customCategory?.trim(),
    description: description.trim(),
    area: area.trim(),
    landmark: landmark.trim(),
    street: street.trim(),
    wardNumber: wardNumber?.trim() || undefined,
    pincode: pincode?.trim() || undefined,
    latitude: (latitude !== undefined && latitude !== null && latitude !== '') ? lat : undefined,
    longitude: (longitude !== undefined && longitude !== null && longitude !== '') ? lng : undefined,
    priority,
  });
};

const validateUpdateComplaint = (body) => {
  const errors = [];
  const {
    title,
    category,
    customCategory,
    description,
    area,
    landmark,
    street,
    wardNumber,
    pincode,
    latitude,
    longitude,
    priority,
    status,
    remarks,
  } = body;

  if (title !== undefined) {
    if (!isNonEmptyString(title)) {
      errors.push('Title cannot be empty');
    } else if (title.trim().length < 3) {
      errors.push('Title must be at least 3 characters');
    }
  }

  if (category !== undefined) {
    if (!isNonEmptyString(category)) {
      errors.push('Category cannot be empty');
    } else if (!COMPLAINT_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`);
    }
  }

  if (category === 'Other' && customCategory !== undefined && !isNonEmptyString(customCategory)) {
    errors.push('Custom category is required when category is Other');
  }

  if (description !== undefined) {
    if (!isNonEmptyString(description)) {
      errors.push('Description cannot be empty');
    } else if (description.trim().length < 10) {
      errors.push('Description must be at least 10 characters');
    }
  }

  if (area !== undefined && !isNonEmptyString(area)) {
    errors.push('Area cannot be empty');
  }

  if (landmark !== undefined && !isNonEmptyString(landmark)) {
    errors.push('Landmark cannot be empty');
  }

  if (street !== undefined && !isNonEmptyString(street)) {
    errors.push('Street cannot be empty');
  }

  let lat;
  let lng;

  if (latitude !== undefined && latitude !== null && latitude !== '') {
    lat = parseNumber(latitude);
    if (Number.isNaN(lat)) {
      errors.push('Valid latitude is required');
    } else if (lat < -90 || lat > 90) {
      errors.push('Latitude must be between -90 and 90');
    }
  }

  if (longitude !== undefined && longitude !== null && longitude !== '') {
    lng = parseNumber(longitude);
    if (Number.isNaN(lng)) {
      errors.push('Valid longitude is required');
    } else if (lng < -180 || lng > 180) {
      errors.push('Longitude must be between -180 and 180');
    }
  }

  if (priority !== undefined && !Object.values(COMPLAINT_PRIORITY).includes(priority)) {
    errors.push(`Priority must be one of: ${Object.values(COMPLAINT_PRIORITY).join(', ')}`);
  }

  if (status !== undefined && !Object.values(COMPLAINT_STATUS).includes(status)) {
    errors.push(`Status must be one of: ${Object.values(COMPLAINT_STATUS).join(', ')}`);
  }

  if (remarks !== undefined && remarks !== null && typeof remarks !== 'string') {
    errors.push('Remarks must be a string');
  }

  if (errors.length) return failure(errors);

  const data = {};
  if (title !== undefined) data.title = title.trim();
  if (category !== undefined) data.category = category.trim();
  if (customCategory !== undefined) data.customCategory = customCategory?.trim();
  if (description !== undefined) data.description = description.trim();
  if (area !== undefined) data.area = area.trim();
  if (landmark !== undefined) data.landmark = landmark.trim();
  if (street !== undefined) data.street = street.trim();
  if (wardNumber !== undefined) data.wardNumber = wardNumber?.trim();
  if (pincode !== undefined) data.pincode = pincode?.trim();
  if (latitude !== undefined) data.latitude = (latitude !== null && latitude !== '') ? lat : null;
  if (longitude !== undefined) data.longitude = (longitude !== null && longitude !== '') ? lng : null;
  if (priority !== undefined) data.priority = priority;
  if (status !== undefined) data.status = status;
  if (remarks !== undefined) data.remarks = remarks?.trim();

  return success(data);
};

const validateComplaintQuery = (query) => {
  const errors = [];
  const { status, priority, category, page, limit } = query;

  if (status && !Object.values(COMPLAINT_STATUS).includes(status)) {
    errors.push(`Status must be one of: ${Object.values(COMPLAINT_STATUS).join(', ')}`);
  }

  if (priority && !Object.values(COMPLAINT_PRIORITY).includes(priority)) {
    errors.push(`Priority must be one of: ${Object.values(COMPLAINT_PRIORITY).join(', ')}`);
  }

  if (category && !COMPLAINT_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`);
  }

  if (page && (Number.isNaN(Number(page)) || Number(page) < 1)) {
    errors.push('Page must be a positive number');
  }

  if (limit && (Number.isNaN(Number(limit)) || Number(limit) < 1)) {
    errors.push('Limit must be a positive number');
  }

  if (errors.length) return failure(errors);

  return success({
    status,
    priority,
    category,
    search: query.search,
    userId: query.userId,
    page: query.page,
    limit: query.limit,
  });
};

const validateSubmitFeedback = (body) => {
  const errors = [];
  const { resolutionStatus, rating, comment } = body;

  if (!isNonEmptyString(resolutionStatus)) {
    errors.push('Please select whether your complaint was successfully resolved.');
  } else if (!['Yes', 'Partially', 'No'].includes(resolutionStatus)) {
    errors.push('Please choose Yes, Partially, or No.');
  }

  const rat = parseNumber(rating);
  if (rating === undefined || rating === null || rating === '') {
    errors.push('Please select a rating from 1 to 5 stars.');
  } else if (Number.isNaN(rat) || rat < 1 || rat > 5) {
    errors.push('Please select a rating between 1 and 5 stars.');
  }

  if (comment !== undefined && comment !== null && typeof comment !== 'string') {
    errors.push('The comment must be text.');
  }

  if (errors.length) return failure(errors);

  return success({
    resolutionStatus,
    rating: rat,
    comment: comment?.trim() || '',
  });
};

module.exports = {
  validateCreateComplaint,
  validateUpdateComplaint,
  validateComplaintQuery,
  validateSubmitFeedback,
};
