const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { createRequest, getMyRequest, getActiveRequests } = require('../controllers/requestController');

// Public — can post anonymously but patientId won't be set
router.post('/create', (req, res, next) => {
  // Try to extract token; if none, continue anonymously
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return verifyToken(req, res, next);
  }
  next();
}, createRequest);

router.get('/active', getActiveRequests);
router.get('/my-request', verifyToken, getMyRequest);

module.exports = router;
