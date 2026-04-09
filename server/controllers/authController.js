const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── Blood group compatibility map (donor → can donate to) ────────────────
const bloodCompatibility = {
  'O-':  ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
  'O+':  ['O+', 'A+', 'B+', 'AB+'],
  'A-':  ['A+', 'A-', 'AB+', 'AB-'],
  'A+':  ['A+', 'AB+'],
  'B-':  ['B+', 'B-', 'AB+', 'AB-'],
  'B+':  ['B+', 'AB+'],
  'AB-': ['AB+', 'AB-'],
  'AB+': ['AB+'],
};

/** Generate JWT valid for 7 days */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const {
      firstName, lastName, email, password, phone,
      role, bloodGroup, age, gender, city, pincode,
      latitude, longitude, medicalReportUrl,
    } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'First name, last name, email and password are required.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const coords = [
      parseFloat(longitude) || 0,
      parseFloat(latitude) || 0,
    ];

    const user = await User.create({
      firstName,
      lastName,
      email: email.toLowerCase(),
      passwordHash,
      phone,
      role: role || 'donor',
      bloodGroup,
      age: age ? parseInt(age) : undefined,
      gender,
      city,
      pincode,
      location: { type: 'Point', coordinates: coords },
      medicalReportUrl: medicalReportUrl || null,
      isVerified: false,
      isEligible: false,
    });

    const token = generateToken(user);
    return res.status(201).json({
      message: 'Registration successful. Pending admin verification.',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        bloodGroup: user.bloodGroup,
        isVerified: user.isVerified,
        isEligible: user.isEligible,
      },
    });
  } catch (err) {
    console.error('[Auth] Register error:', err.message);
    return res.status(500).json({ message: 'Server error during registration.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        bloodGroup: user.bloodGroup,
        city: user.city,
        isVerified: user.isVerified,
        isEligible: user.isEligible,
        isAvailable: user.isAvailable,
        totalDonations: user.totalDonations,
        livesImpacted: user.livesImpacted,
      },
    });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    return res.status(500).json({ message: 'Server error during login.' });
  }
};

// GET /api/auth/me — protected
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.status(200).json({ user });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { register, login, getMe, bloodCompatibility };
