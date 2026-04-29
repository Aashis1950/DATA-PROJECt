const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientName: String,
  doctorName: String,
  date: String,
  timeSlot: String,

  // nested document example: added without removing old date/timeSlot fields
  appointmentInfo: {
    date: String,
    time: String
  },

  status: {
    type: String,
    default: 'pending'
  }
});

// indexing example: compound index on doctorName and date
appointmentSchema.index({ doctorName: 1, date: 1 });

// sharding note:
// Sharding means splitting a very large MongoDB collection across many servers.
// This beginner project uses local MongoDB, so sharding is only explained here.
// No sharding implementation is required.

module.exports = mongoose.model('Appointment', appointmentSchema);
