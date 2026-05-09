import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountRequestService from '../../api/accountRequestService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import LockedNavbar from '../../components/layout/LockedNavbar';
import { useAuth } from '../../context/AuthContext';

const AccountRequestStatusPage = () => {
    const { user } = useAuth();
    const navigate  = useNavigate();
    const [requests, setRequests] = useState([]);
    const [loading,  setLoading]  = useState(true);

    useEffect(() => {
        if (!user?.id) return;
        AccountRequestService.getMyRequests(user.id)
            .then(res => setRequests(res.data || []))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [user]);

    if (loading) return <><LockedNavbar /><LoadingSpinner full /></>;

    const latest = [...requests].sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt))[0];

    return (
        <div className="app-shell">
            <LockedNavbar />
            <div className="page-body" style={{ maxWidth: 640, margin: '0 auto' }}>

                {!latest ? (
                    <div className="card" style={{ textAlign: 'center', padding: '52px 32px' }}>
                        <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>🏦</div>
                        <h2 style={{ marginBottom: 10 }}>Welcome to FinanceHub!</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: 28, lineHeight: 1.6 }}>
                            You don't have a bank account yet. Create one to get started.<br />
                            Only <strong>Support</strong> is accessible until your account is approved.
                        </p>
                        <button className="btn-primary" style={{ padding: '10px 32px', fontSize: '0.95rem' }}
                            onClick={() => navigate('/create-account')}>
                            + Create New Account
                        </button>
                    </div>
                ) : (
                    <div>
                        <h1 className="page-title" style={{ marginBottom: 20 }}>Account Request Status</h1>

                        <div className="card" style={{ textAlign: 'center', padding: '32px 24px', marginBottom: 20 }}>
                            {latest.status === 'PENDING' && <>
                                <div style={{ fontSize: '3rem', marginBottom: 12 }}>⏳</div>
                                <h2 style={{ color: '#92400e' }}>Request Under Review</h2>
                                <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.875rem' }}>
                                    Your account creation request is being reviewed by our team.
                                </p>
                            </>}
                            {latest.status === 'APPROVED' && <>
                                <div style={{ fontSize: '3rem', marginBottom: 12 }}>✅</div>
                                <h2 style={{ color: '#065f46' }}>Account Approved!</h2>
                                <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.875rem' }}>
                                    Your account has been created. Next, set up your PIN to secure it.
                                </p>
                                <button className="btn-primary" style={{ marginTop: 20, padding: '10px 28px' }}
                                    onClick={() => navigate('/setup-pin')}>
                                    Set Up PIN →
                                </button>
                            </>}
                            {latest.status === 'REJECTED' && <>
                                <div style={{ fontSize: '3rem', marginBottom: 12 }}>❌</div>
                                <h2 style={{ color: '#991b1b' }}>Request Rejected</h2>
                                <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.875rem' }}>
                                    {latest.reviewNotes || 'Your request was not approved. Please contact support.'}
                                </p>
                                <button className="btn-primary" style={{ marginTop: 20 }}
                                    onClick={() => navigate('/create-account')}>
                                    Submit New Request
                                </button>
                            </>}
                        </div>

                        <div className="card">
                            <div className="card-header">
                                <span className="card-title">Request #{latest.requestId}</span>
                                <span className={`badge ${latest.status === 'APPROVED' ? 'badge-completed' : latest.status === 'REJECTED' ? 'badge-failed' : 'badge-pending'}`}>
                                    ⏱ {latest.status}
                                </span>
                            </div>
                            <div className="card-body">
                                {[
                                    ['Account Type', latest.accountType],
                                    ['Purpose',      latest.accountPurpose || '—'],
                                    ['Submitted',    latest.createdAt ? new Date(latest.createdAt).toLocaleString() : '—'],
                                    ['Document',     (latest.documentName || latest.documentPath) ? `📎 ${latest.documentName || (latest.documentPath && latest.documentPath.split('/').pop())}` : '—'],
                                ].map(([label, val]) => (
                                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '0.875rem' }}>
                                        <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                                        <span style={{ fontWeight: 600 }}>{val}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {latest.status === 'PENDING' && (
                            <div style={{ marginTop: 16, padding: '14px 18px', background: '#fef3c7', borderRadius: 8, fontSize: '0.82rem', color: '#92400e' }}>
                                🔔 You will receive a notification once your request is reviewed.<br />
                                📋 Check your notifications for updates.
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AccountRequestStatusPage;