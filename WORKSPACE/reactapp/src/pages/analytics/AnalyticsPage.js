import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import PaymentService from '../../api/paymentService';
import TransactionService from '../../api/transactionService';
import UserService from '../../api/userService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';

const TX_STATUSES  = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];
const PAY_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'];

const KPI = ({ label, value, icon, color, sub }) => (
    <div style={{
        background: '#fff', borderRadius: 10, border: '1px solid var(--border)',
        padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14,
    }}>
        <div style={{ width: 48, height: 48, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', flexShrink: 0 }}>
            {icon}
        </div>
        <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2, textTransform: 'uppercase' }}>{label}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color }}>{value}</div>
            {sub && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
        </div>
    </div>
);

const AnalyticsPage = () => {
    const { isAdmin }    = useAuth();
    const navigate       = useNavigate();
    const [loading, setLoading] = useState(true);
    const [allData, setAllData] = useState({ accounts: [], transactions: [], payments: [], users: [] });
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo,   setDateTo]   = useState('');

    useEffect(() => {
        if (!isAdmin) { navigate('/dashboard'); return; }
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [accRes, txRes, payRes, usrRes] = await Promise.all([
                AccountService.getAllAccounts(),
                TransactionService.getAllTransactions(0, 1000),
                PaymentService.getAllPayments(0, 1000),
                UserService.getAllUsers(),
            ]);
            setAllData({
                accounts:     accRes.data || [],
                transactions: txRes.data?.content  || txRes.data  || [],
                payments:     payRes.data?.content || payRes.data  || [],
                users:        usrRes.data || [],
            });
        } catch (e) { console.error('Analytics fetch error', e); }
        finally { setLoading(false); }
    };

    const filterByDate = (list, key = 'createdAt') => {
        if (!dateFrom && !dateTo) return list;
        return list.filter(item => {
            const d = item[key] ? new Date(item[key]) : null;
            if (!d) return true;
            if (dateFrom && d < new Date(dateFrom)) return false;
            if (dateTo) { const end = new Date(dateTo); end.setHours(23,59,59,999); if (d > end) return false; }
            return true;
        });
    };

    const exportReport = () => {
        const txs  = filterByDate(allData.transactions);
        const pays = filterByDate(allData.payments);
        const rows = [
            ['System Analytics Report', new Date().toLocaleString()], [],
            ['Metric', 'Value'],
            ['Total Users',             allData.users.length],
            ['Active Users',            allData.users.filter(u => u.isActive).length],
            ['Total Accounts',          allData.accounts.length],
            ['Active Accounts',         allData.accounts.filter(a => a.status === 'ACTIVE').length],
            ['Transactions (filtered)', txs.length],
            ['Total Tx Amount',         txs.reduce((s,t) => s+(t.amount||0), 0).toFixed(2)],
            ['Payments (filtered)',      pays.length],
            ['Total Pay Amount',        pays.reduce((s,p) => s+(p.amount||0), 0).toFixed(2)],
        ];
        const csv  = rows.map(r => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a'); a.href = url; a.download = 'analytics-report.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    if (loading) return <LoadingSpinner full />;

    const txs  = filterByDate(allData.transactions);
    const pays = filterByDate(allData.payments);
    const accs = allData.accounts;
    const usrs = allData.users;

    const totalTxAmt  = txs.reduce((s,t)  => s+(t.amount||0),  0);
    const totalPayAmt = pays.reduce((s,p) => s+(p.amount||0),   0);
    const activeAccs  = accs.filter(a => a.status === 'ACTIVE').length;
    const activeUsrs  = usrs.filter(u => u.isActive).length;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">System Analytics</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 4 }}>System-wide metrics — Admin only</p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>From</label>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                            style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>To</label>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                            style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem' }} />
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setDateFrom(''); setDateTo(''); }}>Reset</button>
                    <button className="btn btn-secondary btn-sm" onClick={fetchAll}>🔄 Refresh</button>
                    <button className="btn btn-primary btn-sm" onClick={exportReport}>⬇ Export Report</button>
                </div>
            </div>

            {/* KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                <KPI label="Total Users"    value={usrs.length}  icon="👥" color="#1a56db" sub={`${activeUsrs} active`} />
                <KPI label="Total Accounts" value={accs.length}  icon="🏦" color="#059669" sub={`${activeAccs} active`} />
                <KPI label="Transactions"   value={txs.length}   icon="↕"  color="#7c3aed" sub={`₹${totalTxAmt.toFixed(0)} total`} />
                <KPI label="Payments"       value={pays.length}  icon="💳" color="#d97706" sub={`₹${totalPayAmt.toFixed(0)} total`} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Tx by Status */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Transactions by Status</span></div>
                    <div style={{ padding: '8px 16px' }}>
                        {TX_STATUSES.map(s => {
                            const count = txs.filter(t => t.status === s).length;
                            return (
                                <div key={s} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                                    <span>{s}</span>
                                    <strong style={{ color: count > 0 ? 'var(--primary)' : 'var(--text-muted)' }}>{count}</strong>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Pay by Status */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Payments by Status</span></div>
                    <div style={{ padding: '8px 16px' }}>
                        {PAY_STATUSES.map(s => {
                            const count = pays.filter(p => (p.paymentStatus || p.status) === s).length;
                            return (
                                <div key={s} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                                    <span>{s}</span>
                                    <strong style={{ color: count > 0 ? 'var(--primary)' : 'var(--text-muted)' }}>{count}</strong>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Users by Role */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Users by Role</span></div>
                    <div style={{ padding: '8px 16px' }}>
                        {['ADMIN','FINANCE_MANAGER','ACCOUNT_HOLDER'].map(r => {
                            const count = usrs.filter(u => u.role === r).length;
                            return (
                                <div key={r} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                                    <span>{r.replace(/_/g,' ')}</span>
                                    <strong style={{ color: count > 0 ? 'var(--primary)' : 'var(--text-muted)' }}>{count}</strong>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Account breakdown table */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-header"><span className="card-title">Accounts by Type &amp; Status</span></div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr><th>Type</th><th>Total</th><th>Active</th><th>Inactive</th><th>Suspended</th><th>Closed</th><th>Total Balance</th></tr>
                        </thead>
                        <tbody>
                            {['SAVINGS','CHECKING','CREDIT','INVESTMENT','CURRENT','BUSINESS'].map(type => {
                                const group = accs.filter(a => a.accountType === type);
                                if (group.length === 0) return null;
                                const bal = group.reduce((s,a) => s+(a.balance||0), 0);
                                return (
                                    <tr key={type}>
                                        <td style={{ fontWeight: 600 }}>{type}</td>
                                        <td>{group.length}</td>
                                        <td style={{ color: 'var(--success)' }}>{group.filter(a => a.status==='ACTIVE').length}</td>
                                        <td>{group.filter(a => a.status==='INACTIVE').length}</td>
                                        <td style={{ color: 'var(--warning)' }}>{group.filter(a => a.status==='SUSPENDED').length}</td>
                                        <td style={{ color: 'var(--danger)' }}>{group.filter(a => a.status==='CLOSED').length}</td>
                                        <td style={{ fontWeight: 700 }}>₹{bal.toFixed(2)}</td>
                                    </tr>
                                );
                            }).filter(Boolean)}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Revenue by method + Tx volume by type */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="card">
                    <div className="card-header"><span className="card-title">Revenue by Payment Method (Completed)</span></div>
                    <div style={{ padding: '8px 16px' }}>
                        {['CREDIT_CARD','DEBIT_CARD','BANK_TRANSFER','UPI','WALLET'].map(m => {
                            const grp   = pays.filter(p => p.paymentMethod === m && (p.paymentStatus||p.status) === 'COMPLETED');
                            const total = grp.reduce((s,p) => s+(p.amount||0), 0);
                            return (
                                <div key={m} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                                    <span>{m.replace(/_/g,' ')}</span>
                                    <strong>₹{total.toFixed(2)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({grp.length})</span></strong>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <div className="card">
                    <div className="card-header"><span className="card-title">Transaction Volume by Type</span></div>
                    <div style={{ padding: '8px 16px' }}>
                        {['DEPOSIT','WITHDRAWAL','TRANSFER','PAYMENT','REFUND'].map(t => {
                            const grp   = txs.filter(tx => tx.transactionType === t);
                            const total = grp.reduce((s,tx) => s+(tx.amount||0), 0);
                            return (
                                <div key={t} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                                    <span>{t}</span>
                                    <strong>₹{total.toFixed(2)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({grp.length})</span></strong>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsPage;
