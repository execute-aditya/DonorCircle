const User = require('../models/User');
const Request = require('../models/Request');
const Donation = require('../models/Donation');
const { sendApprovalEmail, sendRejectionEmail } = require('../utils/mailer');

// GET /api/admin/pending
const getPendingVerifications = async (req, res) => {
  try {
    const pending = await User.find({ role: 'donor', isVerified: false })
      .select('firstName lastName email bloodGroup phone city medicalReportUrl createdAt rejectionReason')
      .sort({ createdAt: -1 });
    return res.status(200).json({ pending, count: pending.length });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// PUT /api/admin/verify/:donorId
const verifyDonor = async (req, res) => {
  try {
    const donor = await User.findById(req.params.donorId);
    if (!donor || donor.role !== 'donor') {
      return res.status(404).json({ message: 'Donor not found.' });
    }

    donor.isVerified = true;
    donor.isEligible = true;
    donor.rejectionReason = undefined;
    await donor.save();

    // Send approval email (non-blocking)
    sendApprovalEmail(donor.email, donor.firstName).catch((e) =>
      console.error('[Mailer] Approval email failed:', e.message)
    );

    return res.status(200).json({ message: `${donor.firstName} ${donor.lastName} has been verified.` });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// PUT /api/admin/reject/:donorId
const rejectDonor = async (req, res) => {
  try {
    const { reason } = req.body;
    const donor = await User.findById(req.params.donorId);
    if (!donor || donor.role !== 'donor') {
      return res.status(404).json({ message: 'Donor not found.' });
    }

    const donorName = `${donor.firstName} ${donor.lastName}`;
    const donorEmail = donor.email;
    const rejectionReason = reason || 'Documentation did not meet clinical standards.';

    // Send rejection email BEFORE deleting (non-blocking)
    sendRejectionEmail(donorEmail, donor.firstName, rejectionReason).catch((e) =>
      console.error('[Mailer] Rejection email failed:', e.message)
    );

    // Delete the user from database
    await User.findByIdAndDelete(req.params.donorId);

    return res.status(200).json({ message: `${donorName}'s application has been rejected and account deleted.` });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const [pendingVerifications, verifiedDonors, totalRequests, fulfilledRequests] =
      await Promise.all([
        User.countDocuments({ role: 'donor', isVerified: false }),
        User.countDocuments({ role: 'donor', isVerified: true }),
        Request.countDocuments(),
        Request.countDocuments({ status: 'fulfilled' }),
      ]);

    return res.status(200).json({
      pendingVerifications,
      verifiedDonors,
      totalRequests,
      fulfilledRequests,
      activeRequests: totalRequests - fulfilledRequests,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/admin/all-donors?page=1&limit=10&bloodGroup=&city=&status=
const getAllDonors = async (req, res) => {
  try {
    const { page = 1, limit = 10, bloodGroup, city, status, search } = req.query;
    const query = { role: 'donor' };

    if (bloodGroup) query.bloodGroup = bloodGroup;
    if (city) query.city = { $regex: city, $options: 'i' };
    if (status === 'verified') query.isVerified = true;
    if (status === 'pending') query.isVerified = false;
    if (status === 'active') { query.isVerified = true; query.isAvailable = true; }
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [donors, total] = await Promise.all([
      User.find(query)
        .select('firstName lastName email bloodGroup city isVerified isAvailable isEligible createdAt updatedAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    return res.status(200).json({ donors, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getPendingVerifications, verifyDonor, rejectDonor, getStats, getAllDonors };
