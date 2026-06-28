const { ROLES } = require('../utils/constants');

const emailRegex = /^\S+@\S+\.\S+$/;
const mobileRegex = /^[6-9]\d{9}$/;
const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;

const success = (data) => ({ success: true, data });
const failure = (errors) => ({ success: false, errors });

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const validatePassword = (password) => {
  if (!isNonEmptyString(password)) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
};

const validateRegister = (body) => {
  const errors = [];
  const { fullName, username, email, mobile, password, role } = body;

  if (!isNonEmptyString(fullName)) errors.push('Full name is required');
  if (!isNonEmptyString(username)) {
    errors.push('Username is required');
  } else if (!usernameRegex.test(username)) {
    errors.push('Username must be 3-30 characters and contain only letters, numbers, or underscores');
  }
  if (!isNonEmptyString(email)) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please provide a valid email');
  }
  if (!isNonEmptyString(mobile)) {
    errors.push('Mobile number is required');
  } else if (!mobileRegex.test(mobile.trim())) {
    errors.push('Please provide a valid 10-digit mobile number');
  }

  const passwordError = validatePassword(password);
  if (passwordError) errors.push(passwordError);

  if (role && !Object.values(ROLES).includes(role)) {
    errors.push(`Role must be one of: ${Object.values(ROLES).join(', ')}`);
  }

  if (errors.length) return failure(errors);

  return success({
    fullName: fullName.trim(),
    username: username.trim().toLowerCase(),
    email: email.trim().toLowerCase(),
    mobile: mobile.trim(),
    password,
    ...(role && { role }),
  });
};

const validateLogin = (body) => {
  const errors = [];
  const { identifier, password } = body;

  if (!isNonEmptyString(identifier)) errors.push('Username, email, or mobile is required');

  const passwordError = validatePassword(password);
  if (passwordError) errors.push(passwordError);

  if (errors.length) return failure(errors);

  return success({
    identifier: identifier.trim(),
    password,
  });
};

const validateVerifyOtp = (body) => {
  const errors = [];
  const { email, otp } = body;

  if (!isNonEmptyString(email)) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please provide a valid email');
  }
  if (!isNonEmptyString(otp)) {
    errors.push('OTP is required');
  } else if (!/^\d{6}$/.test(otp)) {
    errors.push('OTP must be a 6-digit number');
  }

  if (errors.length) return failure(errors);

  return success({
    email: email.trim().toLowerCase(),
    otp: otp.trim(),
  });
};

const validateForgotPassword = (body) => {
  const errors = [];
  const { email } = body;

  if (!isNonEmptyString(email)) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please provide a valid email');
  }

  if (errors.length) return failure(errors);

  return success({ email: email.trim().toLowerCase() });
};

const validateResetPassword = (body) => {
  const errors = [];
  const { email, otp, newPassword } = body;

  if (!isNonEmptyString(email)) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please provide a valid email');
  }
  if (!isNonEmptyString(otp)) {
    errors.push('OTP is required');
  } else if (!/^\d{6}$/.test(otp)) {
    errors.push('OTP must be a 6-digit number');
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) errors.push(passwordError);

  if (errors.length) return failure(errors);

  return success({
    email: email.trim().toLowerCase(),
    otp: otp.trim(),
    newPassword,
  });
};

const validateChangePassword = (body) => {
  const errors = [];
  const { newPassword } = body;

  const passwordError = validatePassword(newPassword);
  if (passwordError) errors.push(passwordError);

  if (errors.length) return failure(errors);

  return success({ newPassword });
};

const validateResendOtp = validateForgotPassword;

const validateUpdateProfile = (body) => {
  const errors = [];
  const { fullName, mobile } = body;

  if (!isNonEmptyString(fullName)) errors.push('Full name is required');
  if (!isNonEmptyString(mobile)) {
    errors.push('Mobile number is required');
  } else if (!mobileRegex.test(mobile.trim())) {
    errors.push('Please provide a valid 10-digit mobile number');
  }

  if (errors.length) return failure(errors);

  return success({ fullName: fullName.trim(), mobile: mobile.trim() });
};

const validateVerifyAndChangePassword = (body) => {
  const errors = [];
  const { otp, newPassword } = body;

  if (!isNonEmptyString(otp)) {
    errors.push('OTP is required');
  } else if (!/^\d{6}$/.test(otp)) {
    errors.push('OTP must be a 6-digit number');
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) errors.push(passwordError);

  if (errors.length) return failure(errors);

  return success({ otp: otp.trim(), newPassword });
};

module.exports = {
  validateRegister,
  validateLogin,
  validateVerifyOtp,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
  validateResendOtp,
  validateUpdateProfile,
  validateVerifyAndChangePassword,
};
