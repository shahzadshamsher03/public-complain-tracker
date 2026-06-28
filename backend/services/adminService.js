const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const OTP = require('../models/OTP');
const AdminTransfer = require('../models/AdminTransfer');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  COMPLAINT_STATUS,
  COMPLAINT_PRIORITY,
  COMPLAINT_SORT_FIELDS,
  NOTIFICATION_TYPE,
  ACTIVITY_ACTION,
  OTP_PURPOSE,
} = require('../utils/constants');
const { deleteImageFile } = require('../middlewares/uploadMiddleware');
const { logActivity, getActivityLogs } = require('./activityLogService');
const { createNotification } = require('./notificationService');
const { createAndSendOtp, verifyOtp } = require('./otpService');

const findComplaintByIdentifier = async (identifier) => {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);
  const query = isObjectId
    ? { $or: [{ _id: identifier }, { complaintId: identifier }] }
    : { complaintId: identifier };

  return Complaint.findOne(query)
    .populate('user', 'fullName username email mobile role isBlocked')
    .populate('timeline.updatedBy', 'fullName username role');
};

const buildAdminComplaintFilter = (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.userId) filter.user = query.userId;

  if (query.search) {
    filter.$or = [
      { complaintId: { $regex: query.search, $options: 'i' } },
      { area: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
      { customCategory: { $regex: query.search, $options: 'i' } },
    ];
  }

  if (query.fromDate || query.toDate) {
    filter.createdAt = {};
    if (query.fromDate) filter.createdAt.$gte = new Date(query.fromDate);
    if (query.toDate) filter.createdAt.$lte = new Date(query.toDate);
  }

  return filter;
};

const buildSortOptions = (query) => {
  const sortBy = COMPLAINT_SORT_FIELDS.includes(query.sortBy) ? query.sortBy : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  return { [sortBy]: sortOrder };
};

const getDashboardStats = async () => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const [
    totalUsers,
    totalComplaints,
    pending,
    inProgress,
    resolved,
    blockedUsers,
    dailyVolume,
    feedbackStats,
    resolvedCount,
    reopenedCount,
    topRatedDepartments,
    mostReopenedCategories,
  ] = await Promise.all([
    User.countDocuments(),
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: COMPLAINT_STATUS.PENDING }),
    Complaint.countDocuments({ status: COMPLAINT_STATUS.IN_PROGRESS }),
    Complaint.countDocuments({ status: COMPLAINT_STATUS.RESOLVED }),
    User.countDocuments({ isBlocked: true }),
    Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]),
    Complaint.aggregate([
      { $match: { 'feedback.isSubmitted': true } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$feedback.rating' },
          totalFeedback: { $sum: 1 },
          satisfiedFeedback: {
            $sum: { $cond: [{ $eq: ['$feedback.resolutionStatus', 'Yes'] }, 1, 0] },
          },
        },
      },
    ]),
    Complaint.countDocuments({ status: { $in: [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED] } }),
    Complaint.countDocuments({ status: COMPLAINT_STATUS.REOPENED }),
    Complaint.aggregate([
      { $match: { 'feedback.isSubmitted': true } },
      {
        $group: {
          _id: '$category',
          avgRating: { $avg: '$feedback.rating' },
        },
      },
      { $sort: { avgRating: -1 } },
      { $limit: 5 },
    ]),
    Complaint.aggregate([
      { $match: { status: COMPLAINT_STATUS.REOPENED } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const volumeMap = new Map(dailyVolume.map((item) => [item._id, item.count]));

  const complaintVolume = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const dateString = d.toISOString().slice(0, 10);
    const dayName = daysOfWeek[d.getUTCDay()];
    complaintVolume.push({
      name: dayName,
      date: dateString,
      complaints: volumeMap.get(dateString) || 0,
    });
  }

  const averageRating = feedbackStats[0]?.avgRating ? parseFloat(feedbackStats[0].avgRating.toFixed(1)) : 0;
  const citizenSatisfaction = feedbackStats[0]?.totalFeedback ? Math.round((feedbackStats[0].satisfiedFeedback / feedbackStats[0].totalFeedback) * 100) : 0;
  const resolvedVsReopenedRatio = (resolvedCount + reopenedCount) > 0
    ? Math.round((resolvedCount / (resolvedCount + reopenedCount)) * 100)
    : 0;

  return {
    totalUsers,
    totalComplaints,
    pending,
    inProgress,
    resolved,
    blockedUsers,
    complaintVolume,
    feedbackMetrics: {
      averageRating,
      citizenSatisfaction,
      resolvedCount,
      reopenedCount,
      resolvedVsReopenedRatio,
      topRatedDepartments,
      mostReopenedCategories,
    },
  };
};

const getComplaints = async (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = buildAdminComplaintFilter(query);
  const sort = buildSortOptions(query);

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('user', 'fullName username email mobile isBlocked')
      .sort(sort)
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

const getComplaint = async (identifier) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  return complaint;
};

const updateComplaintStatus = async (admin, identifier, { status, remarks, title }) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  const previousStatus = complaint.status;

  if (!Object.values(COMPLAINT_STATUS).includes(status)) {
    throw new ApiError(400, 'Invalid status');
  }

  if (status === COMPLAINT_STATUS.RESOLVED) {
    throw new ApiError(400, 'Setting status to Resolved requires uploading a resolution image. Please use the upload resolution endpoint.');
  }

  let statusChanged = complaint.status !== status;
  let timelinePushed = false;

  if (statusChanged) {
    complaint.status = status;
    complaint.timeline.push({
      status,
      title: title || `Status updated to ${status}`,
      remarks: remarks || '',
      updatedBy: admin._id,
    });
    timelinePushed = true;
  } else if (title && title.trim()) {
    complaint.timeline.push({
      status: complaint.status,
      title: title.trim(),
      remarks: remarks || '',
      updatedBy: admin._id,
    });
    timelinePushed = true;
  }

  if (remarks !== undefined) complaint.remarks = remarks;

  await complaint.save();

  const ownerId = complaint.user._id || complaint.user;

  await logActivity({
    action: ACTIVITY_ACTION.COMPLAINT_STATUS_UPDATE,
    performedBy: admin._id,
    targetComplaint: complaint._id,
    targetUser: ownerId,
    description: title
      ? `Complaint ${complaint.complaintId} progress updated: ${title}`
      : `Complaint ${complaint.complaintId} status changed from ${previousStatus} to ${status}`,
    metadata: { previousStatus, newStatus: status, title, remarks },
  });

  if (timelinePushed) {
    // Notify user of the progress update
    await createNotification({
      recipientId: ownerId,
      type: NOTIFICATION_TYPE.COMPLAINT_STATUS_UPDATED,
      title: 'Complaint Progress Updated',
      message: `New progress has been added to your complaint ${complaint.complaintId}.`,
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: status,
        title: title || `Status updated to ${status}`,
        remarks: remarks || '',
        performedBy: admin._id,
      },
      metadata: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        area: complaint.area,
        status: status,
        priority: complaint.priority,
      },
    });

    // Notify all admins of resolved status
    if (statusChanged && status === COMPLAINT_STATUS.RESOLVED) {
      const admins = await User.find({ role: ROLES.ADMIN });
      for (const adminUser of admins) {
        await createNotification({
          recipientId: adminUser._id,
          type: NOTIFICATION_TYPE.COMPLAINT_RESOLVED,
          title: 'Complaint Resolved',
          message: `Complaint ${complaint.complaintId} has been resolved.`,
          data: { complaintId: complaint.complaintId, complaintRef: complaint._id, status, performedBy: admin._id },
          metadata: {
            complaintId: complaint.complaintId,
            category: complaint.category,
            area: complaint.area,
            status: status,
            priority: complaint.priority,
          },
        });
      }
    }
  }

  return complaint.populate('user', 'fullName username email mobile');
};

const uploadResolutionImage = async (admin, identifier, afterImagePath, remarks) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  if (complaint.afterImage) await deleteImageFile(complaint.afterImage);
  complaint.afterImage = afterImagePath;

  if (remarks !== undefined) complaint.remarks = remarks;

  if (complaint.status !== COMPLAINT_STATUS.RESOLVED) {
    const previousStatus = complaint.status;
    complaint.status = COMPLAINT_STATUS.RESOLVED;
    complaint.timeline.push({
      status: COMPLAINT_STATUS.RESOLVED,
      title: 'Complaint Resolved',
      remarks: remarks || 'Resolution image uploaded — complaint resolved',
      updatedBy: admin._id,
    });

    await logActivity({
      action: ACTIVITY_ACTION.COMPLAINT_STATUS_UPDATE,
      performedBy: admin._id,
      targetComplaint: complaint._id,
      targetUser: complaint.user._id || complaint.user,
      description: `Complaint ${complaint.complaintId} resolved with resolution image`,
      metadata: { previousStatus, newStatus: COMPLAINT_STATUS.RESOLVED },
    });
  }

  await complaint.save();

  const ownerId = complaint.user._id || complaint.user;

  // 1. User notification
  await createNotification({
    recipientId: ownerId,
    type: NOTIFICATION_TYPE.COMPLAINT_STATUS_UPDATED,
    title: 'Resolution Available',
    message: 'The department has uploaded resolution proof for your complaint.',
    data: {
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      status: COMPLAINT_STATUS.RESOLVED,
      performedBy: admin._id,
    },
    metadata: {
      complaintId: complaint.complaintId,
      category: complaint.category,
      area: complaint.area,
      status: COMPLAINT_STATUS.RESOLVED,
      priority: complaint.priority,
    },
  });

  // 2. Admin notifications (to all admins)
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const adminUser of admins) {
    await createNotification({
      recipientId: adminUser._id,
      type: NOTIFICATION_TYPE.COMPLAINT_RESOLVED,
      title: 'Complaint Resolved',
      message: `Complaint ${complaint.complaintId} has been resolved.`,
      data: {
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        status: COMPLAINT_STATUS.RESOLVED,
        performedBy: admin._id,
      },
      metadata: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        area: complaint.area,
        status: COMPLAINT_STATUS.RESOLVED,
        priority: complaint.priority,
      },
    });
  }

  return complaint.populate('user', 'fullName username email mobile');
};

const deleteSpamComplaint = async (admin, identifier, reason) => {
  const complaint = await findComplaintByIdentifier(identifier);
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  const ownerId = complaint.user._id || complaint.user;
  const complaintId = complaint.complaintId;

  if (complaint.beforeImage) await deleteImageFile(complaint.beforeImage);
  if (complaint.afterImage) await deleteImageFile(complaint.afterImage);

  await complaint.deleteOne();

  await logActivity({
    action: ACTIVITY_ACTION.COMPLAINT_DELETED,
    performedBy: admin._id,
    targetUser: ownerId,
    description: `Spam complaint ${complaintId} deleted by admin`,
    metadata: { complaintId, reason },
  });

  await createNotification({
    recipientId: ownerId,
    type: NOTIFICATION_TYPE.COMPLAINT_DELETED,
    title: 'Complaint Removed',
    message: `Your complaint ${complaintId} was removed as it was identified as spam`,
    data: {
      complaintId,
      performedBy: admin._id,
    },
  });

  return { message: 'Spam complaint deleted successfully' };
};

const getUsers = async (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.isBlocked !== undefined) filter.isBlocked = query.isBlocked === 'true';
  if (query.isVerified !== undefined) filter.isVerified = query.isVerified === 'true';

  if (query.search) {
    filter.$or = [
      { fullName: { $regex: query.search, $options: 'i' } },
      { username: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { mobile: { $regex: query.search, $options: 'i' } },
    ];
  }

  const sortBy = ['createdAt', 'fullName', 'username'].includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getUser = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

const blockUser = async (admin, userId, reason) => {
  if (admin._id.toString() === userId) {
    throw new ApiError(400, 'You cannot block your own account');
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (user.role === ROLES.ADMIN) {
    throw new ApiError(403, 'Admin accounts cannot be blocked');
  }

  if (user.isBlocked) throw new ApiError(400, 'User is already blocked');

  user.isBlocked = true;
  await user.save();

  await logActivity({
    action: ACTIVITY_ACTION.USER_BLOCKED,
    performedBy: admin._id,
    targetUser: user._id,
    description: `User ${user.username} was blocked`,
    metadata: { reason },
  });

  // 1. Notify blocked user
  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.ACCOUNT_BLOCKED,
    title: 'Account Restricted',
    message: 'Your account has been temporarily restricted. Please contact support for assistance.',
    data: { performedBy: admin._id },
  });

  // 2. Notify all admins
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const adminUser of admins) {
    await createNotification({
      recipientId: adminUser._id,
      type: NOTIFICATION_TYPE.USER_BLOCKED,
      title: 'User Blocked',
      message: `${user.fullName}'s account has been blocked.`,
      data: { performedBy: admin._id },
    });
  }

  return user;
};

const unblockUser = async (admin, userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (!user.isBlocked) throw new ApiError(400, 'User is not blocked');

  user.isBlocked = false;
  await user.save();

  await logActivity({
    action: ACTIVITY_ACTION.USER_UNBLOCKED,
    performedBy: admin._id,
    targetUser: user._id,
    description: `User ${user.username} was unblocked`,
  });

  // 1. Notify user
  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.ACCOUNT_UNBLOCKED,
    title: 'Account Restored',
    message: 'Your account has been restored and you can continue using the platform.',
    data: { performedBy: admin._id },
  });

  // 2. Notify all admins
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const adminUser of admins) {
    await createNotification({
      recipientId: adminUser._id,
      type: NOTIFICATION_TYPE.USER_UNBLOCKED,
      title: 'User Restored',
      message: `${user.fullName}'s account has been restored.`,
      data: { performedBy: admin._id },
    });
  }

  return user;
};

const deleteUser = async (admin, userId) => {
  if (admin._id.toString() === userId) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (user.role === ROLES.ADMIN) {
    throw new ApiError(403, 'Admin accounts cannot be deleted');
  }

  const userComplaints = await Complaint.find({ user: userId });
  await Promise.all(
    userComplaints.map(async (complaint) => {
      if (complaint.beforeImage) await deleteImageFile(complaint.beforeImage);
      if (complaint.afterImage) await deleteImageFile(complaint.afterImage);
    })
  );

  // Notify all admins before user deletion
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const adminUser of admins) {
    await createNotification({
      recipientId: adminUser._id,
      type: NOTIFICATION_TYPE.USER_DELETED,
      title: 'User Account Deleted',
      message: `${user.fullName}'s account was removed from the platform.`,
      metadata: {
        userId: user._id,
        userName: user.fullName,
        deletedBy: admin.fullName,
      },
    });
  }

  await Promise.all([
    Complaint.deleteMany({ user: userId }),
    Notification.deleteMany({ recipient: userId }),
    OTP.deleteMany({ user: userId }),
    User.findByIdAndDelete(userId),
  ]);

  return { message: `User ${user.username} and associated data deleted successfully` };
};

const getUserComplaintHistory = async (userId, query) => {
  const user = await User.findById(userId).select('-password');
  if (!user) throw new ApiError(404, 'User not found');

  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = { user: userId };
  if (query.status) filter.status = query.status;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Complaint.countDocuments(filter),
  ]);

  return {
    user,
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const sendTransferOtp = async (admin, password) => {
  const user = await User.findById(admin._id).select('+password');
  if (!user) throw new ApiError(404, 'Admin not found');

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) throw new ApiError(401, 'The confirmation password is incorrect. Please try again.');

  return createAndSendOtp(user, OTP_PURPOSE.ADMIN_TRANSFER);
};

const verifyTransferOtp = async (admin, otp) => {
  const otpRecord = await OTP.findOne({
    email: admin.email.toLowerCase(),
    purpose: OTP_PURPOSE.ADMIN_TRANSFER,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  }).select('+otp');

  if (!otpRecord) {
    throw new ApiError(400, 'The security code (OTP) is incorrect or has expired. Please request a new one.');
  }

  const isValid = await otpRecord.compareOtp(otp);
  if (!isValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new ApiError(400, 'The security code (OTP) is incorrect. Please try again.');
  }

  return { success: true };
};

const completeTransfer = async (admin, { transferType, reason, password, otp, newAdminId, newAdminDetails }) => {
  const user = await User.findById(admin._id).select('+password');
  if (!user) throw new ApiError(404, 'We could not find your administrator account. Please try logging in again.');

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) throw new ApiError(401, 'The confirmation password you entered is incorrect. Please try again.');

  let newAdmin;

  if (transferType === 'existing') {
    if (!newAdminId) throw new ApiError(400, 'Please select the administrator you would like to transfer rights to.');
    newAdmin = await User.findById(newAdminId);
    if (!newAdmin) throw new ApiError(404, 'The administrator account you selected could not be found. Please try again.');
    if (newAdmin.role !== ROLES.ADMIN) {
      throw new ApiError(400, 'The selected account must be an administrator.');
    }

    newAdmin.activeAdmin = true;
    newAdmin.currentAdmin = true;
    newAdmin.isBlocked = false;
    await newAdmin.save();
  } else if (transferType === 'new') {
    if (!newAdminDetails) throw new ApiError(400, 'Please fill in all the details for the new administrator.');
    const { fullName, username, email, mobile, password: newPassword, department } = newAdminDetails;

    if (!fullName || !username || !email || !mobile || !newPassword) {
      throw new ApiError(400, 'Please complete all required fields to create the new administrator account.');
    }

    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
    if (!usernameRegex.test(username.trim())) {
      throw new ApiError(400, 'The username must be between 3 and 30 characters long and can only contain letters, numbers, or underscores.');
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email.trim())) {
      throw new ApiError(400, 'Please enter a valid email address (for example: name@example.com).');
    }

    const mobileRegex = /^[6-9]\d{9}$/;
    if (!mobileRegex.test(mobile.trim())) {
      throw new ApiError(400, 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
    }

    if (newPassword.length < 8) {
      throw new ApiError(400, 'The password must be at least 8 characters long.');
    }

    const conflict = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { username: username.toLowerCase() },
        { mobile },
      ],
    });

    if (conflict) {
      if (conflict.email === email.toLowerCase()) throw new ApiError(409, 'This email address is already in use. Please use a different email.');
      if (conflict.username === username.toLowerCase()) throw new ApiError(409, 'This username is already taken. Please choose another username.');
      throw new ApiError(409, 'This mobile number is already registered. Please use another mobile number.');
    }

    newAdmin = await User.create({
      fullName,
      username,
      email,
      mobile,
      password: newPassword,
      role: ROLES.ADMIN,
      isVerified: true,
      isBlocked: false,
      activeAdmin: true,
      currentAdmin: true,
      department: department || null,
    });
  } else {
    throw new ApiError(400, 'Please select a valid transfer option.');
  }

  const oldAdmin = user;
  oldAdmin.activeAdmin = false;
  oldAdmin.currentAdmin = false;
  oldAdmin.isBlocked = false;
  await oldAdmin.save();

  const transfer = await AdminTransfer.create({
    oldAdmin: oldAdmin._id,
    newAdmin: newAdmin._id,
    transferredBy: oldAdmin._id,
    reason,
    transferDate: new Date(),
  });

  await logActivity({
    action: ACTIVITY_ACTION.ADMIN_TRANSFER,
    performedBy: oldAdmin._id,
    targetUser: newAdmin._id,
    description: `Administration rights transferred from ${oldAdmin.fullName} to ${newAdmin.fullName}`,
    metadata: {
      oldAdmin: oldAdmin._id,
      newAdmin: newAdmin._id,
      reason,
      timestamp: new Date(),
    },
  });

  await createNotification({
    recipientId: newAdmin._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Administration Rights Granted',
    message: 'You have been assigned as the active administrator of the Public Complaint Tracker.',
  });

  await createNotification({
    recipientId: oldAdmin._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Administration Rights Transferred',
    message: 'You have successfully transferred administration rights.',
  });

  const allAdmins = await User.find({ role: ROLES.ADMIN });
  for (const ad of allAdmins) {
    await createNotification({
      recipientId: ad._id,
      type: NOTIFICATION_TYPE.GENERAL,
      title: 'Administration Transfer Completed',
      message: `Administration rights have been transferred from ${oldAdmin.fullName} to ${newAdmin.fullName}.`,
    });
  }

  return transfer;
};

const getTransferHistory = async (query = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.search) {
    const users = await User.find({
      fullName: { $regex: query.search, $options: 'i' },
    });
    const userIds = users.map((u) => u._id);
    filter.$or = [
      { oldAdmin: { $in: userIds } },
      { newAdmin: { $in: userIds } },
      { reason: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [transfers, total] = await Promise.all([
    AdminTransfer.find(filter)
      .populate('oldAdmin', 'fullName username email mobile department')
      .populate('newAdmin', 'fullName username email mobile department')
      .populate('transferredBy', 'fullName username')
      .sort({ transferDate: -1 })
      .skip(skip)
      .limit(limit),
    AdminTransfer.countDocuments(filter),
  ]);

  return {
    transfers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

module.exports = {
  getDashboardStats,
  getComplaints,
  getComplaint,
  updateComplaintStatus,
  uploadResolutionImage,
  deleteSpamComplaint,
  getUsers,
  getUser,
  blockUser,
  unblockUser,
  deleteUser,
  getUserComplaintHistory,
  getActivityLogs,
  sendTransferOtp,
  verifyTransferOtp,
  completeTransfer,
  getTransferHistory,
};
