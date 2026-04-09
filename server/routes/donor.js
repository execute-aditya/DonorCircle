const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const {
  getNearbyRequests,
  toggleAvailability,
  getMyDonations,
  acceptRequest,
  searchDonors,
} = require('../controllers/donorController');

// Protected donor routes
router.get('/nearby-requests', verifyToken, getNearbyRequests);
router.put('/toggle-availability', verifyToken, toggleAvailability);
router.get('/my-donations', verifyToken, getMyDonations);
router.post('/accept/:requestId', verifyToken, acceptRequest);

// Public search (no auth required for Find Donors page)
router.get('/search', searchDonors);

module.exports = router;
