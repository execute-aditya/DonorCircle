const Request = require('../models/Request');
const User = require('../models/User');
const { emitToMany } = require('../utils/socketManager');
const { bloodCompatibility } = require('./authController');

// POST /api/requests/create
const createRequest = async (req, res) => {
  try {
    const {
      patientName, bloodGroup, unitsRequired,
      hospitalName, hospitalAddress, city, contact,
      urgencyLevel, latitude, longitude,
    } = req.body;

    if (!patientName || !bloodGroup || !unitsRequired || !hospitalName || !city) {
      return res.status(400).json({ message: 'Required fields: patientName, bloodGroup, unitsRequired, hospitalName, city.' });
    }

    const lat = parseFloat(latitude) || 0;
    const lng = parseFloat(longitude) || 0;

    // Save request
    const request = await Request.create({
      patientId: req.user ? req.user.id : null,
      patientName,
      bloodGroup,
      unitsRequired: parseInt(unitsRequired),
      hospitalName,
      hospitalAddress,
      city,
      contact,
      urgencyLevel: urgencyLevel || 'normal',
      location: { type: 'Point', coordinates: [lng, lat] },
      status: 'active',
    });

    // ── Geospatial donor matching ──────────────────────────────────────────
    // Find which donor blood groups can donate to this blood group
    const compatibleDonorGroups = Object.entries(bloodCompatibility)
      .filter(([, canDonateTo]) => canDonateTo.includes(bloodGroup))
      .map(([donorGroup]) => donorGroup);

    const matchedDonors = await User.find({
      role: 'donor',
      isVerified: true,
      isEligible: true,
      isAvailable: true,
      bloodGroup: { $in: compatibleDonorGroups },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: 10000, // 10 km
        },
      },
    }).select('_id firstName lastName bloodGroup location socketId');

    // Update request with matched donors
    request.matchedDonors = matchedDonors.map((d) => d._id);
    await request.save();

    // ── Real-time notifications ────────────────────────────────────────────
    const donorIds = matchedDonors.map((d) => String(d._id));

    const payload = {
      requestId: request._id,
      bloodGroup,
      hospitalName,
      hospitalAddress: hospitalAddress || city,
      urgencyLevel: urgencyLevel || 'normal',
      unitsRequired: parseInt(unitsRequired),
      city,
    };

    // Calculate distance for each donor and include in payload
    matchedDonors.forEach((donor) => {
      const [donorLng, donorLat] = donor.location.coordinates;
      const distKm = getDistanceKm(donorLat, donorLng, lat, lng);
      emitToMany(req.io, [String(donor._id)], 'new_blood_request', {
        ...payload,
        distanceKm: parseFloat(distKm.toFixed(2)),
        donorName: donor.firstName,
      });
    });

    console.log(`[Request] Created ${request._id}. Notified ${matchedDonors.length} donors.`);

    return res.status(201).json({
      message: 'Blood request posted. Matching donors have been alerted.',
      requestId: request._id,
      matchedDonorCount: matchedDonors.length,
    });
  } catch (err) {
    console.error('[Request] createRequest error:', err.message);
    return res.status(500).json({ message: 'Server error creating request.' });
  }
};

// GET /api/requests/my-request — patient's active request + responding donors
const getMyRequest = async (req, res) => {
  try {
    const request = await Request.findOne({
      patientId: req.user.id,
      status: 'active',
    }).populate('acceptedDonors.donorId', 'firstName lastName bloodGroup city phone');

    if (!request) {
      return res.status(404).json({ message: 'No active request found.' });
    }

    return res.status(200).json({ request });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/requests/active — all active requests (for home page feed)
const getActiveRequests = async (req, res) => {
  try {
    const requests = await Request.find({ status: 'active' })
      .sort({ urgencyLevel: -1, createdAt: -1 })
      .limit(20)
      .select('patientName bloodGroup hospitalName city unitsRequired urgencyLevel createdAt location');
    return res.status(200).json({ requests });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// ─── Utility: Haversine distance ──────────────────────────────────────────
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function toRad(deg) { return deg * (Math.PI / 180); }

module.exports = { createRequest, getMyRequest, getActiveRequests };
