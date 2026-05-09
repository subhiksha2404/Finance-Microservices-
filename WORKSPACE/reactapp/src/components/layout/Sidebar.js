import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const icons = {
  dashboard:    '▦',
  accounts:     '◈',
  payments:     '⟳',
  transactions: '↕',
  users:        '◉',
  approval:     '◎',
  analytics:    '📊',
  chat:         '◌',
  notifications:'◆',
  profile:      '◐',
};

const Sidebar = () => {
  const { user, logout, isAdmin, isManager, isAccountHolder, unreadCount } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };
  const lc = ({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link';

  const initials = user?.firstName
    ? `${user.firstName[0]}${user.lastName?.[0] || ''}`.toUpperCase()
    : (user?.username?.[0] || 'U').toUpperCase();

  const roleName = user?.role === 'FINANCE_MANAGER' ? 'Finance Manager'
    : user?.role === 'ADMIN' ? 'Admin'
    : 'Account Holder';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon">◈</span>
        <span className="sidebar-brand-name">FinanceHub</span>
        <span className="sidebar-live">LIVE</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/dashboard" className={lc}>
          <span className="sl-icon">{icons.dashboard}</span>
          <span>Dashboard</span>
        </NavLink>

        {(isAdmin || isManager) && (
          <NavLink to="/accounts" className={lc}>
            <span className="sl-icon">{icons.accounts}</span>
            <span>All Accounts</span>
          </NavLink>
        )}
        {isAccountHolder && (
          <NavLink to="/accounts" className={lc}>
            <span className="sl-icon">{icons.accounts}</span>
            <span>My Accounts</span>
          </NavLink>
        )}

        {/* FIX: Admin now also sees Transactions */}
        {(isAdmin || isManager || isAccountHolder) && (
          <NavLink to="/transactions" className={lc}>
            <span className="sl-icon">{icons.transactions}</span>
            <span>Transactions</span>
          </NavLink>
        )}

        {(isAdmin || isManager) && (
          <NavLink to="/payments" className={lc}>
            <span className="sl-icon">{icons.payments}</span>
            <span>All Payments</span>
          </NavLink>
        )}
        {isAccountHolder && (
          <NavLink to="/payments" className={lc}>
            <span className="sl-icon">{icons.payments}</span>
            <span>Payments</span>
          </NavLink>
        )}

        {(isAdmin || isManager) && (
          <NavLink to="/users" className={lc}>
            <span className="sl-icon">{icons.users}</span>
            <span>Users</span>
          </NavLink>
        )}

        {(isAdmin || isManager) && (
          <NavLink to="/account-approval" className={lc}>
            <span className="sl-icon">{icons.approval}</span>
            <span>Account Approval</span>
          </NavLink>
        )}

        {isAdmin && (
          <NavLink to="/analytics" className={lc}>
            <span className="sl-icon">{icons.analytics}</span>
            <span>Analytics</span>
          </NavLink>
        )}

        <div className="sidebar-divider" />

        <NavLink to="/notifications" className={lc}>
          <span className="sl-icon">{icons.notifications}</span>
          <span>Notifications</span>
          {unreadCount > 0 && <span className="sidebar-badge">{unreadCount}</span>}
        </NavLink>

        <NavLink to="/chat" className={lc}>
          <span className="sl-icon">{icons.chat}</span>
          <span>Support</span>
        </NavLink>

        <NavLink to="/profile" className={lc}>
          <span className="sl-icon">{icons.profile}</span>
          <span>Profile</span>
        </NavLink>

        <div className="sidebar-divider" />

        <button
          className="sidebar-link"
          style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--danger)', fontWeight: 600 }}
          onClick={handleLogout}
        >
          <span className="sl-icon">⏻</span>
          <span>Logout</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">
              {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.username}
            </div>
            <div className="sidebar-user-role">{roleName}</div>
          </div>
        </div>
        <button className="sidebar-logout" onClick={handleLogout} title="Logout">⏻</button>
      </div>
    </aside>
  );
};

export default Sidebar;
