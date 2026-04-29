const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const generateSlots = (start, end) => {
  const slots = [];
  const [startHour, startMinute] = start.split(':').map(Number);
  const [endHour, endMinute] = end.split(':').map(Number);

  let current = startHour * 60 + startMinute;
  const finish = endHour * 60 + endMinute;

  while (current + 30 <= finish) {
    const slotStart = current;
    const slotEnd = current + 30;
    const formatTime = (minutes) => {
      const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
      const minute = String(minutes % 60).padStart(2, '0');
      return `${hour}:${minute}`;
    };

    slots.push(`${formatTime(slotStart)}-${formatTime(slotEnd)}`);
    current += 30;
  }

  return slots;
};

router.get('/debug/db-check', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDoctors = await Doctor.countDocuments();
    const totalAppointments = await Appointment.countDocuments();

    res.json({
      database: 'doctorDB',
      totalUsers,
      totalDoctors,
      totalAppointments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Signup: save user in MongoDB
router.post('/signup', async (req, res) => {
  try {
    if (req.body.role !== 'patient' && req.body.role !== 'management') {
      return res.status(400).json({ message: 'Role must be patient or management' });
    }

    const existingUser = await User.findOne({ email: req.body.email });

    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      role: req.body.role
    });

    res.json({ message: 'Signup successful', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login: email must exist and password must match
router.post('/login', async (req, res) => {
  try {
    const user = await User.findOne({
      email: req.body.email,
      password: req.body.password
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    res.json({ message: 'Login successful', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// READ doctors
router.get('/doctors', async (req, res) => {
  try {
    const doctors = await Doctor.find();
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CRUD create: patient books appointment
router.post('/book', async (req, res) => {
  try {
    const alreadyBooked = await Appointment.findOne({
      doctorName: req.body.doctorName,
      date: req.body.date,
      timeSlot: req.body.timeSlot,
      status: { $ne: 'cancelled' }
    });

    if (alreadyBooked) {
      return res.status(400).json({ message: 'This date and time slot is already booked' });
    }

    const appointment = await Appointment.create({
      patientName: req.body.patientName,
      doctorName: req.body.doctorName,
      date: req.body.date,
      timeSlot: req.body.timeSlot,
      // nested document example
      appointmentInfo: {
        date: req.body.date,
        time: req.body.timeSlot
      },
      status: 'pending'
    });

    // $push example: add a small appointment history entry to the user
    await User.updateOne(
      { name: req.body.patientName },
      { $push: { history: { date: req.body.date, status: 'booked' } } }
    );

    res.json({ message: 'Appointment booked', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CRUD read: get all appointments
router.get('/appointments', async (req, res) => {
  try {
    // Always fetch fresh appointment data from MongoDB.
    const appointments = await Appointment.find();
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Patient: view own appointments
router.get('/appointments/patient/:patientName', async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patientName: req.params.patientName
    });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Doctor: view their appointments
router.get('/appointments/doctor/:doctorName', async (req, res) => {
  try {
    const appointments = await Appointment.find({
      doctorName: req.params.doctorName
    });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CRUD update: use only $set update operator
router.put('/update-status/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.body.status } },
      { new: true }
    );

    res.json({ message: 'Status updated using $set', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// New simple API: update appointment status using $set
router.put('/appointment/status', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.body.id,
      { $set: { status: req.body.status } },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({ message: 'Status updated using $set', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CRUD delete/cancel: patient can cancel only if appointment is more than 24 hours away
router.delete('/cancel/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appointmentTime = new Date(`${appointment.date}T00:00:00`);
    const hoursLeft = (appointmentTime - new Date()) / (1000 * 60 * 60);

    if (hoursLeft <= 24) {
      return res.status(400).json({ message: 'Cannot cancel within 24 hours of appointment' });
    }

    await Appointment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Appointment cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: view all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Management: view only patients
router.get('/patients', async (req, res) => {
  try {
    const patients = await User.find({ role: 'patient' });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// aggregation example: count appointments per doctor
router.get('/stats', async (req, res) => {
  try {
    const stats = await Appointment.aggregate([
      {
        $group: {
          _id: '$doctorName',
          totalAppointments: { $sum: 1 }
        }
      }
    ]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// aggregation example: count appointments per doctor using $group
router.get('/stats/appointments-per-doctor', async (req, res) => {
  try {
    const stats = await Appointment.aggregate([
      {
        $group: {
          _id: '$doctorName',
          totalAppointments: { $sum: 1 }
        }
      }
    ]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// aggregation example: count appointments per day using $group
router.get('/stats/appointments-per-day', async (req, res) => {
  try {
    const stats = await Appointment.aggregate([
      {
        $group: {
          _id: '$date',
          totalAppointments: { $sum: 1 }
        }
      }
    ]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Management: add doctor
router.post('/add-doctor', async (req, res) => {
  try {
    const availableSlots = generateSlots(req.body.timings.start, req.body.timings.end);

    const doctor = await Doctor.create({
      name: req.body.name,
      specialization: req.body.specialization,
      timings: req.body.timings,
      // array example: slots are generated automatically from timings
      availableSlots
    });

    res.json({ message: 'Doctor added', doctor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// $pull example: remove one time slot from a doctor's availableSlots array
router.put('/doctor/remove-slot', async (req, res) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(
      req.body.doctorId,
      { $pull: { availableSlots: req.body.slot } },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    res.json({ message: 'Slot removed using $pull', doctor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Management: delete doctor
router.delete('/delete-doctor/:id', async (req, res) => {
  try {
    await Doctor.findByIdAndDelete(req.params.id);
    res.json({ message: 'Doctor deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
