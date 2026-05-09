import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
    const { user, logout, isAdmin, isManager, isAccountHolder, unreadCount } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => { logout(); navigate('/login'); };
    const lc = ({ isActive }) => isActive ? 'nav-link active' : 'nav-link';

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <span className="brand-icon">💰</span>
                FinanceHub
                <span className="navbar-badge">LIVE</span>
            </div>

            <div className="navbar-links">
                <NavLink to="/dashboard" className={lc}>Dashboard</NavLink>

                {(isAdmin || isManager) && <NavLink to="/accounts" className={lc}>All Accounts</NavLink>}
                {isAccountHolder        && <NavLink to="/accounts" className={lc}>My Accounts</NavLink>}

                {(isAdmin || isManager) && <NavLink to="/payments" className={lc}>All Payments</NavLink>}
                {isAccountHolder        && <NavLink to="/payments" className={lc}>Payments</NavLink>}

                {(isManager || isAccountHolder) && <NavLink to="/transactions" className={lc}>Transactions</NavLink>}

                {isAdmin && <NavLink to="/users" className={lc}>Users</NavLink>}
                {(isAdmin || isManager) && <NavLink to="/account-approval" className={lc}>Account Approval</NavLink>}

                <NavLink to="/chat" className={({ isActive }) => isActive ? 'nav-link active support' : 'nav-link support'}>
                    Support
                </NavLink>
            </div>

            <div className="navbar-right">
                <span className="navbar-user-info">
                    {user?.firstName ? `${user.firstName} ${user.lastName||''}` : user?.username}
                </span>
                <span className={`navbar-role-badge role-${user?.role}`}>
                    {user?.role === 'FINANCE_MANAGER' ? 'FINANCE MANAGER' : user?.role}
                </span>
                <button className="navbar-icon-btn" onClick={() => navigate('/notifications')} title="Notifications">
                    🔔{unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
                </button>
                <button className="btn-logout" onClick={handleLogout}>Logout</button>
            </div>
        </nav>
    );
};

export default Navbar;