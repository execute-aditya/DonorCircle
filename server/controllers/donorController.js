const User = require('../models/User');
const Request = require('../models/Request');
const Donation = require('../models/Donation');
const { emitToUser } = require('../utils/socketManager');
const { bloodCompatibility } = require('./authController');

// GET /api/donor/nearby-requests
// Returns active blood requests within 10km of the logged-in donor
const getNearbyRequests = async (req, res) => {
  try {
    const donor = await User.findById(req.user.id);
    if (!donor) return res.status(404).json({ message: 'Donor not found.' });

    const [lng, lat] = donor.location.coordinates;
    const radiusMeters = 10000; // 10 km

    const requests = await Request.find({
      status: 'active',
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusMeters,
        },
      },
    }).limit(20).sort({ urgencyLevel: -1, createdAt: -1 });

    // Calculate distance for each request
    const requestsWithDistance = requests.map((r) => {
      const [rLng, rLat] = r.location.coordinates;
      const distKm = getDistanceKm(lat, lng, rLat, rLng);
      return { ...r.toObject(), distanceKm: parseFloat(distKm.toFixed(2)) };
    });

    return res.status(200).json({ requests: requestsWithDistance });
  } catch (err) {
    console.error('[Donor] getNearbyRequests error:', err.message);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// PUT /api/donor/toggle-availability
const toggleAvailability = async (req, res) => {
  try {
    const donor = await User.findById(req.user.id);
    if (!donor) return res.status(404).json({ message: 'Donor not found.' });

    donor.isAvailable = !donor.isAvailable;
    await donor.save();

    return res.status(200).json({
      message: `Availability set to ${donor.isAvailable ? 'active' : 'inactive'}.`,
      isAvailable: donor.isAvailable,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/donor/my-donations
const getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donorId: req.user.id })
      .populate('requestId', 'bloodGroup hospitalName city status createdAt urgencyLevel')
      .sort({ acceptedAt: -1 });

    return res.status(200).json({ donations });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// POST /api/donor/accept/:requestId
const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const donor = await User.findById(req.user.id);
    const request = await Request.findById(requestId);

    if (!donor) return res.status(404).json({ message: 'Donor not found.' });
    if (!request) return res.status(404).json({ message: 'Request not found.' });
    if (request.status !== 'active') {
      return res.status(400).json({ message: 'This request is no longer active.' });
    }

    // Check if already accepted
    const alreadyAccepted = request.acceptedDonors.some(
      (d) => String(d.donorId) === String(donor._id)
    );
    if (alreadyAccepted) {
      return res.status(400).json({ message: 'You have already accepted this request.' });
    }

    // Add donor to acceptedDonors
    const [donorLng, donorLat] = donor.location.coordinates;
    const [reqLng, reqLat] = request.location.coordinates;
    const distKm = getDistanceKm(donorLat, donorLng, reqLat, reqLng);
    const etaMinutes = Math.round((distKm / 30) * 60); // assume 30 km/h avg speed

    request.acceptedDonors.push({
      donorId: donor._id,
      acceptedAt: new Date(),
      estimatedArrival: `${etaMinutes} min`,
    });
    await request.save();

    // Create donation record
    await Donation.create({
      donorId: donor._id,
      requestId: request._id,
      status: 'en_route',
    });

    // Update donor stats
    donor.totalDonations += 1;
    donor.livesImpacted += 3;
    donor.lastDonationDate = new Date();
    await donor.save();

    // Real-time: notify patient via Socket.io
    if (request.patientId) {
      emitToUser(req.io, String(request.patientId), 'donor_accepted', {
        donorName: `${donor.firstName} ${donor.lastName}`,
        bloodGroup: donor.bloodGroup,
        distanceKm: parseFloat(distKm.toFixed(2)),
        estimatedArrival: `${etaMinutes} min`,
        donorId: donor._id,
      });
    }

    return res.status(200).json({
      message: 'Successfully accepted the request. Patient has been notified.',
      estimatedArrival: `${etaMinutes} min`,
    });
  } catch (err) {
    console.error('[Donor] acceptRequest error:', err.message);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/donors/search?bloodGroup=&city=&radius=
const searchDonors = async (req, res) => {
  try {
    const { bloodGroup, city, radius = 10, lat, lng, page = 1, limit = 12 } = req.query;

    const query = { role: 'donor', isVerified: true, isEligible: true, isAvailable: true };

    if (bloodGroup && bloodGroup !== 'All Types') {
      // Find donors whose blood group can donate to the requested group
      const compatibleDonors = Object.entries(bloodCompatibility)
        .filter(([, canDonateTo]) => canDonateTo.includes(bloodGroup))
        .map(([donorGroup]) => donorGroup);
      query.bloodGroup = { $in: compatibleDonors.length ? compatibleDonors : [bloodGroup] };
    }

    if (city) {
      query.city = { $regex: city, $options: 'i' };
    }

    let donors;
    if (lat && lng) {
      // Geospatial search
      donors = await User.find({
        ...query,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
            $maxDistance: parseFloat(radius) * 1000,
          },
        },
      })
        .select('firstName lastName bloodGroup city isAvailable location')
        .limit(parseInt(limit))
        .skip((parseInt(page) - 1) * parseInt(limit));
    } else {
      donors = await User.find(query)
        .select('firstName lastName bloodGroup city isAvailable location')
        .limit(parseInt(limit))
        .skip((parseInt(page) - 1) * parseInt(limit));
    }

    const total = await User.countDocuments(query);

    return res.status(200).json({ donors, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('[Donor] searchDonors error:', err.message);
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
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
function toRad(deg) { return deg * (Math.PI / 180); }

module.exports = { getNearbyRequests, toggleAvailability, getMyDonations, acceptRequest, searchDonors };
