const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize, activeAdminOnly } = require('../middlewares/authMiddleware');
const { validate, validateQuery } = require('../middlewares/validateMiddleware');
const { handleAfterImageUpload } = require('../middlewares/uploadMiddleware');
const { ROLES } = require('../utils/constants');
const {
  validateAdminComplaintQuery,
  validateStatusUpdate,
  validateDeleteSpam,
  validateBlockUser,
  validateAdminUserQuery,
  validateActivityLogQuery,
  validateResolutionUpload,
} = require('../validators/adminValidator');

const router = express.Router();

router.use(protect);
router.use(authorize(ROLES.ADMIN));

router.get('/dashboard', adminController.getDashboardStats);

router.get(
  '/complaints',
  validateQuery(validateAdminComplaintQuery),
  adminController.getComplaints
);
router.get('/complaints/:id', adminController.getComplaint);
router.patch(
  '/complaints/:id/status',
  activeAdminOnly,
  validate(validateStatusUpdate),
  adminController.updateComplaintStatus
);
router.patch(
  '/complaints/:id/resolution-image',
  activeAdminOnly,
  handleAfterImageUpload,
  validate(validateResolutionUpload),
  adminController.uploadResolutionImage
);
router.delete(
  '/complaints/:id',
  activeAdminOnly,
  validate(validateDeleteSpam),
  adminController.deleteSpamComplaint
);

router.get(
  '/users',
  validateQuery(validateAdminUserQuery),
  adminController.getUsers
);
router.get('/users/:id/complaints', adminController.getUserComplaintHistory);
router.get('/users/:id', adminController.getUser);
router.patch(
  '/users/:id/block',
  activeAdminOnly,
  validate(validateBlockUser),
  adminController.blockUser
);
router.patch('/users/:id/unblock', activeAdminOnly, adminController.unblockUser);
router.delete('/users/:id', activeAdminOnly, adminController.deleteUser);

router.get(
  '/activity-logs',
  validateQuery(validateActivityLogQuery),
  adminController.getActivityLogs
);

router.post('/transfer/send-otp', activeAdminOnly, adminController.sendTransferOtp);
router.post('/transfer/verify-otp', activeAdminOnly, adminController.verifyTransferOtp);
router.post('/transfer/complete', activeAdminOnly, adminController.completeTransfer);
router.get('/transfer/history', adminController.getTransferHistory);

module.exports = router;
