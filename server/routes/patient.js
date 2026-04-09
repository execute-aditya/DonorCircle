const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { getMyRequest, getRequestHistory } = require('../controllers/patientController');

router.get('/my-request', verifyToken, getMyRequest);
router.get('/history', verifyToken, getRequestHistory);

module.exports = router;
