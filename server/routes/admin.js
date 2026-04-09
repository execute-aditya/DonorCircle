const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const isAdmin = require('../middleware/isAdmin');
const {
  getPendingVerifications,
  verifyDonor,
  rejectDonor,
  getStats,
  getAllDonors,
} = require('../controllers/adminController');

// All admin routes require auth + admin role
router.use(verifyToken, isAdmin);

router.get('/pending', getPendingVerifications);
router.put('/verify/:donorId', verifyDonor);
router.put('/reject/:donorId', rejectDonor);
router.get('/stats', getStats);
router.get('/all-donors', getAllDonors);

module.exports = router;
