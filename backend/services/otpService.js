const crypto = require('crypto');
const OTP = require('../models/OTP');
const ApiError = require('../utils/ApiError');
const { OTP_LENGTH, MAX_OTP_ATTEMPTS } = require('../utils/constants');
const { otpExpireMinutes } = require('../config/env');
const { sendOtpEmail } = require('./emailService');

const generateOtp = () =>
  crypto.randomInt(100000, 999999).toString().padStart(OTP_LENGTH, '0');

const createAndSendOtp = async (user, purpose) => {
  await OTP.deleteMany({ user: user._id, purpose, isUsed: false });

  const plainOtp = generateOtp();
  const hashedOtp = await OTP.hashOtp(plainOtp);
  const expiresAt = new Date(Date.now() + otpExpireMinutes * 60 * 1000);

  await OTP.create({
    user: user._id,
    email: user.email,
    otp: hashedOtp,
    purpose,
    expiresAt,
  });

  await sendOtpEmail(user.email, plainOtp, purpose);

  return { expiresInMinutes: otpExpireMinutes };
};

const verifyOtp = async (email, plainOtp, purpose) => {
  const otpRecord = await OTP.findOne({
    email: email.toLowerCase(),
    purpose,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  }).select('+otp');

  if (!otpRecord) {
    throw new ApiError(400, 'The security code (OTP) you entered is incorrect or has expired. Please request a new code.');
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    throw new ApiError(429, 'You have entered the incorrect code too many times. Please request a new security code.');
  }

  const isValid = await otpRecord.compareOtp(plainOtp);

  if (!isValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new ApiError(400, 'The security code (OTP) you entered is incorrect. Please check your email and try again.');
  }

  otpRecord.isUsed = true;
  await otpRecord.save();

  return otpRecord;
};

module.exports = { createAndSendOtp, verifyOtp, generateOtp };
