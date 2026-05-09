import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LockedNavbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const handleLogout = () => { logout(); navigate('/login'); };

    const initials = user?.firstName
        ? `${user.firstName[0]}${user.lastName?.[0] || ''}`.toUpperCase()
        : (user?.username?.[0] || 'U').toUpperCase();

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <span className="sidebar-brand-icon">◈</span>
                <span className="sidebar-brand-name">FinanceHub</span>
                <span className="sidebar-live">LIVE</span>
            </div>

            <nav className="sidebar-nav">
                {['Dashboard', 'My Accounts', 'Transactions', 'Payments'].map(label => (
                    <span key={label}
                        title="Complete account setup to unlock"
                        style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '9px 10px', borderRadius: 7,
                            color: 'rgba(255,255,255,0.25)',
                            fontSize: '0.875rem', fontWeight: 500,
                            cursor: 'not-allowed',
                        }}>
                        <span style={{ width: 20, textAlign: 'center' }}>◈</span>
                        <span>{label}</span>
                        <span style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>🔒</span>
                    </span>
                ))}
                <NavLink to="/support"
                    className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
                    <span className="sl-icon">◌</span>
                    <span>Support</span>
                </NavLink>
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-avatar">{initials}</div>
                <div className="sidebar-user-info">
                    <div className="sidebar-user-name">
                        {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.username}
                    </div>
                    <div className="sidebar-user-role">Account Holder</div>
                </div>
                <button className="sidebar-logout" onClick={handleLogout} title="Logout">⏻</button>
            </div>
        </aside>
    );
};

export default LockedNavbar;
