import { useEffect, useState } from 'react';
import AccountService from '../../api/accountService';
import TransactionService from '../../api/transactionService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

const TX_STATUSES  = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];
const TX_TYPES_AH  = ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'];
const TX_TYPES_ALL = ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'PAYMENT', 'REFUND'];

const statusBadge = (s) => {
    const map = { COMPLETED: 'badge-completed', PENDING: 'badge-pending', FAILED: 'badge-failed', PROCESSING: 'badge-processing', CANCELLED: 'badge-cancelled' };
    return <span className={`badge ${map[s] || 'badge-pending'}`}>{s}</span>;
};

const typePill = (type) => {
    const colors = { DEPOSIT: '#057a55', WITHDRAWAL: '#c81e1e', TRANSFER: '#1a56db', PAYMENT: '#7c3aed', REFUND: '#0891b2' };
    return (
        <span style={{ background: '#f3f4f6', color: colors[type] || '#374151', padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
            {type}
        </span>
    );
};

const TransactionsPage = () => {
    const { user, isAdmin, isManager, isAccountHolder } = useAuth();
    const [loading,    setLoading]    = useState(true);
    const [transactions, setTransactions] = useState([]);
    const [accounts,   setAccounts]   = useState([]);
    const [selectedAccId, setSelectedAccId] = useState('');
    const [viewAll,    setViewAll]    = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [selectedTx, setSelectedTx] = useState(null);
    const [newStatus,  setNewStatus]  = useState('');
    const [form, setForm] = useState({ accountId: '', amount: '', transactionType: 'DEPOSIT', description: '', pin: '' });
    const [search,       setSearch]      = useState('');
    const [typeFilter,   setTypeFilter]  = useState('');
    const [statusFilter, setStatusFilter]= useState('');
    const [dateFrom,     setDateFrom]    = useState('');
    const [dateTo,       setDateTo]      = useState('');
    const [error,   setError]   = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => { init(); }, [user]);

    const init = async () => {
        setLoading(true);
        try {
            const accRes = isAccountHolder
                ? await AccountService.getAccountsByUser(user?.id)
                : await AccountService.getAllAccounts();
            const accs = accRes.data || [];
            setAccounts(accs);

            if (isAdmin || isManager) {
                await loadAllTx();
                setViewAll(true);
                if (accs.length > 0) {
                    setSelectedAccId(accs[0].id || accs[0].accountId);
                    setForm(f => ({ ...f, accountId: accs[0].id || accs[0].accountId }));
                }
            } else {
                if (accs.length > 0) {
                    const id = accs[0].id || accs[0].accountId;
                    setSelectedAccId(id);
                    setForm(f => ({ ...f, accountId: id }));
                    await loadTxByAccount(id);
                } else { setLoading(false); }
            }
        } catch { setLoading(false); }
    };

    const loadAllTx = async () => {
        setLoading(true);
        try {
            const res = await TransactionService.getAllTransactions(0, 500);
            setTransactions(res.data?.content || res.data || []);
        } catch { } finally { setLoading(false); }
    };

    const loadTxByAccount = async (accId) => {
        setLoading(true);
        try {
            const res = await TransactionService.getTransactionsByAccount(accId);
            setTransactions(res.data?.content || res.data || []);
        } catch { } finally { setLoading(false); }
    };

    const handleAccChange = (id) => {
        setSelectedAccId(id);
        setViewAll(false);
        loadTxByAccount(id);
    };

    const handleViewAll = () => { setViewAll(true); setSelectedAccId(''); loadAllTx(); };

    const handleCreate = async (e) => {
        e.preventDefault(); setError('');
        // PIN required for WITHDRAWAL and TRANSFER
        if ((form.transactionType === 'WITHDRAWAL' || form.transactionType === 'TRANSFER') && !/^\d{4,6}$/.test(form.pin)) {
            setError('PIN is required (4–6 digits) for withdrawals and transfers'); return;
        }
        try {
            await TransactionService.createTransaction({
                ...form, amount: parseFloat(form.amount), userId: user?.id,
                pin: form.pin || undefined,
            });
            setShowCreateModal(false);
            setSuccess('Transaction created!');
            setForm(f => ({ ...f, amount: '', description: '', pin: '' }));
            if (viewAll) loadAllTx(); else loadTxByAccount(selectedAccId);
        } catch (err) { setError(err.response?.data?.message || 'Transaction failed'); }
    };

    const openStatusModal = (tx) => { setSelectedTx(tx); setNewStatus(tx.status || 'PENDING'); setError(''); setShowStatusModal(true); };

    const handleUpdateStatus = async (e) => {
        e.preventDefault(); setError('');
        try {
            await TransactionService.updateTransactionStatus(selectedTx.id, newStatus);
            setShowStatusModal(false);
            setSuccess(`Transaction #${selectedTx.id} → ${newStatus}`);
            if (viewAll) loadAllTx(); else loadTxByAccount(selectedAccId);
        } catch (err) { setError(err.response?.data?.message || 'Status update failed'); }
    };

    const exportCSV = () => {
        const rows = [['ID','Account','Type','Amount','Status','Description','Date']];
        filtered.forEach(tx => rows.push([
            tx.id, tx.accountId, tx.transactionType, tx.amount, tx.status,
            tx.description || '',
            tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '',
        ]));
        const csv  = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a'); a.href = url; a.download = 'transactions.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    const filtered = transactions.filter(tx => {
        if (typeFilter   && tx.transactionType !== typeFilter) return false;
        if (statusFilter && tx.status !== statusFilter) return false;
        if (search && !tx.description?.toLowerCase().includes(search.toLowerCase())
            && !String(tx.accountId).includes(search) && !String(tx.id).includes(search)) return false;
        if (dateFrom && tx.createdAt && new Date(tx.createdAt) < new Date(dateFrom)) return false;
        if (dateTo && tx.createdAt) {
            const end = new Date(dateTo); end.setHours(23,59,59,999);
            if (new Date(tx.createdAt) > end) return false;
        }
        return true;
    });

    const needsPin = (type) => type === 'WITHDRAWAL' || type === 'TRANSFER';

    if (loading) return <LoadingSpinner full={true} />;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Transactions</h1>
                <div style={{ display: 'flex', gap: 8 }}>
                    {isAccountHolder && (
                        <button className="btn btn-primary btn-sm" onClick={() => { setError(''); setShowCreateModal(true); }}>
                            + New Transaction
                        </button>
                    )}
                    {(isAdmin || isManager) && (
                        <>
                            <button className="btn btn-primary btn-sm" onClick={() => { setError(''); setShowCreateModal(true); }}>
                                + Manual Transaction
                            </button>
                            <button className="btn btn-secondary btn-sm" onClick={exportCSV}>⬇ Export CSV</button>
                        </>
                    )}
                </div>
            </div>

            {error   && <div className="error-banner"   style={{ cursor: 'pointer' }} onClick={() => setError('')}>{error}</div>}
            {success && <div className="success-banner" style={{ cursor: 'pointer' }} onClick={() => setSuccess('')}>{success}</div>}

            {/* Account filter bar */}
            <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <label style={{ fontWeight: 600, fontSize: '0.82rem', whiteSpace: 'nowrap' }}>Filter by Account:</label>
                    {(isAdmin || isManager) && (
                        <button className={`btn btn-sm ${viewAll ? 'btn-primary' : 'btn-secondary'}`} onClick={handleViewAll}>
                            All Transactions
                        </button>
                    )}
                    <select
                        value={viewAll ? '' : selectedAccId}
                        onChange={e => e.target.value ? handleAccChange(e.target.value) : handleViewAll()}
                        style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', maxWidth: 400 }}
                    >
                        {(isAdmin || isManager) && <option value="">— All Accounts —</option>}
                        {accounts.map(a => (
                            <option key={a.id || a.accountId} value={a.id || a.accountId}>
                                {a.accountType} - {a.accountNumber} (₹{(a.balance || 0).toFixed(2)})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <span className="card-title">{viewAll ? 'All Transactions' : 'Account Transactions'}</span>
                    <div className="filters-row" style={{ margin: 0, flexWrap: 'wrap', gap: 8 }}>
                        <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ minWidth: 130 }} />
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                            <option value="">All Types</option>
                            {(isAccountHolder ? TX_TYPES_AH : TX_TYPES_ALL).map(t => <option key={t}>{t}</option>)}
                        </select>
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                            <option value="">All Status</option>
                            {TX_STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                            title="From date"
                            style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }} />
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                            title="To date"
                            style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }} />
                        <button className="btn btn-secondary btn-sm"
                            onClick={() => { setSearch(''); setTypeFilter(''); setStatusFilter(''); setDateFrom(''); setDateTo(''); }}>
                            Reset
                        </button>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {filtered.length} record{filtered.length !== 1 ? 's' : ''}
                        </span>
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">📋</div><p>No transactions found</p></div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    {(isAdmin || isManager) && <th>Account</th>}
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Description</th>
                                    <th>Date</th>
                                    {(isAdmin || isManager) && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(tx => (
                                    <tr key={tx.id}>
                                        <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>#{tx.id}</td>
                                        {(isAdmin || isManager) && <td style={{ fontSize: '0.78rem' }}>{tx.accountId}</td>}
                                        <td>{typePill(tx.transactionType)}</td>
                                        <td style={{ fontWeight: 700, color: (tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'PAYMENT') ? 'var(--danger)' : 'var(--success)' }}>
                                            {(tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'PAYMENT') ? '-' : '+'}₹{tx.amount}
                                        </td>
                                        <td>{statusBadge(tx.status)}</td>
                                        <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{tx.description || '—'}</td>
                                        <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : (tx.updatedAt ? new Date(tx.updatedAt).toLocaleString() : '—')}
                                        </td>
                                        {(isAdmin || isManager) && (
                                            <td>
                                                <button className="btn btn-secondary btn-sm" onClick={() => openStatusModal(tx)}>
                                                    Update Status
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Transaction Modal */}
            <Modal open={showCreateModal} title="New Transaction" onClose={() => { setShowCreateModal(false); setError(''); }}>
                <form onSubmit={handleCreate}>
                    {error && <div className="error-banner">{error}</div>}
                    <div className="form-group">
                        <label>Account <span className="req">*</span></label>
                        <select value={form.accountId} onChange={e => setForm(f => ({ ...f, accountId: e.target.value }))}>
                            {accounts.map(a => (
                                <option key={a.id || a.accountId} value={a.id || a.accountId}>
                                    {a.accountType} - {a.accountNumber}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Transaction Type <span className="req">*</span></label>
                        <select value={form.transactionType} onChange={e => setForm(f => ({ ...f, transactionType: e.target.value, pin: '' }))}>
                            {(isAccountHolder ? TX_TYPES_AH : TX_TYPES_ALL).map(t => <option key={t}>{t}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Amount (₹) <span className="req">*</span></label>
                        <input type="number" placeholder="0.00" value={form.amount}
                            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                            min="0.01" step="0.01" required />
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <input type="text" placeholder="Description" value={form.description}
                            onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    {/* PIN required for WITHDRAWAL / TRANSFER */}
                    {needsPin(form.transactionType) && (
                        <div className="form-group">
                            <label>Account PIN <span className="req">*</span></label>
                            <input
                                type="password"
                                placeholder="Enter your PIN (4–6 digits)"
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
                                PIN required for {form.transactionType.toLowerCase()}s.
                            </span>
                        </div>
                    )}
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                        <button type="submit" className="btn-primary">Submit</button>
                    </div>
                </form>
            </Modal>

            {/* Update Status Modal (Admin / Manager) */}
            <Modal open={showStatusModal} title="Update Transaction Status" onClose={() => { setShowStatusModal(false); setError(''); }}>
                {selectedTx && (
                    <form onSubmit={handleUpdateStatus}>
                        {error && <div className="error-banner">{error}</div>}
                        <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '12px 14px', marginBottom: 16, border: '1px solid var(--border)', fontSize: '0.82rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
                                <div><span style={{ color: 'var(--text-muted)' }}>Transaction ID</span><br /><strong>#{selectedTx.id}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Type</span><br /><strong>{selectedTx.transactionType}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Amount</span><br /><strong>₹{selectedTx.amount}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Current Status</span><br />{statusBadge(selectedTx.status)}</div>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>New Status <span className="req">*</span></label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {TX_STATUSES.map(s => {
                                    const colors = { COMPLETED: 'var(--success)', PENDING: 'var(--warning)', FAILED: 'var(--danger)', PROCESSING: 'var(--primary)', CANCELLED: '#6b7280' };
                                    const bgs    = { COMPLETED: '#ecfdf5', PENDING: '#fffbeb', FAILED: '#fef2f2', PROCESSING: 'var(--primary-light)', CANCELLED: '#f9fafb' };
                                    return (
                                        <label key={s} style={{
                                            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer',
                                            border: `2px solid ${newStatus === s ? (colors[s] || 'var(--primary)') : 'var(--border)'}`,
                                            borderRadius: 7, background: newStatus === s ? (bgs[s] || '#fff') : '#fff', transition: 'all .15s',
                                        }}>
                                            <input type="radio" name="status" value={s}
                                                checked={newStatus === s} onChange={() => setNewStatus(s)}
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
        </div>
    );
};

export default TransactionsPage;
