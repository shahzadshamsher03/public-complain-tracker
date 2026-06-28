const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  action,
  performedBy,
  targetUser = null,
  targetComplaint = null,
  description,
  metadata = {},
}) => {
  return ActivityLog.create({
    action,
    performedBy,
    targetUser,
    targetComplaint,
    description,
    metadata,
  });
};

const getActivityLogs = async (query = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.action) filter.action = query.action;
  if (query.performedBy) filter.performedBy = query.performedBy;
  if (query.targetComplaint) filter.targetComplaint = query.targetComplaint;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('performedBy', 'fullName username role')
      .populate('targetUser', 'fullName username email')
      .populate('targetComplaint', 'complaintId status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

module.exports = { logActivity, getActivityLogs };
