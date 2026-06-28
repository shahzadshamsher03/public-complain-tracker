const express = require('express');
const complaintController = require('../controllers/complaintController');
const { protect } = require('../middlewares/authMiddleware');
const { validate, validateQuery } = require('../middlewares/validateMiddleware');
const {
  handleBeforeImageUpload,
  handleComplaintImagesUpload,
} = require('../middlewares/uploadMiddleware');
const {
  validateCreateComplaint,
  validateUpdateComplaint,
  validateComplaintQuery,
  validateSubmitFeedback,
} = require('../validators/complaintValidator');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  handleBeforeImageUpload,
  validate(validateCreateComplaint),
  complaintController.createComplaint
);

router.get(
  '/',
  validateQuery(validateComplaintQuery),
  complaintController.getComplaints
);

router.get('/:id', complaintController.getComplaint);

router.post(
  '/:id/feedback',
  validate(validateSubmitFeedback),
  complaintController.submitFeedback
);

router.put(
  '/:id',
  handleComplaintImagesUpload,
  validate(validateUpdateComplaint),
  complaintController.updateComplaint
);

router.delete('/:id', complaintController.deleteComplaint);

module.exports = router;
