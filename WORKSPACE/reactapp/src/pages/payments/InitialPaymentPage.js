import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import PaymentService from '../../api/paymentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import LockedNavbar from '../../components/layout/LockedNavbar';
import { useAuth } from '../../context/AuthContext';

const METHODS = ['CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'UPI', 'WALLET'];

const InitialPaymentPage = () => {
    const { user } = useAuth();
    const navigate  = useNavigate();

    const [account,    setAccount]    = useState(null);
    const [loading,    setLoading]    = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error,      setError]      = useState('');
    const [form, setForm] = useState({
        amount: '', paymentMethod: 'CREDIT_CARD',
        cardNumber: '', cardCvv: '',
        description: 'Initial Deposit',
    });

    useEffect(() => {
        if (!user?.id) return;
        AccountService.getAccountsByUser(user.id)
            .then(res => {
                const accs = res.data || [];
                if (accs.length > 0) setAccount(accs[0]);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [user]);

    const f = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

    const handleSubmit = async (e) => {
        e.preventDefault(); setError(''); setSubmitting(true);
        try {
            await PaymentService.processPayment({
                accountId:     account.accountId || account.id,
                amount:        parseFloat(form.amount),
                paymentMethod: form.paymentMethod,
                paymentType:   'INITIAL_PAYMENT',
                description:   form.description,
                userId:        user?.id,
            });
            // Redirect to dashboard after successful payment
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Payment failed. Please try again.');
        } finally { setSubmitting(false); }
    };

    const needsCard = form.paymentMethod === 'CREDIT_CARD' || form.paymentMethod === 'DEBIT_CARD';

    if (loading) return <><LockedNavbar /><LoadingSpinner full /></>;

    return (
        <div className="app-shell">
            <LockedNavbar />
            <div className="page-body" style={{ maxWidth: 580, margin: '0 auto' }}>

                {/* Progress steps */}
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
                    {[
                        { label: 'Account Created', done: true },
                        { label: 'PIN Set',         done: true },
                        { label: 'Initial Payment', done: false, active: true },
                        { label: 'Dashboard',       done: false },
                    ].map((step, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < 3 ? 1 : 0 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                <div style={{
                                    width: 28, height: 28, borderRadius: '50%',
                                    background: step.done ? 'var(--success)' : step.active ? 'var(--primary)' : '#e5e7eb',
                                    color: step.done || step.active ? '#fff' : '#9ca3af',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.75rem', fontWeight: 700,
                                }}>
                                    {step.done ? '✓' : i + 1}
                                </div>
                                <span style={{ fontSize: '0.68rem', color: step.active ? 'var(--primary)' : 'var(--text-muted)', fontWeight: step.active ? 700 : 400, whiteSpace: 'nowrap' }}>
                                    {step.label}
                                </span>
                            </div>
                            {i < 3 && <div style={{ flex: 1, height: 2, background: step.done ? 'var(--success)' : '#e5e7eb', marginBottom: 20 }} />}
                        </div>
                    ))}
                </div>

                <h1 style={{ textAlign: 'center', fontSize: '1.4rem', fontWeight: 800, marginBottom: 4 }}>
                    Complete Your Initial Payment
                </h1>
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 24 }}>
                    Activate your account by making your first deposit
                </p>

                {/* Dark account info banner */}
                {account && (
                    <div style={{ background: '#1f2937', color: '#fff', borderRadius: 10, padding: '16px 20px', marginBottom: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: '1.8rem' }}>💰</span>
                            <div>
                                <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginBottom: 2 }}>Account Information</div>
                                <div style={{ fontWeight: 700 }}>Account Number: {account.accountNumber}</div>
                                <div style={{ fontSize: '0.82rem', color: '#d1d5db' }}>Account Type: {account.accountType}</div>
                                <div style={{ fontSize: '0.82rem', color: '#d1d5db' }}>
                                    Current Balance: ₹{(account.balance || 0).toFixed(2)}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {error && <div className="error-banner">{error}</div>}

                <div className="card">
                    <div className="card-body">
                        <form onSubmit={handleSubmit}>

                            {/* Select account (readonly info) */}
                            <div className="form-group">
                                <label>Select Account <span className="req">*</span></label>
                                <select disabled style={{ background: '#f9fafb' }}>
                                    {account && (
                                        <option>
                                            {account.accountType} - {account.accountNumber} (Balance: ₹{(account.balance || 0).toFixed(2)})
                                        </option>
                                    )}
                                </select>
                            </div>

                            {/* Amount */}
                            <div className="form-group">
                                <label>Deposit Amount (₹) <span className="req">*</span></label>
                                <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                                    <span style={{ padding: '8px 12px', background: '#f3f4f6', borderRight: '1px solid var(--border)', fontWeight: 700 }}>₹</span>
                                    <input
                                        type="number" step="0.01" min="1" placeholder="0.00"
                                        value={form.amount}
                                        onChange={e => f('amount', e.target.value)}
                                        style={{ border: 'none', outline: 'none', padding: '8px 12px', flex: 1, fontSize: '0.875rem' }}
                                        required
                                    />
                                </div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Minimum ₹1.00</span>
                            </div>

                            {/* Payment Method */}
                            <div className="form-group">
                                <label>Payment Method</label>
                                <select value={form.paymentMethod} onChange={e => f('paymentMethod', e.target.value)}>
                                    {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                                </select>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    Select your preferred payment method to complete your initial deposit
                                </span>
                            </div>

                            {/* Description */}
                            <div className="form-group">
                                <label>Description</label>
                                <input type="text" value={form.description}
                                    onChange={e => f('description', e.target.value)} />
                            </div>

                            {/* Card fields — only for CREDIT/DEBIT */}
                            {needsCard && (
                                <>
                                    <div className="form-group">
                                        <label>Card Number <span className="req">*</span></label>
                                        <input type="text" placeholder="Enter card number"
                                            value={form.cardNumber}
                                            onChange={e => f('cardNumber', e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Card CVV <span className="req">*</span></label>
                                        <input type="password" placeholder="Enter 3-digit CVV"
                                            value={form.cardCvv}
                                            onChange={e => f('cardCvv', e.target.value)}
                                            maxLength={3} required />
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            Enter the 3-digit CVV found on the back of your card
                                        </span>
                                    </div>
                                </>
                            )}

                            <div style={{ display: 'flex', gap: 10 }}>
                                <button type="button" className="btn btn-secondary" style={{ flex: 1 }}
                                    onClick={() => navigate('/setup-pin')}>
                                    ← Back
                                </button>
                                <button type="submit" className="btn-primary"
                                    style={{ flex: 2, justifyContent: 'center', padding: '10px' }}
                                    disabled={submitting}>
                                    {submitting ? 'Processing...' : '→ Complete Payment'}
                                </button>
                            </div>
                        </form>

                        {/* Accepted methods */}
                        <div style={{ marginTop: 20, padding: '12px 16px', background: 'var(--bg)', borderRadius: 8, fontSize: '0.78rem' }}>
                            <strong>Payment Methods Accepted:</strong>
                            <div style={{ display: 'flex', gap: 16, marginTop: 6, color: 'var(--text-muted)' }}>
                                <span>💳 Credit/Debit Card</span>
                                <span>🏦 Bank Transfer</span>
                                <span>📱 Digital Wallet</span>
                            </div>
                            <p style={{ marginTop: 8, color: 'var(--text-muted)' }}>
                                Your payment will be processed securely. Once completed, you'll have full access to all features.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InitialPaymentPage;