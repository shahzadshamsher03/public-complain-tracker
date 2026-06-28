const adminService = require('../services/adminService');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getImageUrl } = require('../middlewares/uploadMiddleware');

const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getDashboardStats();
  res.status(200).json(new ApiResponse(200, 'Dashboard stats fetched successfully', { stats }));
});

const getComplaints = asyncHandler(async (req, res) => {
  const result = await adminService.getComplaints(req.validatedQuery || req.query);
  res.status(200).json(new ApiResponse(200, 'Complaints fetched successfully', result));
});

const getComplaint = asyncHandler(async (req, res) => {
  const complaint = await adminService.getComplaint(req.params.id);
  res.status(200).json(new ApiResponse(200, 'Complaint fetched successfully', { complaint }));
});

const updateComplaintStatus = asyncHandler(async (req, res) => {
  const complaint = await adminService.updateComplaintStatus(
    req.user,
    req.params.id,
    req.body
  );
  res.status(200).json(new ApiResponse(200, 'Complaint status updated successfully', { complaint }));
});

const uploadResolutionImage = asyncHandler(async (req, res) => {
  const afterImageUrl = getImageUrl(req.file);
  if (!afterImageUrl) {
    throw new ApiError(400, 'Resolution image is required');
  }

  const complaint = await adminService.uploadResolutionImage(
    req.user,
    req.params.id,
    afterImageUrl,
    req.body.remarks
  );

  res.status(200).json(
    new ApiResponse(200, 'Resolution image uploaded successfully', { complaint })
  );
});

const deleteSpamComplaint = asyncHandler(async (req, res) => {
  const result = await adminService.deleteSpamComplaint(
    req.user,
    req.params.id,
    req.body.reason
  );
  res.status(200).json(new ApiResponse(200, result.message));
});

const getUsers = asyncHandler(async (req, res) => {
  const result = await adminService.getUsers(req.validatedQuery || req.query);
  res.status(200).json(new ApiResponse(200, 'Users fetched successfully', result));
});

const getUser = asyncHandler(async (req, res) => {
  const user = await adminService.getUser(req.params.id);
  res.status(200).json(new ApiResponse(200, 'User fetched successfully', { user }));
});

const blockUser = asyncHandler(async (req, res) => {
  const user = await adminService.blockUser(req.user, req.params.id, req.body.reason);
  res.status(200).json(new ApiResponse(200, 'User blocked successfully', { user }));
});

const unblockUser = asyncHandler(async (req, res) => {
  const user = await adminService.unblockUser(req.user, req.params.id);
  res.status(200).json(new ApiResponse(200, 'User unblocked successfully', { user }));
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteUser(req.user, req.params.id);
  res.status(200).json(new ApiResponse(200, result.message));
});

const getUserComplaintHistory = asyncHandler(async (req, res) => {
  const result = await adminService.getUserComplaintHistory(req.params.id, req.query);
  res.status(200).json(new ApiResponse(200, 'User complaint history fetched successfully', result));
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const result = await adminService.getActivityLogs(req.validatedQuery || req.query);
  res.status(200).json(new ApiResponse(200, 'Activity logs fetched successfully', result));
});

const sendTransferOtp = asyncHandler(async (req, res) => {
  const result = await adminService.sendTransferOtp(req.user, req.body.password);
  res.status(200).json(new ApiResponse(200, 'OTP sent successfully', result));
});

const verifyTransferOtp = asyncHandler(async (req, res) => {
  const result = await adminService.verifyTransferOtp(req.user, req.body.otp);
  res.status(200).json(new ApiResponse(200, 'OTP verified successfully', result));
});

const completeTransfer = asyncHandler(async (req, res) => {
  const transfer = await adminService.completeTransfer(req.user, req.body);
  res.status(200).json(new ApiResponse(200, 'Administration rights transferred successfully', { transfer }));
});

const getTransferHistory = asyncHandler(async (req, res) => {
  const result = await adminService.getTransferHistory(req.query);
  res.status(200).json(new ApiResponse(200, 'Transfer history fetched successfully', result));
});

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
