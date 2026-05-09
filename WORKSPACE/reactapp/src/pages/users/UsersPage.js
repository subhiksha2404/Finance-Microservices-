import { useEffect, useState } from 'react';
import UserService from '../../api/userService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

const roleBadge = (role) => {
    const map   = { ADMIN:'badge-admin', FINANCE_MANAGER:'badge-finance_manager', ACCOUNT_HOLDER:'badge-account_holder' };
    const label = { ADMIN:'ADMIN', FINANCE_MANAGER:'FINANCE MANAGER', ACCOUNT_HOLDER:'ACCOUNT HOLDER' };
    return <span className={`badge ${map[role]||''}`}>{label[role]||role}</span>;
};

const UsersPage = () => {
    const { user: me, isAdmin, isManager } = useAuth();
    const [users,         setUsers]         = useState([]);
    const [loading,       setLoading]       = useState(true);
    const [search,        setSearch]        = useState('');
    const [roleFilter,    setRoleFilter]    = useState('ALL');
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [targetUser,    setTargetUser]    = useState(null);
    const [newRole,       setNewRole]       = useState('ACCOUNT_HOLDER');
    const [editForm,      setEditForm]      = useState({ firstName: '', lastName: '', email: '', phone: '', address: '' });
    const [error,         setError]         = useState('');
    const [success,       setSuccess]       = useState('');
    const [actionLoading, setActionLoading] = useState(null);

    useEffect(() => { fetchUsers(); }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await UserService.getAllUsers();
            setUsers(res.data || []);
        } catch { setError('Failed to load users'); }
        finally { setLoading(false); }
    };

    // ADMIN only: activate / deactivate
    const handleToggle = async (u) => {
        if (!isAdmin) return;
        setActionLoading(u.id); setError(''); setSuccess('');
        try {
            if (u.isActive) {
                await UserService.deactivateUser(u.id);
                setSuccess(`${u.username} deactivated.`);
            } else {
                await UserService.activateUser(u.id);
                setSuccess(`${u.username} activated.`);
            }
            setUsers(prev => prev.map(x => x.id === u.id ? { ...x, isActive: !u.isActive } : x));
        } catch (err) {
            setError(err.response?.data?.message || 'Action failed');
        } finally { setActionLoading(null); }
    };

    // ADMIN only: delete
    const handleDelete = async (u) => {
        if (!isAdmin) return;
        if (!window.confirm(`Delete ${u.username}? This cannot be undone.`)) return;
        setActionLoading(u.id); setError(''); setSuccess('');
        try {
            await UserService.deleteUser(u.id);
            setSuccess(`${u.username} deleted.`);
            setUsers(prev => prev.filter(x => x.id !== u.id));
        } catch (err) {
            setError(err.response?.data?.message || 'Delete failed');
        } finally { setActionLoading(null); }
    };

    // ADMIN only: change role
    const openRoleModal = (u) => {
        if (!isAdmin) return;
        setTargetUser(u); setNewRole(u.role); setError(''); setShowRoleModal(true);
    };

    const handleChangeRole = async (e) => {
        e.preventDefault(); setError('');
        try {
            await UserService.changeUserRole(targetUser.id, { role: newRole });
            setUsers(prev => prev.map(x => x.id === targetUser.id ? { ...x, role: newRole } : x));
            setSuccess(`Role updated for ${targetUser.username}.`);
            setShowRoleModal(false);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to change role');
        }
    };

    // Admin AND Manager: edit user profile
    const openEditModal = (u) => {
        setTargetUser(u);
        setEditForm({ firstName: u.firstName || '', lastName: u.lastName || '', email: u.email || '', phone: u.phone || '', address: u.address || '' });
        setError('');
        setShowEditModal(true);
    };

    const handleEditUser = async (e) => {
        e.preventDefault(); setError('');
        try {
            await UserService.updateUserProfile(targetUser.id, editForm);
            setUsers(prev => prev.map(x => x.id === targetUser.id ? { ...x, ...editForm } : x));
            setSuccess(`Profile updated for ${targetUser.username}.`);
            setShowEditModal(false);
        } catch (err) {
            setError(err.response?.data?.message || 'Update failed');
        }
    };

    if (!isAdmin && !isManager) {
        return (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
                <div style={{ fontSize: '3rem' }}>⛔</div>
                <h2 style={{ marginTop: 12 }}>Access Restricted</h2>
                <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>You don't have permission to view this page.</p>
            </div>
        );
    }

    if (loading) return <LoadingSpinner full={true} />;

    const filtered = users.filter(u => {
        const matchSearch = !search
            || u.username?.toLowerCase().includes(search.toLowerCase())
            || u.email?.toLowerCase().includes(search.toLowerCase())
            || `${u.firstName||''} ${u.lastName||''}`.toLowerCase().includes(search.toLowerCase())
            || String(u.id).includes(search)
            || u.phone?.includes(search);
        const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
        return matchSearch && matchRole;
    });

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">User Management</h1>
                <button className="btn btn-secondary btn-sm" onClick={fetchUsers}>🔄 Refresh</button>
            </div>

            {error   && <div className="error-banner"   style={{ cursor:'pointer' }} onClick={() => setError('')}>{error}</div>}
            {success && <div className="success-banner" style={{ cursor:'pointer' }} onClick={() => setSuccess('')}>{success}</div>}

            <div className="card">
                {/* Search + filter bar */}
                <div className="card-header" style={{ flexWrap:'wrap', gap:10 }}>
                    <div style={{ display:'flex', gap:10, alignItems:'center', flex:1, flexWrap:'wrap' }}>
                        <input
                            placeholder="Search by name, username, email or ID..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            style={{ flex:1, minWidth:200, padding:'6px 12px', border:'1px solid var(--border)', borderRadius:6, fontSize:'0.85rem' }}
                        />
                        <span style={{ fontSize:'0.82rem', color:'var(--text-muted)', whiteSpace:'nowrap' }}>Filter by Role</span>
                        <select
                            value={roleFilter}
                            onChange={e => setRoleFilter(e.target.value)}
                            style={{ padding:'6px 10px', border:'1px solid var(--border)', borderRadius:6, fontSize:'0.82rem' }}
                        >
                            <option value="ALL">ALL</option>
                            <option value="ADMIN">Admin</option>
                            <option value="FINANCE_MANAGER">Finance Manager</option>
                            <option value="ACCOUNT_HOLDER">Account Holder</option>
                        </select>
                        <span style={{ fontSize:'0.78rem', color:'var(--text-muted)', whiteSpace:'nowrap' }}>{filtered.length} user{filtered.length!==1?'s':''}</span>
                    </div>
                </div>

                <div style={{ overflowX:'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Username</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr><td colSpan={9} style={{ textAlign:'center', padding:24, color:'var(--text-muted)' }}>No users found</td></tr>
                            ) : filtered.map(u => (
                                <tr key={u.id}>
                                    <td>{u.id}</td>
                                    <td style={{ fontWeight:600 }}>{u.firstName} {u.lastName}</td>
                                    <td style={{ color:'var(--text-muted)' }}>{u.username}</td>
                                    <td>{u.email}</td>
                                    <td>{u.phone || '—'}</td>
                                    <td>{roleBadge(u.role)}</td>
                                    <td>
                                        <span className={`badge ${u.isActive ? 'badge-active' : 'badge-inactive'}`}>
                                            {u.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>
                                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                                    </td>
                                    <td>
                                        <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
                                            {/* Edit profile — Admin and Manager */}
                                            <button className="btn btn-secondary btn-sm" title="Edit Profile" onClick={() => openEditModal(u)}>
                                                ✏️ Edit
                                            </button>
                                            {/* Change role — ADMIN only */}
                                            {isAdmin && (
                                                <button
                                                    className="btn btn-secondary btn-sm"
                                                    title="Change Role"
                                                    onClick={() => openRoleModal(u)}
                                                    disabled={u.id === me?.id}
                                                >
                                                    👤 Role
                                                </button>
                                            )}
                                            {/* Activate / Deactivate — ADMIN only */}
                                            {isAdmin && (
                                                <button
                                                    className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`}
                                                    title={u.isActive ? 'Deactivate' : 'Activate'}
                                                    onClick={() => handleToggle(u)}
                                                    disabled={u.id === me?.id || actionLoading === u.id}
                                                >
                                                    {actionLoading === u.id ? '...' : u.isActive ? '🚫 Deactivate' : '✅ Activate'}
                                                </button>
                                            )}
                                            {/* Delete — ADMIN only */}
                                            {isAdmin && (
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    title="Delete"
                                                    onClick={() => handleDelete(u)}
                                                    disabled={u.id === me?.id || actionLoading === u.id}
                                                >
                                                    {actionLoading === u.id ? '...' : '🗑️'}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit User Profile Modal — Admin & Manager */}
            <Modal open={showEditModal} title="Edit User Profile" onClose={() => setShowEditModal(false)}>
                {targetUser && (
                    <form onSubmit={handleEditUser}>
                        {error && <div className="error-banner">{error}</div>}
                        <p style={{ fontSize:'0.82rem', marginBottom:14, color:'var(--text-muted)' }}>
                            Editing: <strong>{targetUser.firstName} {targetUser.lastName}</strong> (@{targetUser.username})
                        </p>
                        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                            <div className="form-group">
                                <label>First Name</label>
                                <input type="text" value={editForm.firstName} onChange={e => setEditForm(f => ({ ...f, firstName: e.target.value }))} />
                            </div>
                            <div className="form-group">
                                <label>Last Name</label>
                                <input type="text" value={editForm.lastName} onChange={e => setEditForm(f => ({ ...f, lastName: e.target.value }))} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input type="text" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label>Address</label>
                            <input type="text" value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
                        </div>
                        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:4 }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                            <button type="submit" className="btn-primary">Save Changes</button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Change Role Modal — ADMIN only */}
            <Modal open={showRoleModal} title="Change User Role" onClose={() => setShowRoleModal(false)}>
                {targetUser && (
                    <form onSubmit={handleChangeRole}>
                        {error && <div className="error-banner">{error}</div>}
                        <p style={{ fontSize:'0.85rem', marginBottom:16 }}>
                            Change role for <strong>{targetUser.firstName} {targetUser.lastName}</strong>{' '}
                            <span style={{ color:'var(--text-muted)' }}>(@{targetUser.username})</span>
                        </p>
                        <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:20 }}>
                            {[
                                { val:'ADMIN',           label:'ADMIN',           desc:'Full system access' },
                                { val:'FINANCE_MANAGER', label:'FINANCE MANAGER', desc:'Manage accounts and transactions' },
                                { val:'ACCOUNT_HOLDER',  label:'ACCOUNT HOLDER',  desc:'Regular user account' },
                            ].map(opt => (
                                <label key={opt.val} style={{
                                    display:'flex', gap:10, padding:'12px 14px', cursor:'pointer',
                                    border:`2px solid ${newRole===opt.val ? 'var(--primary)' : 'var(--border)'}`,
                                    borderRadius:8, background: newRole===opt.val ? 'var(--primary-light)' : '#fff',
                                }}>
                                    <input type="radio" name="role" value={opt.val}
                                        checked={newRole===opt.val} onChange={() => setNewRole(opt.val)} />
                                    <div>
                                        <div style={{ fontWeight:600 }}>{opt.label}</div>
                                        <div style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>{opt.desc}</div>
                                    </div>
                                </label>
                            ))}
                        </div>
                        <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowRoleModal(false)}>Cancel</button>
                            <button type="submit" className="btn-primary">Save Role</button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default UsersPage;
