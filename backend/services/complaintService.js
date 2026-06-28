const Complaint = require('../models/Complaint');
const Counter = require('../models/Counter');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  COMPLAINT_STATUS,
  COMPLAINT_PRIORITY,
  NOTIFICATION_TYPE,
} = require('../utils/constants');
const { deleteImageFile } = require('../middlewares/uploadMiddleware');
const { createNotification } = require('./notificationService');

const generateComplaintId = async () => {
  const year = new Date().getFullYear();
  const seq = await Counter.getNextSequence(`complaint_${year}`);
  return `CMP-${year}-${String(seq).padStart(6, '0')}`;
};

const isStaff = (role) => role === ROLES.OFFICER || role === ROLES.ADMIN;

const buildComplaintFilter = (user, query) => {
  const filter = {};

  if (!isStaff(user.role)) {
    filter.user = user._id;
  } else if (query.userId) {
    filter.user = query.userId;
  }

  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;

  if (query.search) {
    filter.$or = [
      { complaintId: { $regex: query.search, $options: 'i' } },
      { area: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
    ];
  }

  return filter;
};

const findComplaintByIdentifier = async (identifier) => {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);
  const query = isObjectId
    ? { $or: [{ _id: identifier }, { complaintId: identifier }] }
    : { complaintId: identifier };

  return Complaint.findOne(query)
    .populate('user', 'fullName username email mobile')
    .populate('timeline.updatedBy', 'fullName username role');
};

const assertComplaintAccess = (complaint, user) => {
  if (isStaff(user.role)) return;
  const ownerId = complaint.user._id?.toString() || complaint.user.toString();
  if (ownerId !== user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to access this complaint');
  }
};

const addTimelineEntry = (complaint, status, remarks, updatedBy, title) => {
  complaint.timeline.push({
    status,
    title: title || `Status updated to ${status}`,
    remarks: remarks || '',
    updatedBy,
  });
};

const createComplaint = async (user, data, beforeImageUrl) => {
  const complaintId = await generateComplaintId();

  const complaint = await Complaint.create({
    complaintId,
    user: user._id,
    title: data.title,
    category: data.category,
    customCategory: data.customCategory,
    description: data.description,
    area: data.area,
    landmark: data.landmark,
    street: data.street,
    wardNumber: data.wardNumber,
    pincode: data.pincode,
    latitude: data.latitude,
    longitude: data.longitude,
    beforeImage: beforeImageUrl,
    priority: data.priority || COMPLAINT_PRIORITY.MEDIUM,
    status: COMPLAINT_STATUS.PENDING,
    timeline: [
      {
        status: COMPLAINT_STATUS.PENDING,
        remarks: 'Complaint submitted',
        updatedBy: user._id,
      },
    ],
  });

  // Notify user that their complaint was successfully created
  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.COMPLAINT_CREATED,
    title: 'Complaint Submitted Successfully',
    message: `Your complaint regarding ${complaint.category} has been registered successfully. Complaint ID: ${complaint.complaintId}.`,
    data: {
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      status: complaint.status,
    },
    metadata: {
      complaintId: complaint.complaintId,
      category: complaint.category,
      area: complaint.area,
      status: 'Pending',
    },
  });

  // Notify all admins of the new complaint
  const admins = await User.find({ role: ROLES.ADMIN });
  const isHighPriority = complaint.priority === COMPLAINT_PRIORITY.HIGH;
  const adminTitle = isHighPriority ? 'High Priority Complaint' : 'New Complaint Registered';
  const adminMessage = isHighPriority
    ? `A high-priority ${complaint.category} complaint was submitted in ${complaint.area}.`
    : `${user.fullName} submitted a ${complaint.category} complaint in ${complaint.area}.`;

  for (const admin of admins) {
    await createNotification({
      recipientId: admin._id,
      type: NOTIFICATION_TYPE.NEW_COMPLAINT,
      title: adminTitle,
      message: adminMessage,
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: complaint.status,
      },
      metadata: {
        complaintId: complaint.complaintId,
        userId: user._id,
        userName: user.fullName,
        category: complaint.category,
        area: complaint.area,
        priority: complaint.priority,
        status: 'Pending',
      },
    });
  }

  return complaint.populate('user', 'fullName username email mobile');
};

const getComplaints = async (user, query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = buildComplaintFilter(user, query);

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('user', 'fullName username email mobile')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);

  return {
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getComplaint = async (identifier, user) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  assertComplaintAccess(complaint, user);
  return complaint;
};

const updateComplaint = async (identifier, user, data, files = {}) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  assertComplaintAccess(complaint, user);

  const staff = isStaff(user.role);
  const isOwner = complaint.user._id.toString() === user._id.toString();
  let statusChanged = false;
  let reopened = false;

  const oldPriority = complaint.priority;

  if (staff) {
    if (data.status) {
      if (!Object.values(COMPLAINT_STATUS).includes(data.status)) {
        throw new ApiError(400, 'Invalid status');
      }
      if (complaint.status !== data.status) {
        complaint.status = data.status;
        statusChanged = true;
      }
    }

    if (data.priority) complaint.priority = data.priority;
    if (data.remarks !== undefined) complaint.remarks = data.remarks;

    if (files.afterImage) {
      if (complaint.afterImage) await deleteImageFile(complaint.afterImage);
      complaint.afterImage = files.afterImage;
    }
  }

  if (isOwner && complaint.status === COMPLAINT_STATUS.PENDING) {
    const editableFields = [
      'title', 'category', 'customCategory', 'description',
      'area', 'landmark', 'street', 'wardNumber', 'pincode',
      'latitude', 'longitude'
    ];
    editableFields.forEach((field) => {
      if (data[field] !== undefined) complaint[field] = data[field];
    });

    if (data.priority && !staff) complaint.priority = data.priority;

    if (files.beforeImage) {
      if (complaint.beforeImage) await deleteImageFile(complaint.beforeImage);
      complaint.beforeImage = files.beforeImage;
    }
  } else if (isOwner && complaint.status === COMPLAINT_STATUS.RESOLVED && (data.status === COMPLAINT_STATUS.PENDING || data.status === COMPLAINT_STATUS.REOPENED)) {
    complaint.status = COMPLAINT_STATUS.REOPENED;
    statusChanged = true;
    reopened = true;
  } else if (!staff) {
    throw new ApiError(403, 'You can only update pending complaints');
  }

  if (statusChanged) {
    addTimelineEntry(
      complaint,
      complaint.status,
      data.remarks || (reopened ? 'User reopened complaint for further review' : `Status updated to ${complaint.status}`),
      user._id,
      reopened ? 'Complaint Reopened' : undefined
    );
  }

  await complaint.save();

  // Send High Priority Complaint notification if priority changed to High
  if (complaint.priority === COMPLAINT_PRIORITY.HIGH && oldPriority !== COMPLAINT_PRIORITY.HIGH) {
    const admins = await User.find({ role: ROLES.ADMIN });
    for (const admin of admins) {
      await createNotification({
        recipientId: admin._id,
        type: NOTIFICATION_TYPE.HIGH_PRIORITY_COMPLAINT,
        title: 'High Priority Complaint',
        message: `A high-priority ${complaint.category} complaint was submitted in ${complaint.area}.`,
        data: {
          complaintId: complaint.complaintId,
          complaintRef: complaint._id,
          status: complaint.status,
        },
        metadata: {
          complaintId: complaint.complaintId,
          category: complaint.category,
          area: complaint.area,
          status: complaint.status,
          priority: complaint.priority,
        },
      });
    }
  }

  // Send Reopened notification to all admins
  if (reopened) {
    const admins = await User.find({ role: ROLES.ADMIN });
    for (const admin of admins) {
      await createNotification({
        recipientId: admin._id,
        type: NOTIFICATION_TYPE.COMPLAINT_REOPENED,
        title: 'Complaint Reopened',
        message: `Complaint ${complaint.complaintId} has been reopened by the citizen.`,
        data: {
          complaintId: complaint.complaintId,
          complaintRef: complaint._id,
          status: complaint.status,
        },
        metadata: {
          complaintId: complaint.complaintId,
          category: complaint.category,
          area: complaint.area,
          status: complaint.status,
          priority: complaint.priority,
        },
      });
    }
  }

  return complaint.populate('user', 'fullName username email mobile');
};

const deleteComplaint = async (identifier, user) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  const isOwner = complaint.user._id.toString() === user._id.toString();
  const staff = isStaff(user.role);

  if (!staff && !isOwner) {
    throw new ApiError(403, 'You do not have permission to delete this complaint');
  }

  if (!staff && complaint.status !== COMPLAINT_STATUS.PENDING) {
    throw new ApiError(400, 'Only pending complaints can be deleted');
  }

  if (complaint.beforeImage) await deleteImageFile(complaint.beforeImage);
  if (complaint.afterImage) await deleteImageFile(complaint.afterImage);

  await complaint.deleteOne();
  return { message: 'Complaint deleted successfully' };
};

const submitFeedback = async (identifier, user, data) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  assertComplaintAccess(complaint, user);

  if (complaint.status !== COMPLAINT_STATUS.RESOLVED) {
    throw new ApiError(400, 'You can only submit feedback for complaints that are marked as resolved.');
  }

  const { resolutionStatus, rating, comment } = data;

  // Save feedback details
  complaint.feedback = {
    isSubmitted: true,
    resolutionStatus,
    rating,
    comment,
    submittedAt: new Date(),
  };

  const oldStatus = complaint.status; // 'Resolved'

  // Add feedback timeline entry
  complaint.timeline.push({
    status: oldStatus,
    title: 'Feedback Submitted',
    remarks: `Citizen Rating: ${rating}/5\nCitizen Comment: ${comment || 'No comment'}`,
    updatedBy: user._id,
  });

  const admins = await User.find({ role: ROLES.ADMIN });

  if (resolutionStatus === 'Yes') {
    complaint.status = COMPLAINT_STATUS.CLOSED;
    
    // Add closure timeline entry
    complaint.timeline.push({
      status: COMPLAINT_STATUS.CLOSED,
      title: 'Complaint Closed',
      remarks: 'Citizen accepted resolution.',
      updatedBy: user._id,
    });

    await complaint.save();

    // Send thank you notification to citizen
    await createNotification({
      recipientId: user._id,
      type: NOTIFICATION_TYPE.GENERAL,
      title: 'Feedback Received',
      message: 'Thank you for your feedback.',
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: complaint.status,
      },
      metadata: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        area: complaint.area,
        status: complaint.status,
      },
    });

  } else if (resolutionStatus === 'Partially') {
    complaint.status = COMPLAINT_STATUS.REOPENED;

    // Add reopened timeline entry
    complaint.timeline.push({
      status: COMPLAINT_STATUS.REOPENED,
      title: 'Complaint Reopened',
      remarks: 'Citizen reported partial resolution.',
      updatedBy: user._id,
    });

    await complaint.save();

    // Send citizen notification
    await createNotification({
      recipientId: user._id,
      type: NOTIFICATION_TYPE.COMPLAINT_STATUS_UPDATED,
      title: 'Complaint Reopened',
      message: 'Citizen reported partial resolution.',
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: complaint.status,
      },
      metadata: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        area: complaint.area,
        status: complaint.status,
      },
    });

    // Send admin notification
    for (const admin of admins) {
      await createNotification({
        recipientId: admin._id,
        type: NOTIFICATION_TYPE.COMPLAINT_REOPENED,
        title: 'Partial Resolution Reported',
        message: `Citizen reported partial resolution for complaint ${complaint.complaintId}.`,
        data: {
          complaintId: complaint.complaintId,
          complaintRef: complaint._id,
          status: complaint.status,
        },
        metadata: {
          complaintId: complaint.complaintId,
          category: complaint.category,
          area: complaint.area,
          status: complaint.status,
        },
      });
    }

  } else if (resolutionStatus === 'No') {
    complaint.status = COMPLAINT_STATUS.REOPENED;

    // Add reopened timeline entry
    complaint.timeline.push({
      status: COMPLAINT_STATUS.REOPENED,
      title: 'Complaint Reopened',
      remarks: 'Citizen reported issue not resolved.',
      updatedBy: user._id,
    });

    await complaint.save();

    // Send citizen notification
    await createNotification({
      recipientId: user._id,
      type: NOTIFICATION_TYPE.COMPLAINT_STATUS_UPDATED,
      title: 'Complaint Reopened',
      message: 'Citizen reported issue not resolved.',
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: complaint.status,
      },
      metadata: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        area: complaint.area,
        status: complaint.status,
      },
    });

    // Send admin notification
    for (const admin of admins) {
      await createNotification({
        recipientId: admin._id,
        type: NOTIFICATION_TYPE.COMPLAINT_REOPENED,
        title: 'Complaint Reopened by Citizen',
        message: `Citizen reported that complaint ${complaint.complaintId} is not resolved.`,
        data: {
          complaintId: complaint.complaintId,
          complaintRef: complaint._id,
          status: complaint.status,
        },
        metadata: {
          complaintId: complaint.complaintId,
          category: complaint.category,
          area: complaint.area,
          status: complaint.status,
        },
      });
    }
  }

  return complaint.populate('user', 'fullName username email mobile');
};

module.exports = {
  createComplaint,
  getComplaints,
  getComplaint,
  updateComplaint,
  deleteComplaint,
  submitFeedback,
};
