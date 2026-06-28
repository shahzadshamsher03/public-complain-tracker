const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { OTP_PURPOSE } = require('../utils/constants');

const otpSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    otp: {
      type: String,
      required: true,
      select: false,
    },
    purpose: {
      type: String,
      enum: Object.values(OTP_PURPOSE),
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    attempts: {
      type: Number,
      default: 0,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

otpSchema.index({ user: 1, purpose: 1 });

otpSchema.statics.hashOtp = async function hashOtp(plainOtp) {
  return bcrypt.hash(plainOtp, 10);
};

otpSchema.methods.compareOtp = async function compareOtp(candidateOtp) {
  return bcrypt.compare(candidateOtp, this.otp);
};

module.exports = mongoose.model('OTP', otpSchema);
