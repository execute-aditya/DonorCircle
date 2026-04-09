const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['donor', 'patient', 'admin'],
      default: 'donor',
    },

    // Clinical Profile
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    age: { type: Number },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },

    // Location
    city: { type: String, trim: true },
    pincode: { type: String, trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },

    // Verification
    isVerified: { type: Boolean, default: false },
    isEligible: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    medicalReportUrl: { type: String },
    rejectionReason: { type: String },

    // Donation tracking
    lastDonationDate: { type: Date },
    totalDonations: { type: Number, default: 0 },
    livesImpacted: { type: Number, default: 0 },

    // Real-time
    socketId: { type: String },
  },
  { timestamps: true }
);

// 2dsphere index for geospatial queries
userSchema.index({ location: '2dsphere' });

// Password helper
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
