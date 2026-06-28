const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/jwt');
const { OTP_PURPOSE, ROLES, NOTIFICATION_TYPE } = require('../utils/constants');
const { createAndSendOtp, verifyOtp } = require('./otpService');
const { createNotification } = require('./notificationService');

const buildLoginQuery = (identifier) => {
  const normalized = identifier.trim().toLowerCase();
  const isEmail = /^\S+@\S+\.\S+$/.test(normalized);
  const isMobile = /^[6-9]\d{9}$/.test(identifier.trim());

  if (isEmail) return { email: normalized };
  if (isMobile) return { mobile: identifier.trim() };
  return { username: normalized };
};

const sanitizeUser = (user) => {
  const data = user.toJSON ? user.toJSON() : user;
  return data;
};

const register = async ({ fullName, username, email, mobile, password, role }) => {
  const existingUser = await User.findOne({
    $or: [
      { email: email.toLowerCase() },
      { username: username.toLowerCase() },
      { mobile },
    ],
  });

  if (existingUser) {
    if (existingUser.email === email.toLowerCase()) {
      throw new ApiError(409, 'Email is already registered');
    }
    if (existingUser.username === username.toLowerCase()) {
      throw new ApiError(409, 'Username is already taken');
    }
    throw new ApiError(409, 'Mobile number is already registered');
  }

  const user = await User.create({
    fullName,
    username,
    email,
    mobile,
    password,
    role,
    isVerified: true,
  });

  const token = signToken({ id: user._id, role: user.role });

  // 1. Send User Welcome Notification
  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Welcome to Public Complaint Tracker',
    message: 'Your account has been created successfully. You can now submit and track complaints.',
  });

  // 2. Send Admin Notification to all admins
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const admin of admins) {
    await createNotification({
      recipientId: admin._id,
      type: NOTIFICATION_TYPE.USER_REGISTERED,
      title: 'New User Registered',
      message: `${user.fullName} joined the Public Complaint Tracker platform.`,
      metadata: {
        userId: user._id,
        userName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    });
  }

  return {
    user: sanitizeUser(user),
    token,
    message: 'Registration successful',
  };
};

const verifyEmailOtp = async ({ email, otp }) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new ApiError(404, 'User not found');
  if (user.isVerified) throw new ApiError(400, 'Email is already verified');

  await verifyOtp(email, otp, OTP_PURPOSE.EMAIL_VERIFICATION);

  user.isVerified = true;
  await user.save();

  const token = signToken({ id: user._id, role: user.role });

  // 1. Send User Welcome Notification
  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Welcome to Public Complaint Tracker',
    message: 'Your account has been created successfully. You can now submit and track complaints.',
  });

  // 2. Send Admin Notification to all admins
  const admins = await User.find({ role: ROLES.ADMIN });
  for (const admin of admins) {
    await createNotification({
      recipientId: admin._id,
      type: NOTIFICATION_TYPE.USER_REGISTERED,
      title: 'New User Registered',
      message: `${user.fullName} joined the Public Complaint Tracker platform.`,
      metadata: {
        userId: user._id,
        userName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    });
  }

  return {
    user: sanitizeUser(user),
    token,
    message: 'Email verified successfully',
  };
};

const login = async ({ identifier, password }) => {
  const query = buildLoginQuery(identifier);
  const user = await User.findOne(query).select('+password');

  if (!user) throw new ApiError(401, 'Invalid credentials');

  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked. Contact support.');



  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) throw new ApiError(401, 'Invalid credentials');

  if (!user.isVerified) {
    throw new ApiError(403, 'Please verify your email before logging in');
  }

  const token = signToken({ id: user._id, role: user.role });

  return {
    user: sanitizeUser(user),
    token,
    message: 'Login successful',
  };
};

const forgotPassword = async ({ email }) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { message: 'If the email exists, a password reset OTP has been sent' };
  }

  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked. Contact support.');

  await createAndSendOtp(user, OTP_PURPOSE.FORGOT_PASSWORD);

  return { message: 'If the email exists, a password reset OTP has been sent' };
};

const resetPassword = async ({ email, otp, newPassword }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  if (user.isBlocked) throw new ApiError(403, 'Your account has been blocked. Contact support.');

  await verifyOtp(email, otp, OTP_PURPOSE.FORGOT_PASSWORD);

  user.password = newPassword;
  await user.save();

  return { message: 'Password reset successful. You can now log in with your new password.' };
};

const changePassword = async (userId, { newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  user.password = newPassword;
  await user.save();

  return { message: 'Password changed successfully' };
};

const resendVerificationOtp = async ({ email }) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new ApiError(404, 'User not found');
  if (user.isVerified) throw new ApiError(400, 'Email is already verified');

  await createAndSendOtp(user, OTP_PURPOSE.EMAIL_VERIFICATION);

  return { message: 'Verification OTP sent to your email' };
};

const sendChangePasswordOtp = async (user) => {
  return createAndSendOtp(user, OTP_PURPOSE.PASSWORD_CHANGE);
};

const verifyAndChangePassword = async (userId, otp, newPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  await verifyOtp(user.email, otp, OTP_PURPOSE.PASSWORD_CHANGE);

  user.password = newPassword;
  await user.save();

  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Password Updated',
    message: 'Your account password was successfully changed.',
  });

  const { sendEmail } = require('./emailService');
  await sendEmail({
    to: user.email,
    subject: 'Password Updated - Public Complaint Tracker',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Public Complaint Tracker</h2>
        <p>Hello ${user.fullName},</p>
        <p>Your account password was successfully changed. If you did not perform this action, please contact support immediately.</p>
      </div>
    `,
  });

  return { message: 'Password changed successfully' };
};

const updateProfile = async (userId, { fullName, mobile }) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  const existingMobile = await User.findOne({ mobile, _id: { $ne: userId } });
  if (existingMobile) {
    throw new ApiError(409, 'Mobile number is already registered');
  }

  user.fullName = fullName;
  user.mobile = mobile;
  await user.save();

  await createNotification({
    recipientId: user._id,
    type: NOTIFICATION_TYPE.GENERAL,
    title: 'Profile Updated',
    message: 'Your profile details have been successfully updated.',
  });

  return { user };
};

module.exports = {
  register,
  verifyEmailOtp,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
  resendVerificationOtp,
  sendChangePasswordOtp,
  verifyAndChangePassword,
  updateProfile,
};
