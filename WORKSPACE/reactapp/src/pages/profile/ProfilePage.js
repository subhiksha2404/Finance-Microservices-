import { useEffect, useState } from 'react';
import authService from '../../api/authService';
import UserService from '../../api/userService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';

const ProfilePage = () => {
    const { user, updateUser } = useAuth();
    const [loading,  setLoading]  = useState(true);
    const [form,     setForm]     = useState({ firstName: '', lastName: '', email: '', phone: '', address: '' });
    const [pwForm,   setPwForm]   = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [msg,      setMsg]      = useState('');
    const [pwMsg,    setPwMsg]    = useState('');
    const [error,    setError]    = useState('');
    const [pwError,  setPwError]  = useState('');
    const [saving,   setSaving]   = useState(false);

    useEffect(() => { loadProfile(); }, [user]);

    const loadProfile = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const res = await UserService.getUserById(user.id);
            const p = res.data;
            setForm({
                firstName: p.firstName || '',
                lastName:  p.lastName  || '',
                email:     p.email     || '',
                phone:     p.phone     || '',
                address:   p.address   || '',
            });
        } catch { }
        finally { setLoading(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault(); setMsg(''); setError(''); setSaving(true);
        try {
            // Send ALL profile fields to the backend
            await UserService.updateUserProfile(user?.id, {
                firstName: form.firstName,
                lastName:  form.lastName,
                email:     form.email,
                phone:     form.phone,
                address:   form.address,
            });
            // Also update the local auth context so the sidebar/header reflects changes
            updateUser({
                firstName: form.firstName,
                lastName:  form.lastName,
                email:     form.email,
            });
            setMsg('Profile updated successfully!');
        } catch (err) { setError(err.response?.data?.message || 'Update failed'); }
        finally { setSaving(false); }
    };

    const handleChangePw = async (e) => {
        e.preventDefault(); setPwMsg(''); setPwError('');
        if (pwForm.newPassword !== pwForm.confirmPassword) { setPwError('Passwords do not match'); return; }
        if (pwForm.newPassword.length < 8) { setPwError('Password must be at least 8 characters'); return; }
        try {
            await authService.changePassword({
                username:        user?.username,
                currentPassword: pwForm.currentPassword,
                newPassword:     pwForm.newPassword,
            });
            setPwMsg('Password changed successfully!');
            setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) { setPwError(err.response?.data?.message || 'Password change failed'); }
    };

    const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()
        || user?.username?.[0]?.toUpperCase() || 'U';

    if (loading) return <LoadingSpinner full={true} />;

    return (
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <h1 className="page-title" style={{ marginBottom: 20 }}>My Profile</h1>

            {/* Avatar card */}
            <div className="card" style={{ marginBottom: 20, padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div className="profile-avatar">{initials}</div>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{user?.firstName} {user?.lastName}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>@{user?.username}</div>
                        <div style={{ marginTop: 6 }}>
                            <span className={`navbar-role-badge role-${user?.role}`} style={{ fontSize: '0.68rem' }}>
                                {user?.role === 'FINANCE_MANAGER' ? 'FINANCE MANAGER'
                                    : user?.role === 'ADMIN' ? 'ADMIN' : 'ACCOUNT HOLDER'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit profile */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-header"><span className="card-title">Profile Details</span></div>
                <div className="card-body">
                    {msg   && <div className="success-banner">{msg}</div>}
                    {error && <div className="error-banner">{error}</div>}
                    <form onSubmit={handleSave}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>First Name</label>
                                <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} placeholder="First name" />
                            </div>
                            <div className="form-group">
                                <label>Last Name</label>
                                <input value={form.lastName}  onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}  placeholder="Last name" />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Email address" />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone number" />
                        </div>
                        <div className="form-group">
                            <label>Address</label>
                            <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address" />
                        </div>
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : 'Save changes'}
                        </button>
                    </form>
                </div>
            </div>

            {/* Change password */}
            <div className="card">
                <div className="card-header"><span className="card-title">Change Password</span></div>
                <div className="card-body">
                    {pwMsg   && <div className="success-banner">{pwMsg}</div>}
                    {pwError && <div className="error-banner">{pwError}</div>}
                    <form onSubmit={handleChangePw}>
                        <div className="form-group">
                            <label>Current Password</label>
                            <input type="password" placeholder="••••••••"
                                value={pwForm.currentPassword}
                                onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label>New Password</label>
                            <input type="password" placeholder="Min 8 characters"
                                value={pwForm.newPassword}
                                onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label>Confirm New Password</label>
                            <input type="password" placeholder="••••••••"
                                value={pwForm.confirmPassword}
                                onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))} />
                        </div>
                        <button type="submit" className="btn-primary">Update password</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
