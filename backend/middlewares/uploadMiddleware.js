const multer = require('multer');
const ApiError = require('../utils/ApiError');
const {
  isCloudinaryConfigured,
  hasUnsignedPreset,
  uploadImageBuffer,
  deleteCloudinaryImage,
} = require('../config/cloudinary');

const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const maxFileSize = 5 * 1024 * 1024;

const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      500,
      'Image upload is not configured. Set CLOUDINARY_CLOUD_NAME with either API credentials or CLOUDINARY_UPLOAD_PRESET in .env'
    );
  }
};

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'), false);
  }
};

const multerOptions = {
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize },
  fileFilter,
};

const beforeImageUpload = multer(multerOptions).single('beforeImage');
const afterImageUpload = multer(multerOptions).single('afterImage');
const complaintImagesUpload = multer(multerOptions).fields([
  { name: 'beforeImage', maxCount: 1 },
  { name: 'afterImage', maxCount: 1 },
]);

const mapCloudinaryError = (err) => {
  if (err.http_code === 403 || err.http_code === 401 || err.name === 'UnexpectedResponse') {
    return new ApiError(
      502,
      hasUnsignedPreset
        ? 'Image upload failed. Check that your Cloudinary upload preset exists and is set to Unsigned.'
        : 'Image upload failed: Cloudinary rejected the upload. Create an unsigned upload preset in Cloudinary and set CLOUDINARY_UPLOAD_PRESET in backend/.env'
    );
  }

  if (err instanceof ApiError) return err;

  return new ApiError(502, err.message || 'Image upload failed. Please try again.');
};

const uploadBufferToCloudinary = (file, folder) =>
  uploadImageBuffer(file.buffer, {
    folder,
    mimetype: file.mimetype,
    originalname: file.originalname,
  });

const attachCloudinaryResult = (file, result) => {
  file.path = result.secure_url;
  file.secure_url = result.secure_url;
  file.filename = result.public_id;
  file.cloudinary = result;
};

const processUploadedFiles = async (req) => {
  if (req.file) {
    const folder = req.file.fieldname === 'afterImage' ? 'after' : 'before';
    const result = await uploadBufferToCloudinary(req.file, folder);
    attachCloudinaryResult(req.file, result);
    return;
  }

  if (!req.files) return;

  const uploads = [];

  if (req.files.beforeImage?.[0]) {
    uploads.push(
      uploadBufferToCloudinary(req.files.beforeImage[0], 'before').then((result) => {
        attachCloudinaryResult(req.files.beforeImage[0], result);
      })
    );
  }

  if (req.files.afterImage?.[0]) {
    uploads.push(
      uploadBufferToCloudinary(req.files.afterImage[0], 'after').then((result) => {
        attachCloudinaryResult(req.files.afterImage[0], result);
      })
    );
  }

  await Promise.all(uploads);
};

const handleUpload = (uploadMiddleware) => (req, res, next) => {
  try {
    assertCloudinaryConfigured();
  } catch (err) {
    return next(err);
  }

  uploadMiddleware(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, 'Image size must not exceed 5MB'));
      }
      return next(new ApiError(400, err.message));
    }

    if (err) return next(mapCloudinaryError(err));

    const hasFile = req.file || req.files?.beforeImage?.[0] || req.files?.afterImage?.[0];
    if (!hasFile) return next();

    try {
      await processUploadedFiles(req);
      next();
    } catch (uploadErr) {
      next(mapCloudinaryError(uploadErr));
    }
  });
};

const getImageUrl = (file) => {
  if (!file) return null;
  return file.secure_url || file.path || null;
};

module.exports = {
  handleBeforeImageUpload: handleUpload(beforeImageUpload),
  handleAfterImageUpload: handleUpload(afterImageUpload),
  handleComplaintImagesUpload: handleUpload(complaintImagesUpload),
  getImageUrl,
  getImagePath: getImageUrl,
  deleteImageFile: deleteCloudinaryImage,
};
