import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const API = 'http://localhost:5000/api';

function App() {
  const savedUser = JSON.parse(localStorage.getItem('user'));

  const [page, setPage] = useState(savedUser ? 'dashboard' : 'home');
  const [user, setUser] = useState(savedUser);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState([]);
  const [loginRole, setLoginRole] = useState('patient');

  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'patient'
  });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  const [booking, setBooking] = useState({
    patientName: '',
    doctorName: '',
    date: '',
    timeSlot: ''
  });

  const [newDoctor, setNewDoctor] = useState({
    name: '',
    specialization: '',
    timings: { start: '', end: '' },
    availableSlots: []
  });

  const selectedDoctor = doctors.find((doctor) => doctor.name === booking.doctorName);

  const fetchDoctors = async () => {
    const res = await axios.get(`${API}/doctors`);
    setDoctors(res.data);
  };

  const fetchStats = async () => {
    const res = await axios.get(`${API}/stats/appointments-per-doctor`);
    setStats(res.data);
  };

  const fetchAppointments = async () => {
    const res = await axios.get(`${API}/appointments`);
    setAppointments(res.data);
  };

  const refreshData = async (currentUser = user) => {
    if (!currentUser) return;

    await fetchDoctors();
    await fetchAppointments();
    await fetchStats();

    if (currentUser.role === 'management') {
      const patientRes = await axios.get(`${API}/patients`);
      setPatients(patientRes.data);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (user) {
      setPage('dashboard');
      setBooking((oldBooking) => ({ ...oldBooking, patientName: user.name }));
      refreshData(user);
    }
    // refreshData uses the latest user to fetch fresh backend data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const timer = setInterval(() => {
      refreshData(user);
    }, 5000);

    return () => clearInterval(timer);
    // Keeps dashboards synced with backend without storing appointments locally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const openLogin = (role) => {
    setLoginRole(role);
    setPage('login');
  };

  const signup = async (e) => {
    e.preventDefault();

    if (signupForm.password !== signupForm.confirmPassword) {
      alert('Password and confirm password do not match');
      return;
    }

    try {
      const res = await axios.post(`${API}/signup`, signupForm);
      alert(res.data.message);
      setUser(res.data.user);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setBooking({ ...booking, patientName: res.data.user.name });
      setPage('dashboard');
      refreshData(res.data.user);
    } catch (error) {
      alert(error.response?.data?.message || 'Signup failed');
    }
  };

  const login = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post(`${API}/login`, loginForm);

      if (res.data.user.role !== loginRole) {
        alert(`Please use ${res.data.user.role} login for this account`);
        return;
      }

      setUser(res.data.user);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setBooking({ ...booking, patientName: res.data.user.name });
      setPage('dashboard');
      refreshData(res.data.user);
    } catch (error) {
      alert(error.response?.data?.message || 'Login failed');
    }
  };

  const bookAppointment = async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API}/book`, booking);
      alert('Appointment saved in MongoDB');
      setBooking({ patientName: user.name, doctorName: '', date: '', timeSlot: '' });
      await refreshData(user);
    } catch (error) {
      alert(error.response?.data?.message || 'Booking failed');
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await axios.delete(`${API}/cancel/${id}`);
      alert('Appointment cancelled');
      await refreshData(user);
    } catch (error) {
      alert(error.response?.data?.message || 'Cancel failed');
    }
  };

  const updateStatus = async (id, status) => {
    // backend uses MongoDB $set update operator
    await axios.put(`${API}/appointment/status`, { id, status });
    await refreshData(user);
  };

  const addDoctor = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/add-doctor`, newDoctor);
      alert('Doctor added successfully');
      setNewDoctor({ name: '', specialization: '', timings: { start: '', end: '' }, availableSlots: [] });
      await refreshData(user);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add doctor');
    }
  };

  const removeDoctor = async (id) => {
    if (window.confirm('Are you sure you want to remove this doctor?')) {
      try {
        await axios.delete(`${API}/delete-doctor/${id}`);
        alert('Doctor removed successfully');
        await refreshData(user);
      } catch (error) {
        alert(error.response?.data?.message || 'Failed to remove doctor');
      }
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setAppointments([]);
    setPatients([]);
    setPage('home');
  };

  if (page === 'home') {
    return (
      <main className="page-shell hero">
        <section className="hero-card">
          <h1>Hospital Management System</h1>
          <div className="hero-actions">
            <button onClick={() => openLogin('patient')}>Patient Login</button>
            <button className="secondary" onClick={() => openLogin('management')}>Management Login</button>
          </div>
          <button className="text-button" onClick={() => setPage('signup')}>Create new account</button>
        </section>
      </main>
    );
  }

  if (page === 'signup') {
    return (
      <main className="page-shell">
        <section className="auth-card">
          <h2>Create Account</h2>
          <form onSubmit={signup}>
            <input placeholder="Name" value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} required />
            <input placeholder="Email" value={signupForm.email} onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} required />
            <input type="password" placeholder="Password" value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} required />
            <input type="password" placeholder="Confirm Password" value={signupForm.confirmPassword} onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })} required />
            <select value={signupForm.role} onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value })}>
              <option value="patient">patient</option>
              <option value="management">management</option>
            </select>
            <button>Signup</button>
          </form>
          <button className="text-button" onClick={() => setPage('home')}>Back to home</button>
        </section>
      </main>
    );
  }

  if (page === 'login') {
    return (
      <main className="page-shell">
        <section className="auth-card">
          <span className="eyebrow">{loginRole} portal</span>
          <h2>Login</h2>
          <form onSubmit={login}>
            <input placeholder="Email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} required />
            <input type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
            <button>Login</button>
          </form>
          <p className="hint">Use the account you create from signup.</p>
          <button className="text-button" onClick={() => setPage('home')}>Back to home</button>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1>Hospital Management System</h1>
          <p>Logged in as {user.name} ({user.role})</p>
        </div>
        <button className="secondary" onClick={logout}>Logout</button>
      </header>

      {user.role === 'patient' && (
        <PatientDashboard
          doctors={doctors}
          selectedDoctor={selectedDoctor}
          booking={booking}
          setBooking={setBooking}
          appointments={appointments}
          user={user}
          bookAppointment={bookAppointment}
          cancelAppointment={cancelAppointment}
        />
      )}

      {user.role === 'management' && (
        <ManagementDashboard
          doctors={doctors}
          patients={patients}
          appointments={appointments}
          stats={stats}
          updateStatus={updateStatus}
          newDoctor={newDoctor}
          setNewDoctor={setNewDoctor}
          addDoctor={addDoctor}
          removeDoctor={removeDoctor}
        />
      )}
    </main>
  );
}

function PatientDashboard({ doctors, selectedDoctor, booking, setBooking, appointments, user, bookAppointment, cancelAppointment }) {
  const myAppointments = appointments.filter((appointment) => appointment.patientName === user.name);

  return (
    <>
      <section className="panel">
        <div className="section-title">
          <h2>Available Doctors</h2>
          <p>Choose a doctor and pick only from that doctor&apos;s slots.</p>
        </div>
        <DoctorGrid doctors={doctors} />
      </section>

      <section className="panel two-column">
        <div>
          <h2>Book Appointment</h2>
          <form onSubmit={bookAppointment}>
            <select value={booking.doctorName} onChange={(e) => setBooking({ ...booking, doctorName: e.target.value, timeSlot: '' })} required>
              <option value="">Select doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor.name}>{doctor.name}</option>
              ))}
            </select>

            <input type="date" value={booking.date} onChange={(e) => setBooking({ ...booking, date: e.target.value })} required />

            <select value={booking.timeSlot} onChange={(e) => setBooking({ ...booking, timeSlot: e.target.value })} required>
              <option value="">Select time slot</option>
              {selectedDoctor && selectedDoctor.availableSlots.length === 0 && (
                <option value="" disabled>No slots available</option>
              )}
              {selectedDoctor?.availableSlots.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>

            <button>Book Appointment</button>
          </form>
        </div>
      </section>

      <section className="panel">
        <h2>My Appointments</h2>
        <AppointmentList appointments={myAppointments} showCancel onCancel={cancelAppointment} />
      </section>
    </>
  );
}

function ManagementDashboard({ doctors, patients, appointments, stats, updateStatus, newDoctor, setNewDoctor, addDoctor, removeDoctor }) {
  return (
    <>
      <section className="stats-grid">
        <div className="stat-card">
          <span>Doctors</span>
          <strong>{doctors.length}</strong>
        </div>
        <div className="stat-card">
          <span>Patients</span>
          <strong>{patients.length}</strong>
        </div>
        <div className="stat-card">
          <span>Appointments</span>
          <strong>{appointments.length}</strong>
        </div>
      </section>

      <section className="panel">
        <h2>Add New Doctor</h2>
        <form onSubmit={addDoctor} style={{ display: 'grid', gap: '10px' }}>
          <input
            type="text"
            placeholder="Doctor Name"
            value={newDoctor.name}
            onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
            required
          />
          <select
            value={newDoctor.specialization}
            onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
            required
          >
            <option value="">Select Specialization</option>
            <option value="Cardiology">Cardiologist - Heart and blood vessel disorders</option>
            <option value="Dermatology">Dermatologist - Skin, hair, and nail conditions</option>
            <option value="Endocrinology">Endocrinologist - Hormonal and metabolic disorders</option>
            <option value="Gastroenterology">Gastroenterologist - Digestive system diseases</option>
            <option value="Gynecology">Gynecologist/Obstetrician - Female reproductive health</option>
            <option value="Neurology">Neurologist - Brain, spinal cord, and nerve disorders</option>
            <option value="Oncology">Oncologist - Cancer diagnosis and treatment</option>
            <option value="Orthopedic Surgery">Orthopedic Surgeon - Bones, joints, and ligaments</option>
            <option value="Pediatrics">Pediatrician - Medical care for children</option>
            <option value="Pulmonology">Pulmonologist - Respiratory tract and lung disorders</option>
            <option value="Radiology">Radiologist - Imaging diagnosis (X-rays, MRIs)</option>
            <option value="Urology">Urologist - Urinary tract and male reproductive system</option>
            <option value="General Surgery">General Surgeon - Wide range of surgeries</option>
            <option value="Neurosurgery">Neurosurgeon - Brain and spinal cord surgeries</option>
            <option value="Cardiovascular Surgery">Cardiovascular Surgeon - Heart and blood vessel surgeries</option>
          </select>
          <input
            type="time"
            placeholder="Start Time"
            value={newDoctor.timings.start}
            onChange={(e) => setNewDoctor({ ...newDoctor, timings: { ...newDoctor.timings, start: e.target.value } })}
            required
          />
          <input
            type="time"
            placeholder="End Time"
            value={newDoctor.timings.end}
            onChange={(e) => setNewDoctor({ ...newDoctor, timings: { ...newDoctor.timings, end: e.target.value } })}
            required
          />
          <button type="submit">Add Doctor</button>
        </form>
      </section>

      <section className="panel">
        <h2>All Doctors</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          {doctors.map((doctor) => (
            <div key={doctor._id} className="doctor-card" style={{ position: 'relative', padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
              <h3>{doctor.name}</h3>
              <p><strong>Specialization:</strong> {doctor.specialization}</p>
              <p><strong>Timings:</strong> {doctor.timings?.start} - {doctor.timings?.end}</p>
              <button
                onClick={() => removeDoctor(doctor._id)}
                style={{ position: 'absolute', top: '10px', right: '10px', background: '#dc3545', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel grid-two">
        <div>
          <h2>All Patients</h2>
          {patients.map((patient) => (
            <div className="list-row" key={patient._id}>
              <strong>{patient.name}</strong>
              <span>{patient.email}</span>
            </div>
          ))}
        </div>
        <div>
          <h2>Appointments Per Doctor</h2>
          {stats.length === 0 && <p>No stats yet.</p>}
          {stats.map((item) => (
            <div className="list-row" key={item._id}>
              <strong>{item._id}</strong>
              <span>{item.totalAppointments} appointments</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>All Appointments</h2>
        <AppointmentList appointments={appointments} showManagementActions onUpdate={updateStatus} />
      </section>
    </>
  );
}

function DoctorGrid({ doctors }) {
  return (
    <div className="card-grid">
      {doctors.map((doctor) => (
        <article className="doctor-card" key={doctor._id}>
          <div>
            <h3>{doctor.name}</h3>
            <span className="pill">{doctor.specialization}</span>
          </div>
          <p>Timings: {doctor.timings?.start} to {doctor.timings?.end}</p>
          <div className="slot-list">
            {doctor.availableSlots?.map((slot) => <span key={slot}>{slot}</span>)}
          </div>
        </article>
      ))}
    </div>
  );
}

function AppointmentList({ appointments, showCancel, onCancel, showManagementActions, onUpdate }) {
  if (appointments.length === 0) {
    return <p className="muted">No appointments found.</p>;
  }

  return (
    <div className="appointment-grid">
      {appointments.map((appointment) => (
        <article className="appointment-card" key={appointment._id}>
          <div className="appointment-head">
            <h3>{appointment.doctorName}</h3>
            <span className={`status ${appointment.status}`}>{appointment.status}</span>
          </div>
          <p>Patient: {appointment.patientName || appointment.userName}</p>
          <p>Date: {appointment.date}</p>
          <p>Time: {appointment.timeSlot}</p>

          {showCancel && <button onClick={() => onCancel(appointment._id)}>Cancel</button>}

          {showManagementActions && (
            <div className="button-row">
              <button onClick={() => onUpdate(appointment._id, 'confirmed')}>Confirm</button>
              <button className="secondary" onClick={() => onUpdate(appointment._id, 'cancelled')}>Cancel Status</button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

export default App;
