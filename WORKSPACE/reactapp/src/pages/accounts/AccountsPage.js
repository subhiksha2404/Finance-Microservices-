import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

const TYPES = ['SAVINGS', 'CHECKING', 'CURRENT', 'CREDIT', 'INVESTMENT', 'BUSINESS'];
const DESC  = {
    SAVINGS:'Ideal for saving money with interest benefits.',
    CHECKING:'Everyday transactions with easy access to funds.',
    CURRENT:'For businesses and high-volume transactions.',
    CREDIT:'Access credit with a revolving balance.',
    INVESTMENT:'Grow your wealth through investment options.',
    BUSINESS:'Designed for business banking needs.',
};

const AccountsPage = () => {
    const { user, isAdmin, isManager, isAccountHolder } = useAuth();
    const navigate = useNavigate();

    const [loading,    setLoading]    = useState(true);
    const [accounts,   setAccounts]   = useState([]);
    const [selected,   setSelected]   = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [showUpdate, setShowUpdate] = useState(false);
    const [updateForm, setUpdateForm] = useState({ accountType: 'SAVINGS', status: 'ACTIVE' });
    const [updating,   setUpdating]   = useState(false);
    const [pinModal,   setPinModal]   = useState(null);
    const [pin,        setPin]        = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [error,      setError]      = useState('');
    const [success,    setSuccess]    = useState('');
    const [newType,    setNewType]    = useState('SAVINGS');
    const [purpose,    setPurpose]    = useState('');
    const [targetUserId, setTargetUserId] = useState('');
    const [initialDeposit, setInitialDeposit] = useState('0');
    const [currency,   setCurrency]   = useState('INR');
    const [allUsers,   setAllUsers]   = useState([]);
    const [docPreview, setDocPreview] = useState(null);
    const [terms,      setTerms]      = useState(false);
    const [creating,   setCreating]   = useState(false);
    const [generatedPin, setGeneratedPin] = useState('');

    useEffect(() => { fetchAccounts(); fetchAllUsers(); }, [user]);

    const fetchAllUsers = async () => {
        if (isAdmin || isManager) {
            try {
                const { default: UserService } = await import('../../api/userService');
                const res = await UserService.getAllUsers();
                setAllUsers(res.data || []);
            } catch {}
        }
    };

    const fetchAccounts = async () => {
        setLoading(true);
        try {
            const res = isAccountHolder
                ? await AccountService.getAccountsByUser(user?.id)
                : await AccountService.getAllAccounts();
            const accs = res.data || [];
            setAccounts(accs);
            // Auto-select first account
            if (accs.length > 0 && !selected) setSelected(accs[0]);
        } catch { setError('Failed to load accounts'); }
        finally { setLoading(false); }
    };



    const resetCreate = () => { setNewType('SAVINGS'); setPurpose(''); setDocPreview(null); setTerms(false); setTargetUserId(''); setInitialDeposit('0'); setCurrency('INR'); };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (isAccountHolder && !terms) { setError('Please accept the Terms and Conditions.'); return; }
        setCreating(true); setError('');
        try {
             if (isAccountHolder) {
                 const { default: AccountRequestService } = await import('../../api/accountRequestService');
                 await AccountRequestService.submitRequest({ userId:user?.id, accountType:newType, accountPurpose:purpose, initialDeposit:0 });
                 setSuccess('Account request submitted! Awaiting admin approval.');
             } else {
                 const createPayload = {
                     accountType: newType,
                     userId: targetUserId || user?.id,
                     initialDeposit: parseFloat(initialDeposit) || 0,
                     currency: currency || 'INR',
                     accountPurpose: purpose,
                 };
                 await AccountService.createAccount(createPayload);
                 setSuccess('Account created successfully!');
                 fetchAccounts();
             }
            setShowCreate(false); resetCreate();
        } catch (err) { setError(err.response?.data?.message || 'Failed to create account'); }
        finally { setCreating(false); }
    };

    const openUpdate = () => {
        if (!selected) return;
        setUpdateForm({ accountType: selected.accountType || 'SAVINGS', status: selected.status || 'ACTIVE' });
        setError('');
        setShowUpdate(true);
    };

    const handleUpdate = async (e) => {
        e.preventDefault(); setError(''); setUpdating(true);
        try {
            await AccountService.updateAccount(selected.accountId || selected.id, updateForm);
            setSuccess('Account updated successfully!');
            setShowUpdate(false);
            fetchAccounts();
        } catch (err) { setError(err.response?.data?.message || 'Update failed'); }
        finally { setUpdating(false); }
    };

    const handleGeneratePin = async () => {
        setError(''); setGeneratedPin('');
        try {
            const res = await AccountService.generatePin(selected.accountId || selected.id);
            const plain = res.data?.pin || '';
            setGeneratedPin(plain);
            setSuccess('PIN generated! Save it safely.');
            fetchAccounts(); // refresh pinGenerated flag
        } catch (err) { setError(err.response?.data?.message || 'Failed to generate PIN'); }
    };

    const handleSetPin = async (e) => {
        e.preventDefault(); setError('');
        if (!pin.match(/^\d{4,6}$/)) { setError('PIN must be 4–6 digits'); return; }
        if (pin !== confirmPin) { setError('PINs do not match'); return; }
        try {
            await AccountService.setPin(selected.accountId || selected.id, { pin });
            setSuccess('PIN set successfully!'); setPinModal(null); setPin(''); setConfirmPin('');
            fetchAccounts();
        } catch (err) { setError(err.response?.data?.message || 'Failed to set PIN'); }
    };

    const handleResetPin = async () => {
        try {
            await AccountService.resetPin(selected.accountId || selected.id);
            setSuccess('PIN reset successfully!'); setPinModal(null); fetchAccounts();
        } catch (err) { setError(err.response?.data?.message || 'Failed to reset PIN'); }
    };

    if (loading) return <LoadingSpinner full />;

    // Check if selected account needs PIN setup (for account holders)
    const needsPinSetup = isAccountHolder && selected && !selected.pinGenerated;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">{isAccountHolder ? 'My Accounts' : 'Accounts'}</h1>
                {isAccountHolder && (
                    <button className="btn-primary" onClick={() => { setError(''); setShowCreate(true); }}>
                        + Request Account
                    </button>
                )}
                {(isAdmin || isManager) && (
                    <button className="btn-primary" onClick={() => { setError(''); setShowCreate(true); }}>
                        + Create Account
                    </button>
                )}
            </div>

            {error   && <div className="error-banner"   style={{ cursor:'pointer' }} onClick={() => setError('')}>{error}</div>}
            {success && <div className="success-banner" style={{ cursor:'pointer' }} onClick={() => setSuccess('')}>{success}</div>}

            {/* PIN setup prompt banner for account holders */}
            {needsPinSetup && (
                <div style={{ background: '#fffbeb', border: '1px solid #f59e0b', borderRadius: 8, padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: '1.4rem' }}>🔐</span>
                        <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#92400e' }}>PIN Setup Required</div>
                            <div style={{ fontSize: '0.82rem', color: '#b45309' }}>
                                You need to set up a PIN before making transactions.
                            </div>
                        </div>
                    </div>
                    <button className="btn btn-sm btn-primary" onClick={() => { setError(''); setPinModal('generate'); }}>
                        Set Up PIN Now
                    </button>
                </div>
            )}

            <div className="accounts-layout">
                {/* LEFT */}
                <div className="accounts-table-card">
                    <h2>{isAccountHolder ? 'My Accounts' : 'All Accounts'}</h2>
                    {accounts.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🏦</div>
                            <p>No accounts yet</p>
                            <button className="btn-primary" style={{ marginTop:12 }} onClick={() => setShowCreate(true)}>
                                + Create your first account
                            </button>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr><th>Account #</th><th>Type</th><th>Balance</th><th>Status</th><th>PIN</th></tr>
                            </thead>
                            <tbody>
                                {accounts.map(acc => (
                                    <tr key={acc.accountId||acc.id}
                                        className={selected?.accountId===acc.accountId ? 'selected' : ''}
                                        onClick={() => setSelected(acc)} style={{ cursor:'pointer' }}>
                                        <td style={{ fontFamily:'monospace', fontSize:'0.78rem' }}>{acc.accountNumber}</td>
                                        <td>{acc.accountType}</td>
                                        <td>₹{(acc.balance||0).toFixed(2)}</td>
                                        <td><span className={`badge badge-${(acc.status||'active').toLowerCase()}`}>{acc.status||'ACTIVE'}</span></td>
                                        <td>
                                            {acc.pinGenerated
                                                ? <span className="badge badge-completed">✓ Set</span>
                                                : <span className="badge badge-pending">Not Set</span>
                                            }
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* RIGHT */}
                <div className="account-detail-card">
                    <h2>Account Details</h2>
                    {selected ? (
                        <div style={{ padding:'16px 18px' }}>
                            {[
                                ['Account Number', selected.accountNumber],
                                ['Account Type',   selected.accountType],
                                ['Balance',        `₹${(selected.balance||0).toFixed(2)}`],
                                ['Status',         selected.status||'ACTIVE'],
                                ['PIN Status',     selected.pinGenerated ? '✓ Configured' : '⚠ Not set'],
                            ].map(([label, val]) => (
                                <div key={label} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.85rem', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                                    <span style={{ color:'var(--text-muted)' }}>{label}</span>
                                    <span style={{ fontWeight:600 }}>{val}</span>
                                </div>
                            ))}

                            {/* Admin + Manager: Update Account / Change Status */}
                            {(isAdmin || isManager) && (
                                <>
                                    <p style={{ fontSize:'0.82rem', fontWeight:700, margin:'16px 0 10px', color:'var(--text-muted)' }}>Account Actions</p>
                                    <button className="btn btn-primary btn-sm" style={{ width:'100%' }} onClick={openUpdate}>
                                        ✏️ Update Account
                                    </button>
                                </>
                            )}

                            <p style={{ fontSize:'0.82rem', fontWeight:700, margin:'16px 0 10px', color:'var(--text-muted)' }}>PIN Management</p>
                            <div className="pin-actions">
                                {!selected.pinGenerated ? (
                                    <>
                                        <button className="btn btn-primary btn-sm" onClick={() => { setError(''); setPinModal('generate'); }}>
                                            🔑 Auto-Generate PIN
                                        </button>
                                        <button className="btn btn-secondary btn-sm" onClick={() => { setError(''); setPinModal('set'); }}>
                                            ✏️ Set My Own PIN
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button className="btn btn-secondary btn-sm" onClick={() => { setError(''); setPinModal('set'); }}>
                                            🔒 Change PIN
                                        </button>
                                        <button className="btn btn-danger btn-sm" onClick={() => { setError(''); setPinModal('reset'); }}>
                                            🔄 Reset PIN
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="empty-state-icon">📋</div>
                            <p>Pick an account from the table to view details</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Create Account Modal */}
            <Modal open={showCreate} title="Create New Account" onClose={() => { setShowCreate(false); resetCreate(); setError(''); }}>
                <p style={{ color:'var(--text-muted)', fontSize:'0.82rem', marginBottom:18 }}>Choose the type of account you want to create</p>
                <form onSubmit={handleCreate}>
                    {error && <div className="error-banner">{error}</div>}
                    {/* Manager/Admin: User selection */}
                    {(isAdmin || isManager) && (
                        <div className="form-group">
                            <label>User <span className="req">*</span></label>
                            <select value={targetUserId} onChange={e => setTargetUserId(e.target.value)} required>
                                <option value="">— Select a user —</option>
                                {allUsers.filter(u => u.role === 'ACCOUNT_HOLDER').map(u => (
                                    <option key={u.id} value={u.id}>
                                        {u.firstName} {u.lastName} (@{u.username}) — {u.email}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div className="form-group">
                        <label>Account Type <span className="req">*</span></label>
                        <select value={newType} onChange={e => setNewType(e.target.value)}>
                            {TYPES.map(t => <option key={t} value={t}>{t.charAt(0)+t.slice(1).toLowerCase()} Account</option>)}
                        </select>
                        <div style={{ marginTop:6, padding:'8px 12px', background:'#eff6ff', borderRadius:6, fontSize:'0.82rem', color:'#1d4ed8' }}>
                            <strong>{newType}:</strong> {DESC[newType]}
                        </div>
                    </div>
                    {/* Manager/Admin: Initial deposit and currency */}
                    {(isAdmin || isManager) && (
                        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                            <div className="form-group">
                                <label>Initial Deposit (₹)</label>
                                <input type="number" placeholder="0.00" step="0.01" min="0" value={initialDeposit}
                                    onChange={e => setInitialDeposit(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Currency</label>
                                <select value={currency} onChange={e => setCurrency(e.target.value)}>
                                    {['INR','USD','EUR','GBP','JPY'].map(c => <option key={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>
                    )}
                    {/* Purpose — Account Holder and Manager/Admin */}
                    {isAccountHolder && (
                        <div className="form-group">
                            <label>Account Purpose</label>
                            <textarea rows={3} placeholder="e.g. Personal savings..." value={purpose}
                                onChange={e => setPurpose(e.target.value)} maxLength={500}
                                style={{ width:'100%', padding:'8px 12px', border:'1px solid var(--border)', borderRadius:6, fontFamily:'var(--font)', fontSize:'0.85rem', resize:'vertical' }} />
                        </div>
                    )}
                    {(isAdmin || isManager) && (
                        <div className="form-group">
                            <label>Account Purpose</label>
                            <input type="text" placeholder="Purpose of this account" value={purpose}
                                onChange={e => setPurpose(e.target.value)} maxLength={200} />
                        </div>
                    )}
                    {isAccountHolder && (
                        <div style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:20 }}>
                            <input type="checkbox" id="terms2" checked={terms} onChange={e => setTerms(e.target.checked)} style={{ marginTop:2 }} />
                            <label htmlFor="terms2" style={{ fontSize:'0.82rem', cursor:'pointer' }}>
                                I accept the <span style={{ color:'var(--primary)', fontWeight:600 }}>Terms and Conditions</span> and{' '}
                                <span style={{ color:'var(--primary)', fontWeight:600 }}>Privacy Policy</span> <span className="req">*</span>
                            </label>
                        </div>
                    )}
                    <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => { setShowCreate(false); resetCreate(); }}>Cancel</button>
                        <button type="submit" className="btn-primary" disabled={creating}>{creating ? 'Submitting...' : 'Create Account'}</button>
                    </div>
                </form>
            </Modal>

            {/* PIN: Generate */}
            <Modal open={pinModal==='generate'} title="PIN Generation" onClose={() => { setPinModal(null); setGeneratedPin(''); }}>
                <p style={{ color:'var(--text-muted)', fontSize:'0.82rem', marginBottom:16 }}>Choose an option:</p>
                {error   && <div className="error-banner">{error}</div>}
                {success && (
                    <div className="success-banner">
                        {success}
                        {generatedPin && (
                            <div style={{ marginTop:10, padding:'10px 14px', background:'#065f46', color:'#fff', borderRadius:8, fontSize:'1.4rem', fontWeight:800, letterSpacing:'0.3em', textAlign:'center' }}>
                                {generatedPin}
                            </div>
                        )}
                        {generatedPin && <div style={{ marginTop:6, fontSize:'0.78rem' }}>⚠️ Save this PIN — it will not be shown again.</div>}
                    </div>
                )}
                {!success && <>
                    <div className="card" style={{ marginBottom:12, padding:'14px 16px' }}>
                        <h4 style={{ color:'var(--primary)', marginBottom:6 }}>Auto-Generate PIN</h4>
                        <p style={{ fontSize:'0.82rem', color:'var(--text-muted)', marginBottom:10 }}>We'll generate a secure 4-digit PIN for you.</p>
                        <button className="btn-primary" style={{ width:'100%', justifyContent:'center' }} onClick={handleGeneratePin}>Generate PIN</button>
                    </div>
                    <div style={{ textAlign:'center', color:'var(--text-muted)', fontSize:'0.82rem', margin:'10px 0' }}>— OR —</div>
                    <div className="card" style={{ padding:'14px 16px' }}>
                        <h4 style={{ color:'var(--primary)', marginBottom:6 }}>Set Your Own PIN</h4>
                        <p style={{ fontSize:'0.82rem', color:'var(--text-muted)', marginBottom:10 }}>Create your own 4–6 digit PIN</p>
                        <form onSubmit={handleSetPin}>
                            <div className="form-group">
                                <input type="password" placeholder="Enter PIN (4-6 digits)" value={pin} onChange={e => setPin(e.target.value)} maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} />
                            </div>
                            <div className="form-group">
                                <input type="password" placeholder="Confirm PIN" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} />
                            </div>
                            <button type="submit" className="btn btn-secondary" style={{ width:'100%', justifyContent:'center' }}>Set PIN</button>
                        </form>
                    </div>
                </>}
                <div style={{ display:'flex', justifyContent:'flex-end', marginTop:16 }}>
                    <button className="btn btn-secondary" onClick={() => { setPinModal(null); setGeneratedPin(''); setSuccess(''); }}>Close</button>
                </div>
            </Modal>

            {/* PIN: Set/Change */}
            <Modal open={pinModal==='set'} title={selected?.pinGenerated ? 'Change PIN' : 'Set Your Own PIN'} onClose={() => setPinModal(null)}>
                <form onSubmit={handleSetPin}>
                    {error && <div className="error-banner">{error}</div>}
                    <div className="form-group">
                        <label>Enter new PIN (4–6 digits)</label>
                        <input type="password" placeholder="Enter PIN" value={pin} onChange={e => setPin(e.target.value)} maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} />
                    </div>
                    <div className="form-group">
                        <label>Confirm PIN</label>
                        <input type="password" placeholder="Confirm PIN" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} />
                    </div>
                    <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setPinModal(null)}>Cancel</button>
                        <button type="submit" className="btn-primary">Set PIN</button>
                    </div>
                </form>
            </Modal>

            {/* PIN: Reset */}
            <Modal open={pinModal==='reset'} title="Reset PIN" onClose={() => setPinModal(null)}>
                <p style={{ fontSize:'0.85rem', marginBottom:16 }}>
                    This will clear the PIN for <strong>{selected?.accountNumber}</strong>. You'll need to set a new one.
                </p>
                <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                    <button className="btn btn-secondary" onClick={() => setPinModal(null)}>Cancel</button>
                    <button className="btn btn-danger" onClick={handleResetPin}>Reset PIN</button>
                </div>
            </Modal>

            {/* Update Account Modal — Admin only */}
            <Modal open={showUpdate} title="Update Account" onClose={() => { setShowUpdate(false); setError(''); }}>
                <form onSubmit={handleUpdate}>
                    {error && <div className="error-banner">{error}</div>}
                    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                        <strong>Account #{selected?.accountNumber}</strong> · {selected?.accountType}
                    </div>
                    <div className="form-group">
                        <label>Account Type <span className="req">*</span></label>
                        <select value={updateForm.accountType} onChange={e => setUpdateForm(f => ({ ...f, accountType: e.target.value }))}>
                            {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()} Account</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Status <span className="req">*</span></label>
                        <select value={updateForm.status} onChange={e => setUpdateForm(f => ({ ...f, status: e.target.value }))}>
                            {['ACTIVE', 'INACTIVE', 'SUSPENDED', 'CLOSED'].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setShowUpdate(false)}>Cancel</button>
                        <button type="submit" className="btn-primary" disabled={updating}>{updating ? 'Saving...' : 'Save Changes'}</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default AccountsPage;