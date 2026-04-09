const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

// Configure from .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a file buffer to Cloudinary.
 * Returns the secure_url of the uploaded file.
 * 
 * @param {Buffer} fileBuffer - multer file buffer
 * @param {string} publicId - unique public ID (e.g. donor email)
 * @returns {Promise<string>} secure_url
 */
const uploadMedicalReport = (fileBuffer, publicId) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'donorcircle/medical-reports',
        public_id: publicId,
        resource_type: 'raw',
        access_mode: 'public',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
};

module.exports = { uploadMedicalReport };
