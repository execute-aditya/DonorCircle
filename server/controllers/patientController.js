const Request = require('../models/Request');

// GET /api/patient/my-request
const getMyRequest = async (req, res) => {
  try {
    const request = await Request.findOne({
      patientId: req.user.id,
      status: 'active',
    }).populate('acceptedDonors.donorId', 'firstName lastName bloodGroup city isAvailable');

    if (!request) {
      return res.status(404).json({ message: 'No active request found.' });
    }
    return res.status(200).json({ request });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/patient/history
const getRequestHistory = async (req, res) => {
  try {
    const requests = await Request.find({ patientId: req.user.id })
      .sort({ createdAt: -1 })
      .select('bloodGroup hospitalName city unitsRequired status urgencyLevel acceptedDonors createdAt');
    return res.status(200).json({ requests });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getMyRequest, getRequestHistory };
