require('../config/env');
const { verifyCloudinaryConnection } = require('../config/cloudinary');

verifyCloudinaryConnection()
  .then((result) => {
    if (result.ok) {
      console.log(`Cloudinary: ${result.message}`);
      process.exit(0);
    }

    console.error(`Cloudinary: ${result.message}`);
    process.exit(1);
  })
  .catch((err) => {
    console.error(`Cloudinary test failed: ${err.message}`);
    process.exit(1);
  });
