import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import LockedNavbar from '../../components/layout/LockedNavbar';
import { useAuth } from '../../context/AuthContext';

const SetUpPinPage = () => {
    const { user } = useAuth();
    const navigate  = useNavigate();

    const [account,      setAccount]      = useState(null);
    const [loading,      setLoading]      = useState(true);
    const [submitting,   setSubmitting]   = useState(false);
    const [error,        setError]        = useState('');
    const [success,      setSuccess]      = useState('');
    const [pin,          setPin]          = useState('');
    const [confirmPin,   setConfirmPin]   = useState('');
    const [generatedPin, setGeneratedPin] = useState('');
    const [mode,         setMode]         = useState('choose'); // 'choose' | 'generate' | 'manual' | 'done'

    useEffect(() => {
        if (!user?.id) return;
        AccountService.getAccountsByUser(user.id)
            .then(res => {
                const accs = res.data || [];
                if (accs.length > 0) setAccount(accs[0]);
                else setError('No account found. Please create an account first.');
            })
            .catch(() => setError('Failed to load accounts.'))
            .finally(() => setLoading(false));
    }, [user]);

    const handleAutoGenerate = async () => {
        setError(''); setSubmitting(true);
        try {
            const res = await AccountService.generatePin(account.accountId || account.id);
            const plain = res.data?.pin || '';
            setGeneratedPin(plain);
            setMode('done');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to generate PIN. Please set manually.');
            setMode('manual');
        } finally { setSubmitting(false); }
    };

    const handleSetPin = async (e) => {
        e.preventDefault(); setError('');
        if (!pin.match(/^\d{4,6}$/)) { setError('PIN must be 4–6 digits'); return; }
        if (pin !== confirmPin)       { setError('PINs do not match');       return; }
        setSubmitting(true);
        try {
            await AccountService.setPin(account.accountId || account.id, { pin });
            setSuccess('PIN set successfully!');
            setMode('done');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to set PIN');
        } finally { setSubmitting(false); }
    };

    if (loading) return <><LockedNavbar /><LoadingSpinner full /></>;

    return (
        <div className="app-shell">
            <LockedNavbar />
            <div className="page-body" style={{ maxWidth: 580, margin: '0 auto' }}>

                <h1 className="page-title" style={{ marginBottom: 20 }}>Set Up Your PIN</h1>

                {error   && <div className="error-banner"   onClick={() => setError('')}   style={{ cursor:'pointer' }}>{error}</div>}
                {success && <div className="success-banner" onClick={() => setSuccess('')} style={{ cursor:'pointer' }}>{success}</div>}

                <div className="card">
                    <div className="card-body">

                        {/* Account display */}
                        <div className="form-group">
                            <label>Account</label>
                            <input type="text" disabled
                                value={account ? `${account.accountType} — ${account.accountNumber}` : ''}
                                style={{ background:'#f9fafb', color:'var(--text-muted)' }} />
                        </div>

                        {/* STEP 1: Choose method */}
                        {mode === 'choose' && (
                            <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:8 }}>
                                <p style={{ fontSize:'0.85rem', color:'var(--text-muted)', marginBottom:4 }}>
                                    Choose how you want to set up your PIN:
                                </p>

                                {/* Auto-generate card */}
                                <div style={{ border:'1px solid var(--border)', borderRadius:10, padding:'16px 18px', cursor:'pointer', transition:'box-shadow .2s' }}
                                    onClick={handleAutoGenerate}>
                                    <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                                        <span style={{ fontSize:'1.6rem' }}>🔑</span>
                                        <div>
                                            <div style={{ fontWeight:700, fontSize:'0.95rem' }}>Auto-Generate PIN</div>
                                            <div style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                                                We generate a secure 4-digit PIN for you
                                            </div>
                                        </div>
                                        <span style={{ marginLeft:'auto', color:'var(--primary)', fontSize:'1.2rem' }}>→</span>
                                    </div>
                                </div>

                                {/* Set manually card */}
                                <div style={{ border:'1px solid var(--border)', borderRadius:10, padding:'16px 18px', cursor:'pointer' }}
                                    onClick={() => setMode('manual')}>
                                    <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                                        <span style={{ fontSize:'1.6rem' }}>✏️</span>
                                        <div>
                                            <div style={{ fontWeight:700, fontSize:'0.95rem' }}>Set My Own PIN</div>
                                            <div style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                                                Create your own 4–6 digit PIN
                                            </div>
                                        </div>
                                        <span style={{ marginLeft:'auto', color:'var(--primary)', fontSize:'1.2rem' }}>→</span>
                                    </div>
                                </div>

                                <div style={{ display:'flex', gap:10, marginTop:8 }}>
                                    <button type="button" className="btn btn-secondary"
                                        style={{ flex:1 }} onClick={() => navigate('/account-request-status')}>
                                        ← Back
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 2a: Auto-generate loading */}
                        {mode === 'choose' && submitting && (
                            <div style={{ textAlign:'center', padding:20 }}>
                                <LoadingSpinner />
                                <p style={{ marginTop:8, color:'var(--text-muted)' }}>Generating your PIN…</p>
                            </div>
                        )}

                        {/* STEP 2b: Manual entry */}
                        {mode === 'manual' && (
                            <form onSubmit={handleSetPin} style={{ marginTop:8 }}>
                                <div className="form-group">
                                    <label>New PIN <span className="req">*</span></label>
                                    <input type="password" placeholder="Enter PIN (4-6 digits)"
                                        value={pin} onChange={e => setPin(e.target.value)}
                                        maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} required />
                                    <span style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>4–6 digits</span>
                                </div>
                                <div className="form-group">
                                    <label>Confirm PIN <span className="req">*</span></label>
                                    <input type="password" placeholder="Confirm PIN"
                                        value={confirmPin} onChange={e => setConfirmPin(e.target.value)}
                                        maxLength={6} style={{ textAlign:'center', letterSpacing:'0.3em' }} required />
                                </div>
                                <div style={{ display:'flex', gap:10, marginTop:16 }}>
                                    <button type="button" className="btn btn-secondary"
                                        style={{ flex:1 }} onClick={() => setMode('choose')}>
                                        ← Back
                                    </button>
                                    <button type="submit" className="btn-primary"
                                        style={{ flex:2, textAlign:'center' }} disabled={submitting}>
                                        {submitting ? 'Saving…' : 'Set PIN →'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* STEP 3: Done */}
                        {mode === 'done' && (
                            <div style={{ marginTop:16 }}>
                                {generatedPin && (
                                    <div className="success-banner" style={{ textAlign:'center' }}>
                                        <div style={{ fontWeight:700, marginBottom:8 }}>✅ PIN Generated!</div>
                                        <div style={{ fontSize:'2rem', fontWeight:800, letterSpacing:'0.4em',
                                            background:'#065f46', color:'#fff', padding:'12px 20px',
                                            borderRadius:8, display:'inline-block', margin:'8px 0' }}>
                                            {generatedPin}
                                        </div>
                                        <div style={{ fontSize:'0.78rem', marginTop:6, color:'#065f46', fontWeight:600 }}>
                                            ⚠️ Save this PIN — it will not be shown again.
                                        </div>
                                    </div>
                                )}
                                {!generatedPin && (
                                    <div className="success-banner">✅ PIN set successfully!</div>
                                )}
                                <button className="btn-primary" style={{ width:'100%', marginTop:16, textAlign:'center' }}
                                    onClick={() => navigate('/initial-payment')}>
                                    Continue to Initial Deposit →
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ marginTop:20, padding:'12px 16px', background:'var(--bg)', borderRadius:8, fontSize:'0.78rem' }}>
                    <strong>💡 Tips for a secure PIN:</strong>
                    <ul style={{ margin:'6px 0 0 18px', color:'var(--text-muted)', paddingLeft:0 }}>
                        <li>Use 4–6 digits (avoid obvious numbers like 1234 or your birth year)</li>
                        <li>Do not share your PIN with anyone</li>
                        <li>Change PIN periodically for security</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default SetUpPinPage;