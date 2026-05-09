import { useEffect, useState } from 'react';
import NotificationService from '../../api/notificationService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';

const typeIcon = (type) => ({ PAYMENT: '💳', TRANSACTION: '💰', ACCOUNT: '🏦', SYSTEM: '⚙️', ACCOUNT_REQUEST: '📋', CHAT: '💬', BALANCE: '💵', PIN: '🔐' }[type] || '🔔');

const NotificationsPage = () => {
    const { user, refreshUnread } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter,   setTypeFilter]   = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [dateFrom,     setDateFrom]     = useState('');
    const [dateTo,       setDateTo]       = useState('');

    const TYPES = ['ALL', 'ACCOUNT', 'TRANSACTION', 'PAYMENT', 'PIN', 'BALANCE', 'CHAT', 'SYSTEM', 'ACCOUNT_REQUEST'];

    useEffect(() => { fetchNotifs(); }, [user]);

    const fetchNotifs = async () => {
        setLoading(true);
        try {
            const res = await NotificationService.getNotifications(user?.id);
            setNotifications(res.data || []);
        } catch { }
        finally { setLoading(false); }
    };

    const markRead = async (id) => {
        try {
            await NotificationService.markAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            refreshUnread();
        } catch { }
    };

    const markAll = async () => {
        try {
            await NotificationService.markAllAsRead(user?.id);
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            refreshUnread();
        } catch { }
    };

    const filtered = notifications.filter(n => {
        if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
        if (statusFilter === 'UNREAD' && n.read) return false;
        if (statusFilter === 'READ'   && !n.read) return false;
        if (dateFrom && n.createdAt && new Date(n.createdAt) < new Date(dateFrom)) return false;
        if (dateTo && n.createdAt) {
            const end = new Date(dateTo); end.setHours(23,59,59,999);
            if (new Date(n.createdAt) > end) return false;
        }
        return true;
    });

    const unread = notifications.filter(n => !n.read).length;

    if (loading) return <LoadingSpinner full={true} />;

    return (
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Notifications</h1>
                    {unread > 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>{unread} unread</p>}
                </div>
                {unread > 0 && (
                    <button className="btn btn-secondary btn-sm" onClick={markAll}>✓ Mark all as read</button>
                )}
            </div>

            <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Type</label>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', minWidth: 160 }}>
                            {TYPES.map(t => <option key={t} value={t}>{t === 'ALL' ? 'All Types' : t.replace(/_/g, ' ')}</option>)}
                        </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</label>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', minWidth: 130 }}>
                            <option value="ALL">All</option>
                            <option value="UNREAD">Unread</option>
                            <option value="READ">Read</option>
                        </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>From Date</label>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>To Date</label>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem' }} />
                    </div>
                    <button className="btn btn-secondary btn-sm"
                        onClick={() => { setTypeFilter('ALL'); setStatusFilter('ALL'); setDateFrom(''); setDateTo(''); }}>
                        Reset
                    </button>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                        {filtered.length} of {notifications.length}
                    </span>
                </div>
            </div>

            <div className="card">
                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">🔔</div>
                        <p>{notifications.length === 0 ? 'No notifications yet' : 'No notifications match your filters'}</p>
                    </div>
                ) : filtered.map(n => (
                    <div key={n.id} className={`notif-item ${!n.read ? 'unread' : ''}`}>
                        <div className="notif-icon">{typeIcon(n.type)}</div>
                        <div className="notif-content">
                            <div className="notif-title">{n.title}</div>
                            <div className="notif-msg">{n.message}</div>
                            <div style={{ display: 'flex', gap: 10, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                                <div className="notif-time">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</div>
                                {n.type && (
                                    <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '1px 8px', borderRadius: 10, fontSize: '0.68rem', fontWeight: 700 }}>
                                        {n.type.replace(/_/g, ' ')}
                                    </span>
                                )}
                                <span style={{ background: n.read ? '#f3f4f6' : '#fef3c7', color: n.read ? '#6b7280' : '#92400e', padding: '1px 8px', borderRadius: 10, fontSize: '0.68rem', fontWeight: 700 }}>
                                    {n.read ? 'Read' : 'Unread'}
                                </span>
                            </div>
                        </div>
                        {!n.read && (
                            <button className="btn btn-secondary btn-sm" onClick={() => markRead(n.id)}>Mark read</button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default NotificationsPage;
