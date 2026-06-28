const cloudinary = require('cloudinary').v2;
const {
  cloudinaryCloudName,
  cloudinaryApiKey,
  cloudinaryApiSecret,
  cloudinaryUrl,
} = require('./env');

const trim = (value) => (typeof value === 'string' ? value.trim() : value);

const hasSignedCredentials = Boolean(
  cloudinaryUrl || (cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret)
);

const hasUnsignedPreset = Boolean(
  trim(cloudinaryCloudName) && trim(process.env.CLOUDINARY_UPLOAD_PRESET)
);

const isCloudinaryConfigured = hasSignedCredentials || hasUnsignedPreset;

if (hasSignedCredentials) {
  if (cloudinaryUrl) {
    process.env.CLOUDINARY_URL = trim(cloudinaryUrl);
    cloudinary.config();
  } else {
    cloudinary.config({
      cloud_name: trim(cloudinaryCloudName),
      api_key: trim(cloudinaryApiKey),
      api_secret: trim(cloudinaryApiSecret),
      secure: true,
    });
  }
} else if (hasUnsignedPreset) {
  cloudinary.config({
    cloud_name: trim(cloudinaryCloudName),
    secure: true,
  });
}

const uploadImageBuffer = async (buffer, { folder, mimetype, originalname }) => {
  const preset = trim(process.env.CLOUDINARY_UPLOAD_PRESET);
  const cloudName = trim(cloudinaryCloudName);
  const targetFolder = `complaint-tracker/${folder}`;

  if (preset) {
    const formData = new FormData();
    formData.append('file', new Blob([buffer], { type: mimetype || 'image/jpeg' }), originalname || 'image.jpg');
    formData.append('upload_preset', preset);
    formData.append('folder', targetFolder);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.error?.message || 'Cloudinary upload failed');
      error.http_code = response.status;
      throw error;
    }

    return data;
  }

  if (!hasSignedCredentials) {
    const error = new Error('Cloudinary upload is not configured');
    error.http_code = 500;
    throw error;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: targetFolder, resource_type: 'image' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
};

const verifyCloudinaryConnection = async () => {
  if (!isCloudinaryConfigured) {
    return { ok: false, message: 'Cloudinary is not configured in .env' };
  }

  try {
    if (hasSignedCredentials) {
      await cloudinary.api.ping();
    }

    if (!hasUnsignedPreset && !hasSignedCredentials) {
      return { ok: false, message: 'Set CLOUDINARY_UPLOAD_PRESET or full API credentials in .env' };
    }

    const testBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );

    const result = await uploadImageBuffer(testBuffer, {
      folder: 'health-check',
      mimetype: 'image/png',
      originalname: 'health-check.png',
    });

    if (hasSignedCredentials && result.public_id) {
      await cloudinary.uploader.destroy(result.public_id, { resource_type: 'image' });
    }

    return { ok: true, message: 'Cloudinary connected and uploads are working' };
  } catch (err) {
    return {
      ok: false,
      message: err.http_code === 401 || err.http_code === 403
        ? hasUnsignedPreset
          ? 'Upload preset rejected the upload. Ensure the preset exists, is Unsigned, and matches CLOUDINARY_UPLOAD_PRESET.'
          : 'Signed uploads failed. Create an unsigned upload preset in Cloudinary and set CLOUDINARY_UPLOAD_PRESET in backend/.env'
        : err.message || 'Cloudinary connection failed',
      httpCode: err.http_code,
    };
  }
};

const extractPublicIdFromUrl = (url) => {
  if (!url || !url.includes('cloudinary.com')) return null;

  const uploadSegment = url.split('/upload/')[1];
  if (!uploadSegment) return null;

  const withoutVersion = uploadSegment.replace(/^v\d+\//, '');
  return withoutVersion.replace(/\.[^.]+$/, '');
};

const deleteCloudinaryImage = async (imageUrl) => {
  if (!imageUrl || !isCloudinaryConfigured) return;

  if (!imageUrl.includes('cloudinary.com')) return;

  const publicId = extractPublicIdFromUrl(imageUrl);
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.error(`Cloudinary delete failed: ${err.message}`);
  }
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  hasSignedCredentials,
  hasUnsignedPreset,
  uploadImageBuffer,
  verifyCloudinaryConnection,
  extractPublicIdFromUrl,
  deleteCloudinaryImage,
};
