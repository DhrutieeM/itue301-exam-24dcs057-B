import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitFilter, setVisitFilter] = useState('All');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        setAppointments(result.data);
      } catch (requestError) {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token, logout, navigate]);

  const cancelAppointment = async (appointmentNo) => {
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!appointment) return;
    try {
      const response = await fetch(`${API_URL}/appointments/${appointment._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setAppointments((items) => items.map((item) => item._id === appointment._id ? result.data : item));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const filtered = appointments.filter((appointment) =>
    (statusFilter === 'All' || appointment.status === statusFilter) &&
    (visitFilter === 'All' || appointment.visitType === visitFilter)
  );

  return (
    <main className="page">
      <h1>My Appointments</h1>
      <div className="filters">
        <label>Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Visit type
          <select value={visitFilter} onChange={(e) => setVisitFilter(e.target.value)}>
            {['All', 'in-person', 'video'].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {loading && <p className="loading">Loading appointments…</p>}
      {!loading && error && <div className="error-box">{error}</div>}
      {!loading && !error && filtered.length === 0 && <p>No appointments match the filters.</p>}
      <section className="card-grid">
        {filtered.map((appointment) => (
          <AppointmentCard
            key={appointment._id}
            appointmentNo={appointment.appointmentNo}
            doctorName={appointment.doctorId?.name || 'Unknown doctor'}
            date={appointment.date}
            timeSlot={appointment.timeSlot}
            visitType={appointment.visitType}
            status={appointment.status}
            fee={appointment.fee}
            onCancel={cancelAppointment}
          />
        ))}
      </section>
    </main>
  );
}

