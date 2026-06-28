const complaintService = require('../services/complaintService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getImageUrl } = require('../middlewares/uploadMiddleware');

const createComplaint = asyncHandler(async (req, res) => {
  const beforeImageUrl = getImageUrl(req.file);

  const complaint = await complaintService.createComplaint(
    req.user,
    req.body,
    beforeImageUrl
  );

  res.status(201).json(
    new ApiResponse(201, 'Complaint created successfully', { complaint })
  );
});

const getComplaints = asyncHandler(async (req, res) => {
  const result = await complaintService.getComplaints(req.user, req.validatedQuery || req.query);

  res.status(200).json(
    new ApiResponse(200, 'Complaints fetched successfully', result)
  );
});

const getComplaint = asyncHandler(async (req, res) => {
  const complaint = await complaintService.getComplaint(req.params.id, req.user);

  res.status(200).json(
    new ApiResponse(200, 'Complaint fetched successfully', { complaint })
  );
});

const updateComplaint = asyncHandler(async (req, res) => {
  const files = {};

  if (req.files?.beforeImage?.[0]) {
    files.beforeImage = getImageUrl(req.files.beforeImage[0]);
  }
  if (req.files?.afterImage?.[0]) {
    files.afterImage = getImageUrl(req.files.afterImage[0]);
  }
  if (req.file) {
    if (req.file.fieldname === 'afterImage') {
      files.afterImage = getImageUrl(req.file);
    } else {
      files.beforeImage = getImageUrl(req.file);
    }
  }

  const complaint = await complaintService.updateComplaint(
    req.params.id,
    req.user,
    req.body,
    files
  );

  res.status(200).json(
    new ApiResponse(200, 'Complaint updated successfully', { complaint })
  );
});

const deleteComplaint = asyncHandler(async (req, res) => {
  const result = await complaintService.deleteComplaint(req.params.id, req.user);

  res.status(200).json(new ApiResponse(200, result.message));
});

const submitFeedback = asyncHandler(async (req, res) => {
  const complaint = await complaintService.submitFeedback(
    req.params.id,
    req.user,
    req.validatedBody || req.body
  );

  res.status(200).json(
    new ApiResponse(200, 'Feedback submitted successfully', { complaint })
  );
});

module.exports = {
  createComplaint,
  getComplaints,
  getComplaint,
  updateComplaint,
  deleteComplaint,
  submitFeedback,
};
