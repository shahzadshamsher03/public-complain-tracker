const express = require('express');
const authController = require('../controllers/authController');
const { validate } = require('../middlewares/validateMiddleware');
const { protect } = require('../middlewares/authMiddleware');
const { authLimiter } = require('../middlewares/securityMiddleware');
const {
  validateRegister,
  validateLogin,
  validateVerifyOtp,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
  validateResendOtp,
  validateUpdateProfile,
  validateVerifyAndChangePassword,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authLimiter, validate(validateRegister), authController.register);
router.post('/verify-email', authLimiter, validate(validateVerifyOtp), authController.verifyEmail);
router.post('/resend-otp', authLimiter, validate(validateResendOtp), authController.resendVerificationOtp);
router.post('/login', authLimiter, validate(validateLogin), authController.login);
router.post('/logout', protect, authController.logout);
router.post('/forgot-password', authLimiter, validate(validateForgotPassword), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(validateResetPassword), authController.resetPassword);
router.patch('/change-password', protect, validate(validateChangePassword), authController.changePassword);
router.post('/change-password/send-otp', protect, authController.sendChangePasswordOtp);
router.post('/change-password/verify', protect, validate(validateVerifyAndChangePassword), authController.verifyAndChangePassword);
router.patch('/profile', protect, validate(validateUpdateProfile), authController.updateProfile);
router.get('/me', protect, authController.getMe);

module.exports = router;
