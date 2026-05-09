import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import PaymentService from '../../api/paymentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

const METHODS     = ['CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'UPI', 'WALLET'];
const PAY_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'];

const statusBadge = (s) => {
    const map = {
        COMPLETED:  'badge-completed',
        PENDING:    'badge-pending',
        FAILED:     'badge-failed',
        PROCESSING: 'badge-processing',
        REFUNDED:   'badge-refunded',
        CANCELLED:  'badge-cancelled',
    };
    return <span className={`badge ${map[s] || 'badge-pending'}`}>{s}</span>;
};

/* ── Receipt component (shown in modal) ── */
const Receipt = ({ payment, onClose }) => (
    <div style={{ fontFamily: 'monospace', fontSize: '0.88rem', padding: '8px 0' }}>
        <div style={{ textAlign: 'center', borderBottom: '2px dashed var(--border)', paddingBottom: 12, marginBottom: 12 }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>🏦 FinanceHub</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>Payment Receipt</div>
        </div>
        {[
            ['Receipt #',       payment.id],
            ['Account ID',      payment.accountId],
            ['Amount',          `₹${payment.amount}`],
            ['Method',          (payment.paymentMethod || '').replace(/_/g, ' ')],
            ['Status',          payment.paymentStatus || payment.status],
            ['Description',     payment.description || '—'],
            ['Date',            payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—'],
        ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px dotted var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                <span style={{ fontWeight: 700 }}>{v}</span>
            </div>
        ))}
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Thank you for using FinanceHub
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>🖨 Print</button>
            <button className="btn-primary btn-sm" onClick={onClose}>Close</button>
        </div>
    </div>
);

const PaymentsPage = () => {
    const { user, isAdmin, isManager, isAccountHolder } = useAuth();
    const navigate = useNavigate();

    const [payments,   setPayments]   = useState([]);
    const [accounts,   setAccounts]   = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [error,      setError]      = useState('');
    const [success,    setSuccess]    = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [pinBlocked, setPinBlocked] = useState(false);

    // Account Holder payment form
    const [form, setForm] = useState({
        accountId: '', amount: '', paymentMethod: 'CREDIT_CARD',
        pin: '', description: '',
    });

    // Filters (Admin/Manager)
    const [statusFilter, setStatusFilter] = useState('');
    const [methodFilter, setMethodFilter] = useState('');
    const [dateFrom,     setDateFrom]     = useState('');
    const [dateTo,       setDateTo]       = useState('');
    const [searchId,     setSearchId]     = useState('');

    // Admin/Manager modals
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [adminForm, setAdminForm] = useState({
        accountId: '', userId: '', amount: '', paymentMethod: 'CREDIT_CARD', description: '',
    });

    const [showUpdateModal, setShowUpdateModal] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState(null);
    const [updateForm, setUpdateForm] = useState({ paymentMethod: 'CREDIT_CARD', description: '' });

    const [showStatusModal, setShowStatusModal] = useState(false);
    const [newPayStatus,    setNewPayStatus]     = useState('PENDING');

    const [receiptPayment, setReceiptPayment] = useState(null);

    useEffect(() => { fetchData(); }, [user]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [payRes, accRes] = await Promise.all([
                isAccountHolder ? PaymentService.getPaymentsByUser(user?.id) : PaymentService.getAllPayments(0, 500),
                isAccountHolder ? AccountService.getAccountsByUser(user?.id)  : AccountService.getAllAccounts(),
            ]);
            const accs = accRes.data || [];
            setPayments(payRes.data?.content || payRes.data || []);
            setAccounts(accs);
            if (accs.length > 0) {
                const first   = accs[0];
                const firstId = first.accountId || first.id;
                setForm(f => ({ ...f, accountId: firstId }));
                setAdminForm(f => ({ ...f, accountId: firstId }));
                if (isAccountHolder && !first.pinGenerated) setPinBlocked(true);
            }
        } catch { }
        finally { setLoading(false); }
    };

    const handleAccountChange = (id) => {
        const acc = accounts.find(a => String(a.accountId || a.id) === String(id));
        setForm(f => ({ ...f, accountId: id }));
        if (isAccountHolder && acc && !acc.pinGenerated) setPinBlocked(true);
        else setPinBlocked(false);
    };

    // Account Holder: make a payment (includes PIN)
    const handleSubmit = async (e) => {
        e.preventDefault(); setError(''); setSuccess(''); setSubmitting(true);
        if (!form.pin || !/^\d{4,6}$/.test(form.pin)) {
            setError('PIN is required (4–6 digits)'); setSubmitting(false); return;
        }
        try {
            const res = await PaymentService.processPayment({
                accountId: form.accountId, amount: parseFloat(form.amount),
                paymentMethod: form.paymentMethod, paymentType: 'DEBIT',
                description: form.description, userId: user?.id, pin: form.pin,
            });
            setSuccess('Payment processed successfully!');
            // Show receipt automatically
            setReceiptPayment(res.data || { ...form, paymentStatus: 'COMPLETED', id: Date.now() });
            setForm(f => ({ ...f, amount: '', pin: '', description: '' }));
            fetchData();
        } catch (err) { setError(err.response?.data?.message || 'Payment failed'); }
        finally { setSubmitting(false); }
    };

    // Admin: create payment
    const handleAdminCreate = async (e) => {
        e.preventDefault(); setError('');
        try {
            await PaymentService.processPayment({
                accountId:     adminForm.accountId,
                userId:        adminForm.userId || user?.id,
                amount:        parseFloat(adminForm.amount),
                paymentMethod: adminForm.paymentMethod,
                description:   adminForm.description,
                paymentType:   'DEBIT',
            });
            setShowCreateModal(false);
            setSuccess('Payment created successfully!');
            fetchData();
        } catch (err) { setError(err.response?.data?.message || 'Create failed'); }
    };

    const openUpdateModal = (p) => {
        setSelectedPayment(p);
        setUpdateForm({ paymentMethod: p.paymentMethod || 'CREDIT_CARD', description: p.description || '' });
        setError('');
        setShowUpdateModal(true);
    };

    const handleUpdate = async (e) => {
        e.preventDefault(); setError('');
        try {
            await PaymentService.updatePayment(selectedPayment.id, {
                paymentMethod: updateForm.paymentMethod,
                description:   updateForm.description,
            });
            setShowUpdateModal(false);
            setSuccess(`Payment #${selectedPayment.id} updated!`);
            fetchData();
        } catch (err) { setError(err.response?.data?.message || 'Update failed'); }
    };

    const openStatusModal = (p) => {
        setSelectedPayment(p);
        setNewPayStatus(p.paymentStatus || p.status || 'PENDING');
        setError('');
        setShowStatusModal(true);
    };

    const handleUpdateStatus = async (e) => {
        e.preventDefault(); setError('');
        try {
            await PaymentService.updatePaymentStatus(selectedPayment.id, newPayStatus);
            setShowStatusModal(false);
            setSuccess(`Payment #${selectedPayment.id} status → ${newPayStatus}`);
            fetchData();
        } catch (err) { setError(err.response?.data?.message || 'Status update failed'); }
    };

    const applyFilters = (list) => list.filter(p => {
        const st  = p.paymentStatus || p.status || '';
        const mth = p.paymentMethod || '';
        if (statusFilter && st !== statusFilter) return false;
        if (methodFilter && mth !== methodFilter) return false;
        if (searchId && !String(p.id).includes(searchId) && !String(p.accountId).includes(searchId)) return false;
        if (dateFrom && p.createdAt && new Date(p.createdAt) < new Date(dateFrom)) return false;
        if (dateTo && p.createdAt) {
            const end = new Date(dateTo); end.setHours(23,59,59,999);
            if (new Date(p.createdAt) > end) return false;
        }
        return true;
    });

    const exportCSV = () => {
        const rows = [['ID','Account','User','Amount','Method','Status','Description','Date']];
        applyFilters(payments).forEach(p => rows.push([
            p.id, p.accountId, p.userId, p.amount,
            p.paymentMethod, p.paymentStatus || p.status,
            p.description || '', p.createdAt ? new Date(p.createdAt).toLocaleString() : '',
        ]));
        const csv  = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a'); a.href = url; a.download = 'payments.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    if (loading) return <LoadingSpinner full={true} />;

    /* ── Account Holder View ── */
    if (isAccountHolder) {
        const accPayments = payments;

        return (
            <div>
                <div className="page-header">
                    <h1 className="page-title">Payments</h1>
                </div>

                {error   && <div className="error-banner"   style={{ cursor: 'pointer' }} onClick={() => setError('')}>{error}</div>}
                {success && <div className="success-banner" style={{ cursor: 'pointer' }} onClick={() => setSuccess('')}>{success}</div>}

                {pinBlocked && (
                    <div style={{ background: '#fef2f2', border: '1px solid #f87171', borderRadius: 8, padding: '12px 18px', marginBottom: 16 }}>
                        <strong>PIN not set</strong> — Please set up your account PIN before making payments.
                        <button className="btn btn-sm btn-primary" style={{ marginLeft: 12 }} onClick={() => navigate('/accounts')}>Set PIN</button>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    {/* Make Payment form */}
                    <div className="card">
                        <div className="card-header"><span className="card-title">Make a Payment</span></div>
                        <div className="card-body">
                            <form onSubmit={handleSubmit}>
                                {/* Account */}
                                <div className="form-group">
                                    <label>Account <span className="req">*</span></label>
                                    <select value={form.accountId} onChange={e => handleAccountChange(e.target.value)} required>
                                        <option value="">— Select account —</option>
                                        {accounts.map(a => (
                                            <option key={a.accountId || a.id} value={a.accountId || a.id}>
                                                {a.accountType} — {a.accountNumber} (₹{(a.balance||0).toFixed(2)})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Amount */}
                                <div className="form-group">
                                    <label>Amount (₹) <span className="req">*</span></label>
                                    <input type="number" placeholder="0.00" step="0.01" min="1"
                                        value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
                                </div>

                                {/* Payment Method */}
                                <div className="form-group">
                                    <label>Payment Method <span className="req">*</span></label>
                                    <select value={form.paymentMethod} onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))}>
                                        {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                                    </select>
                                </div>

                                {/* Description */}
                                <div className="form-group">
                                    <label>Description</label>
                                    <input type="text" placeholder="What is this payment for?"
                                        value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                                </div>

                                {/* PIN verification */}
                                <div className="form-group">
                                    <label>Account PIN <span className="req">*</span></label>
                                    <input
                                        type="password" placeholder="Enter your PIN (4–6 digits)"
                                        value={form.pin}
                                        onChange={e => setForm(f => ({ ...f, pin: e.target.value }))}
                                        maxLength={6}
                                        style={{ textAlign: 'center', letterSpacing: '0.3em' }}
                                        onContextMenu={e => e.preventDefault()}
                                        onCopy={e => e.preventDefault()}
                                        onPaste={e => e.preventDefault()}
                                        required
                                    />
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                        PIN is required to verify your identity for this transaction.
                                    </span>
                                </div>

                                <button type="submit" className="btn-primary"
                                    style={{ width: '100%', justifyContent: 'center' }}
                                    disabled={submitting || pinBlocked}>
                                    {submitting ? 'Processing...' : 'Make Payment'}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Payment history */}
                    <div className="card">
                        <div className="card-header">
                            <span className="card-title">Payment History</span>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{accPayments.length} total</span>
                        </div>

                        {/* Filters */}
                        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                                style={{ flex: 1, padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }}>
                                <option value="">All Statuses</option>
                                {PAY_STATUSES.map(s => <option key={s}>{s}</option>)}
                            </select>
                            <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)}
                                style={{ flex: 1, padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }}>
                                <option value="">All Methods</option>
                                {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g,'  ')}</option>)}
                            </select>
                        </div>

                        {applyFilters(accPayments).length === 0 ? (
                            <div className="empty-state" style={{ padding: '20px 0' }}>
                                <div className="empty-state-icon">💳</div><p>No payments yet</p>
                            </div>
                        ) : (
                            <div style={{ overflowY: 'auto', maxHeight: 440 }}>
                                {applyFilters(accPayments).map(p => (
                                    <div key={p.id} style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.paymentMethod?.replace(/_/g, ' ') || '—'}</div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.description || '—'}</div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                                {p.createdAt ? new Date(p.createdAt).toLocaleString() : '—'}
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                                            <div style={{ fontWeight: 700, color: 'var(--danger)' }}>-₹{p.amount}</div>
                                            {statusBadge(p.paymentStatus || p.status)}
                                            <button className="btn btn-secondary" style={{ fontSize: '0.68rem', padding: '2px 8px' }}
                                                onClick={() => setReceiptPayment(p)}>Receipt</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Receipt Modal */}
                <Modal open={!!receiptPayment} title="Payment Receipt" onClose={() => setReceiptPayment(null)}>
                    {receiptPayment && <Receipt payment={receiptPayment} onClose={() => setReceiptPayment(null)} />}
                </Modal>
            </div>
        );
    }

    /* ── Admin / Manager: All Payments ── */
    const filteredPayments = applyFilters(payments);

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">All Payments</h1>
                <div style={{ display: 'flex', gap: 8 }}>
                    {isAdmin && (
                        <button className="btn-primary btn-sm" style={{ fontSize: '0.84rem', padding: '7px 14px' }}
                            onClick={() => { setError(''); setShowCreateModal(true); }}>
                            + Create Payment
                        </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={exportCSV}>⬇ Export CSV</button>
                    <button className="btn btn-secondary btn-sm" onClick={fetchData}>🔄 Refresh</button>
                </div>
            </div>

            {error   && <div className="error-banner"   style={{ cursor: 'pointer' }} onClick={() => setError('')}>{error}</div>}
            {success && <div className="success-banner" style={{ cursor: 'pointer' }} onClick={() => setSuccess('')}>{success}</div>}

            {/* Filter bar */}
            <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</label>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', minWidth: 140 }}>
                            <option value="">All Statuses</option>
                            {PAY_STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Method</label>
                        <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', minWidth: 150 }}>
                            <option value="">All Methods</option>
                            {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g,' ')}</option>)}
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Search ID</label>
                        <input type="text" placeholder="Payment/Account ID" value={searchId} onChange={e => setSearchId(e.target.value)}
                            style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', width: 150 }} />
                    </div>
                    <button className="btn btn-secondary btn-sm"
                        onClick={() => { setStatusFilter(''); setMethodFilter(''); setDateFrom(''); setDateTo(''); setSearchId(''); }}>
                        Reset
                    </button>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto', alignSelf: 'flex-end' }}>
                        {filteredPayments.length} of {payments.length} payments
                    </span>
                </div>
            </div>

            <div className="card">
                {filteredPayments.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">💳</div><p>No payments found</p></div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>ID</th><th>Account</th><th>User</th>
                                    <th>Amount</th><th>Method</th><th>Status</th>
                                    <th>Description</th><th>Date</th><th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPayments.map(p => (
                                    <tr key={p.id}>
                                        <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>#{p.id}</td>
                                        <td>{p.accountId}</td>
                                        <td>{p.userId}</td>
                                        <td style={{ fontWeight: 700 }}>₹{p.amount}</td>
                                        <td>
                                            <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: 12, fontSize: '0.72rem', fontWeight: 600 }}>
                                                {p.paymentMethod?.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                        <td>{statusBadge(p.paymentStatus || p.status)}</td>
                                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.description || '—'}</td>
                                        <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            {p.createdAt ? new Date(p.createdAt).toLocaleString() : '—'}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 5 }}>
                                                <button className="btn btn-secondary btn-sm" onClick={() => openUpdateModal(p)}>Edit</button>
                                                <button className="btn btn-secondary btn-sm" onClick={() => openStatusModal(p)}>Status</button>
                                                <button className="btn btn-secondary btn-sm" onClick={() => setReceiptPayment(p)}>🧾</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Admin Create Payment Modal */}
            <Modal open={showCreateModal} title="Create Payment" onClose={() => { setShowCreateModal(false); setError(''); }}>
                <form onSubmit={handleAdminCreate}>
                    {error && <div className="error-banner">{error}</div>}
                    <div className="form-group">
                        <label>Account <span className="req">*</span></label>
                        <select value={adminForm.accountId} onChange={e => setAdminForm(f => ({ ...f, accountId: e.target.value }))}>
                            <option value="">— Select account —</option>
                            {accounts.map(a => (
                                <option key={a.accountId || a.id} value={a.accountId || a.id}>
                                    {a.accountType} - {a.accountNumber}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>User ID <span className="req">*</span></label>
                        <input type="number" placeholder="User ID" value={adminForm.userId}
                            onChange={e => setAdminForm(f => ({ ...f, userId: e.target.value }))} />
                    </div>
                    <div className="form-group">
                        <label>Amount (₹) <span className="req">*</span></label>
                        <input type="number" placeholder="0.00" step="0.01" min="1" value={adminForm.amount}
                            onChange={e => setAdminForm(f => ({ ...f, amount: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label>Payment Method <span className="req">*</span></label>
                        <select value={adminForm.paymentMethod} onChange={e => setAdminForm(f => ({ ...f, paymentMethod: e.target.value }))}>
                            {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <input type="text" placeholder="Payment description" value={adminForm.description}
                            onChange={e => setAdminForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                        <button type="submit" className="btn-primary">Create Payment</button>
                    </div>
                </form>
            </Modal>

            {/* Update Payment Modal */}
            <Modal open={showUpdateModal} title="Edit Payment" onClose={() => { setShowUpdateModal(false); setError(''); }}>
                {selectedPayment && (
                    <form onSubmit={handleUpdate}>
                        {error && <div className="error-banner">{error}</div>}
                        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                            <strong>Payment #{selectedPayment.id}</strong> · ₹{selectedPayment.amount} · Account {selectedPayment.accountId}
                        </div>
                        <div className="form-group">
                            <label>Payment Method</label>
                            <select value={updateForm.paymentMethod} onChange={e => setUpdateForm(f => ({ ...f, paymentMethod: e.target.value }))}>
                                {METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Description</label>
                            <input type="text" value={updateForm.description}
                                onChange={e => setUpdateForm(f => ({ ...f, description: e.target.value }))} />
                        </div>
                        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowUpdateModal(false)}>Cancel</button>
                            <button type="submit" className="btn-primary">Save Changes</button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Update Payment Status Modal */}
            <Modal open={showStatusModal} title="Update Payment Status" onClose={() => { setShowStatusModal(false); setError(''); }}>
                {selectedPayment && (
                    <form onSubmit={handleUpdateStatus}>
                        {error && <div className="error-banner">{error}</div>}
                        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                            <strong>Payment #{selectedPayment.id}</strong> · ₹{selectedPayment.amount}
                            <span style={{ marginLeft: 10 }}>{statusBadge(selectedPayment.paymentStatus || selectedPayment.status)}</span>
                        </div>
                        <div className="form-group">
                            <label>New Status <span className="req">*</span></label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {PAY_STATUSES.map(s => {
                                    const colors = { COMPLETED: 'var(--success)', PENDING: 'var(--warning)', FAILED: 'var(--danger)', PROCESSING: '#7c3aed', REFUNDED: '#0891b2', CANCELLED: '#6b7280' };
                                    const bgs    = { COMPLETED: '#ecfdf5', PENDING: '#fffbeb', FAILED: '#fef2f2', PROCESSING: '#f5f3ff', REFUNDED: '#ecfeff', CANCELLED: '#f9fafb' };
                                    return (
                                        <label key={s} style={{
                                            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer',
                                            border: `2px solid ${newPayStatus === s ? (colors[s] || 'var(--primary)') : 'var(--border)'}`,
                                            borderRadius: 7, background: newPayStatus === s ? (bgs[s] || '#fff') : '#fff', transition: 'all .15s',
                                        }}>
                                            <input type="radio" name="payStatus" value={s}
                                                checked={newPayStatus === s} onChange={() => setNewPayStatus(s)}
                                                style={{ accentColor: colors[s], width: 15, height: 15, cursor: 'pointer' }} />
                                            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{s}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
                            <button type="submit" className="btn-primary">Update Status</button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Receipt Modal */}
            <Modal open={!!receiptPayment} title="Payment Receipt" onClose={() => setReceiptPayment(null)}>
                {receiptPayment && <Receipt payment={receiptPayment} onClose={() => setReceiptPayment(null)} />}
            </Modal>
        </div>
    );
};

export default PaymentsPage;
