const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');
const multer = require('multer');
const { uploadMedicalReport } = require('../utils/cloudinary');

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB

router.post('/register', register);
router.post('/login', login);
router.get('/me', verifyToken, getMe);

// POST /api/auth/upload-report — Step 2 of donor registration
router.post('/upload-report', upload.single('report'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

    const isCloudinaryConfigured =
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

    if (!isCloudinaryConfigured) {
      // Return a mock URL when Cloudinary is not yet configured
      return res.status(200).json({
        url: `mock://medical-report-${Date.now()}.pdf`,
        message: 'Mock URL returned (Cloudinary not configured yet).',
      });
    }

    const publicId = `donor-${Date.now()}-${req.file.originalname.replace(/\s/g, '_')}`;
    const url = await uploadMedicalReport(req.file.buffer, publicId);
    return res.status(200).json({ url });
  } catch (err) {
    console.error('[Upload] error:', err.message);
    return res.status(500).json({ message: 'File upload failed.' });
  }
});

module.exports = router;
