import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, logout } = useAuth();
  return (
    <nav className="navbar">
      <Link className="brand" to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}>MediSlot</Link>
      <div className="nav-links">
        {token ? (
          <>
            {role === 'patient' && <><Link to="/book">Book Appointment</Link><Link to="/my-appointments">My Appointments</Link></>}
            {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
            <button className="link-button" onClick={logout}>Logout</button>
          </>
        ) : <Link to="/">Login</Link>}
      </div>
    </nav>
  );
}

