const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  name: String,
  specialization: String,
  email: String,
  bio: String,
  rating: Number,

  // array example: one doctor can have many slots
  availableSlots: [String],

  // nested document example: timings has start and end inside it
  timings: {
    start: String,
    end: String
  }
});

// indexing example: simple index on doctor name
doctorSchema.index({ name: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
