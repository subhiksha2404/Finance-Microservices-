import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountRequestService from '../../api/accountRequestService';
import NotificationService from '../../api/notificationService';
import LockedNavbar from '../../components/layout/LockedNavbar';
import { useAuth } from '../../context/AuthContext';

// Must match AccountType enum in backend exactly
const TYPES = ['SAVINGS', 'CHECKING', 'CURRENT', 'CREDIT', 'INVESTMENT', 'BUSINESS'];
const DESC  = {
    SAVINGS:    'Ideal for saving money with interest benefits.',
    CHECKING:   'Everyday transactions with easy access to funds.',
    CURRENT:    'For businesses and high-volume transactions.',
    CREDIT:     'Access credit with a revolving balance.',
    INVESTMENT: 'Grow your wealth through investment options.',
    BUSINESS:   'Designed for business banking needs.',
};

const CreateAccountPage = () => {
    const { user } = useAuth();
    const navigate  = useNavigate();
    const fileRef   = useRef();

    const [accountType,   setAccountType]   = useState('SAVINGS');
    const [purpose,       setPurpose]       = useState('');
    const [docPreview,    setDocPreview]    = useState(null);
    const [showDocView,   setShowDocView]   = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [submitting,    setSubmitting]    = useState(false);
    const [error,         setError]         = useState('');

    const handleFile = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => setDocPreview({
            name: f.name,
            size: (f.size / 1024).toFixed(1) + ' KB',
            url: reader.result,
        });
        reader.readAsDataURL(f);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!termsAccepted) { setError('Please accept the Terms and Conditions.'); return; }
        setSubmitting(true); setError('');
        try {
            await AccountRequestService.submitRequest({
                userId: user?.id,
                accountType,
                accountPurpose: purpose,
                initialDeposit: 0,
                documentPath: docPreview?.url || null,
                documentName: docPreview?.name || null,
            });
            // Notify the user their request was submitted
            try {
                await NotificationService.createNotification({
                    userId: user?.id,
                    title: 'Account Request Submitted',
                    message: `Your ${accountType} account request has been submitted and is under review.`,
                    type: 'ACCOUNT',
                });
            } catch (_) { /* non-critical */ }
            navigate('/account-request-status');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit request. Please try again.');
        } finally { setSubmitting(false); }
    };

    return (
        <div className="app-shell">
            <LockedNavbar />
            <div className="page-body" style={{ maxWidth: 640, margin: '0 auto' }}>
                <h1 className="page-title" style={{ marginBottom: 4 }}>Create New Account</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: 24 }}>
                    Choose the type of account you want to create
                </p>

                {error && <div className="error-banner">{error}</div>}

                <div className="card">
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>

                            {/* Account Type */}
                            <div className="form-group">
                                <label>Account Type <span className="req">*</span></label>
                                <select value={accountType} onChange={e => setAccountType(e.target.value)}>
                                    {TYPES.map(t => (
                                        <option key={t} value={t}>
                                            {t.charAt(0) + t.slice(1).toLowerCase()} Account
                                        </option>
                                    ))}
                                </select>
                                <div style={{ marginTop: 6, padding: '8px 12px', background: '#eff6ff', borderRadius: 6, fontSize: '0.82rem', color: '#1d4ed8' }}>
                                    <strong>{accountType} Account:</strong> {DESC[accountType]}
                                </div>
                            </div>

                            {/* Purpose */}
                            <div className="form-group">
                                <label>Account Purpose{' '}
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span>
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="e.g. Personal savings, Business operations, Emergency fund..."
                                    value={purpose}
                                    onChange={e => setPurpose(e.target.value)}
                                    maxLength={500}
                                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6, fontFamily: 'var(--font)', fontSize: '0.85rem', resize: 'vertical' }}
                                />
                                <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                    {purpose.length}/500
                                </div>
                            </div>

                            {/* Supporting Document */}
                            <div className="form-group">
                                <label>Supporting Document{' '}
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(Optional but Recommended)</span>
                                </label>
                                {!docPreview ? (
                                    <div
                                        style={{ border: '2px dashed var(--border)', borderRadius: 8, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', background: '#fafafa' }}
                                        onClick={() => fileRef.current?.click()}
                                        onDragOver={e => e.preventDefault()}
                                        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile({ target: { files: [f] } }); }}
                                    >
                                        <div style={{ fontSize: '2rem', marginBottom: 8 }}>📁</div>
                                        <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 4 }}>
                                            Click to upload or drag and drop
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                                            PNG, JPG, PDF up to 10MB
                                        </div>
                                        <button type="button" className="btn btn-secondary btn-sm"
                                            onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}>
                                            Choose File
                                        </button>
                                    </div>
                                ) : (
                                    <div style={{ border: '2px solid var(--primary)', borderRadius: 8, padding: 12, background: '#eff6ff' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span>📄</span>
                                                <div>
                                                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{docPreview.name}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{docPreview.size}</div>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <button type="button" className="btn btn-secondary btn-sm"
                                                    onClick={() => setShowDocView(v => !v)}>
                                                    {showDocView ? '🙈 Hide' : '👁 View'}
                                                </button>
                                                <button type="button" className="btn btn-danger btn-sm"
                                                    onClick={() => { setDocPreview(null); setShowDocView(false); }}>🗑 Remove</button>
                                            </div>
                                        </div>
                                        {showDocView && docPreview.url && /\.(png|jpg|jpeg|gif)$/i.test(docPreview.name) && (
                                            <img src={docPreview.url} alt="preview"
                                                style={{ maxHeight: 200, borderRadius: 6, display: 'block', margin: '12px auto 0', border: '1px solid var(--border)' }} />
                                        )}
                                        {showDocView && docPreview.url && /\.pdf$/i.test(docPreview.name) && (
                                            <iframe src={docPreview.url} title="PDF preview"
                                                style={{ width: '100%', height: 240, borderRadius: 6, marginTop: 12, border: '1px solid var(--border)' }} />
                                        )}
                                    </div>
                                )}
                                <input type="file" ref={fileRef} style={{ display: 'none' }}
                                    accept=".png,.jpg,.jpeg,.pdf" onChange={handleFile} />
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                                    Upload a supporting document (ID proof, address proof, etc.) to expedite the approval process
                                </p>
                            </div>

                            {/* Terms */}
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 24 }}>
                                <input
                                    type="checkbox" id="terms"
                                    checked={termsAccepted}
                                    onChange={e => setTermsAccepted(e.target.checked)}
                                    style={{ marginTop: 2, cursor: 'pointer' }}
                                />
                                <label htmlFor="terms" style={{ fontSize: '0.82rem', cursor: 'pointer' }}>
                                    I accept the{' '}
                                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms and Conditions</span>
                                    {' '}and{' '}
                                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy Policy</span>
                                    {' '}<span className="req">*</span>
                                </label>
                            </div>

                            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                                <button type="button" className="btn btn-secondary"
                                    onClick={() => navigate('/account-request-status')}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary" disabled={submitting}>
                                    {submitting ? 'Submitting...' : 'Create Account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreateAccountPage;