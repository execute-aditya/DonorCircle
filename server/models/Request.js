const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false, // Allow anonymous requests
    },
    patientName: { type: String, required: true, trim: true },
    bloodGroup: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    unitsRequired: { type: Number, required: true, min: 1 },
    hospitalName: { type: String, required: true, trim: true },
    hospitalAddress: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    contact: { type: String, trim: true },
    urgencyLevel: {
      type: String,
      enum: ['critical', 'normal'],
      default: 'normal',
    },
    status: {
      type: String,
      enum: ['active', 'fulfilled', 'cancelled'],
      default: 'active',
    },

    // Hospital GeoJSON location
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },

    // Donor management
    matchedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    acceptedDonors: [
      {
        donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        acceptedAt: { type: Date, default: Date.now },
        estimatedArrival: { type: String },
        currentLocation: {
          lat: Number,
          lng: Number,
        },
      },
    ],
  },
  { timestamps: true }
);

requestSchema.index({ location: '2dsphere' });
requestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Request', requestSchema);
