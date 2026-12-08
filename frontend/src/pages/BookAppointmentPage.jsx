import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const allowedSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/doctors`)
      .then((response) => response.json())
      .then((result) => setDoctors(result.data || []))
      .finally(() => setLoadingDoctors(false));
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const payableFee = selectedDoctor
    ? (visitType === 'video' ? Math.round(selectedDoctor.consultationFee * 0.8) : selectedDoctor.consultationFee)
    : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to book appointment');
      setMessage(`Appointment booked successfully. Appointment No: ${result.data.appointmentNo}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="page">
      <h1>Book Appointment</h1>
      {message && <div className="success-box">{message}</div>}
      {error && <div className="error-box">{error}</div>}
      {loadingDoctors ? <p>Loading doctors…</p> : (
        <form onSubmit={handleSubmit} className="form wide">
          <label>Doctor
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                  {doctor.name} — {doctor.specialization} — ₹{doctor.consultationFee}{doctor.isAvailable ? '' : ' (Unavailable)' }
                </option>
              ))}
            </select>
          </label>
          <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label>Time slot
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {allowedSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
          <label>Visit type
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </label>
          <div className="fee">Payable fee: ₹{payableFee}</div>
          <button type="submit">Book Appointment</button>
        </form>
      )}
    </main>
  );
}

