const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/database');
const routes = require('./routes/appointments');

const app = express();

app.use(cors());
app.use(express.json());

// connect MongoDB once. No auto-seeding on server start.
connectDB()
  .catch(err => {
    console.error('[ERROR] Database connection failed:', err.message);
  });

app.use('/api', routes);

app.get('/', (req, res) => {
  res.send('Doctor Appointment System API is running');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
