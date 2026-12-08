const statusStyles = {
  booked: '#2563eb',
  'checked-in': '#0f766e',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280'
};

function formatDate(value) {
  const date = new Date(value);
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getUTCFullYear()}`;
}

export default function AppointmentCard({
  appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel
}) {
  return (
    <article className="appointment-card">
      <div className="card-header">
        <strong>{appointmentNo}</strong>
        <span className="status-pill" style={{ background: statusStyles[status] || '#6b7280' }}>{status}</span>
      </div>
      {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      <p><b>Doctor:</b> {doctorName}</p>
      <p><b>Date:</b> {formatDate(date)}</p>
      <p><b>Time:</b> {timeSlot}</p>
      <p><b>Visit type:</b> {visitType}</p>
      <p><b>Fee:</b> ₹{fee}</p>
      {status === 'booked' && (
        <button className="danger" onClick={() => onCancel(appointmentNo)}>Cancel</button>
      )}
    </article>
  );
}

