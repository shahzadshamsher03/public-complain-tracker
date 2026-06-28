const authService = require('../services/authService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setTokenCookie = (res, token) => {
  res.cookie('token', token, cookieOptions);
};

const clearTokenCookie = (res) => {
  res.cookie('token', '', { ...cookieOptions, maxAge: 0 });
};

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  setTokenCookie(res, result.token);
  res.status(201).json(
    new ApiResponse(201, result.message, { user: result.user, token: result.token })
  );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmailOtp(req.body);
  setTokenCookie(res, result.token);
  res.status(200).json(
    new ApiResponse(200, result.message, { user: result.user, token: result.token })
  );
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  setTokenCookie(res, result.token);
  res.status(200).json(
    new ApiResponse(200, result.message, { user: result.user, token: result.token })
  );
});

const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.status(200).json(new ApiResponse(200, 'Logout successful'));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.status(200).json(new ApiResponse(200, result.message));
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  res.status(200).json(new ApiResponse(200, result.message));
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user._id, req.body);
  clearTokenCookie(res);
  res.status(200).json(new ApiResponse(200, result.message));
});

const resendVerificationOtp = asyncHandler(async (req, res) => {
  const result = await authService.resendVerificationOtp(req.body);
  res.status(200).json(new ApiResponse(200, result.message));
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, 'Profile fetched successfully', { user: req.user }));
});

const sendChangePasswordOtp = asyncHandler(async (req, res) => {
  const result = await authService.sendChangePasswordOtp(req.user);
  res.status(200).json(new ApiResponse(200, 'Verification code sent to your registered email.', result));
});

const verifyAndChangePassword = asyncHandler(async (req, res) => {
  const result = await authService.verifyAndChangePassword(req.user._id, req.body.otp, req.body.newPassword);
  clearTokenCookie(res);
  res.status(200).json(new ApiResponse(200, 'Password changed successfully.'));
});

const updateProfile = asyncHandler(async (req, res) => {
  const result = await authService.updateProfile(req.user._id, req.body);
  res.status(200).json(new ApiResponse(200, 'Profile updated successfully', { user: result.user }));
});

module.exports = {
  register,
  verifyEmail,
  login,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  resendVerificationOtp,
  getMe,
  sendChangePasswordOtp,
  verifyAndChangePassword,
  updateProfile,
};
