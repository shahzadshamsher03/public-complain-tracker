const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { emitToUser } = require('../config/socket');

const createNotification = async ({
  recipientId,
  type,
  title,
  message,
  data = {},
  metadata = {},
}) => {
  const notification = await Notification.create({
    recipient: recipientId,
    type,
    title,
    message,
    data,
    metadata,
  });

  const populated = await Notification.findById(notification._id).populate(
    'data.performedBy',
    'fullName username role'
  );

  const payload = {
    event: 'new_notification',
    notification: {
      _id: populated._id,
      type: populated.type,
      title: populated.title,
      message: populated.message,
      data: populated.data,
      metadata: populated.metadata,
      isRead: populated.isRead,
      createdAt: populated.createdAt,
    },
  };

  emitToUser(recipientId.toString(), 'notification', payload);

  return populated;
};

const getUserNotifications = async (userId, query = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 50);
  const skip = (page - 1) * limit;

  const filter = { recipient: userId };
  if (query.isRead !== undefined) {
    filter.isRead = query.isRead === 'true';
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOne({
    _id: notificationId,
    recipient: userId,
  });

  if (!notification) throw new ApiError(404, 'Notification not found');

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return notification;
};

const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  return { modifiedCount: result.modifiedCount };
};

const getUnreadCount = async (userId) => {
  const count = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });
  return { unreadCount: count };
};

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
};
