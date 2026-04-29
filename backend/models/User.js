const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String, // patient or management

  // array example: stores simple appointment history for viva
  history: [
    {
      date: String,
      status: String
    }
  ]
});

// indexing example: email lookup is used during login
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);
