import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountService from '../../api/accountService';
import PaymentService from '../../api/paymentService';
import TransactionService from '../../api/transactionService';
import UserService from '../../api/userService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';

const StatCard = ({ label, value, icon, color }) => (
    <div style={{
        background: '#fff', borderRadius: 10, border: '1px solid var(--border)',
        padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14,
    }}>
        <div style={{
            width: 44, height: 44, borderRadius: 10,
            background: color + '18', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0,
        }}>{icon}</div>
        <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color }}>{value}</div>
        </div>
    </div>
);

const BarChart = ({ data }) => {
    const max = Math.max(...data.map(d => d.value), 1);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 160, padding: '0 8px' }}>
            {data.map((d, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{d.value}</span>
                    <div style={{
                        width: '100%', height: `${(d.value / max) * 120}px`,
                        background: 'var(--primary)', borderRadius: '4px 4px 0 0', minHeight: 4, opacity: 0.8,
                    }} />
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{days[i]}</span>
                </div>
            ))}
        </div>
    );
};

const LineChart = ({ data, xKey = 'date', yKey = 'balance', yLabel = 'Balance' }) => {
    if (!data || data.length === 0) {
        return <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data</div>;
    }
    const max = Math.max(...data.map(d => d[yKey]));
    const min = Math.min(...data.map(d => d[yKey]));
    const range = max - min || 1;
    const width = 600;
    const height = 200;
    const padding = 40;
    const points = data.map((d, i) => {
        const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
        const y = height - padding - ((d[yKey] - min) / range) * (height - 2 * padding);
        return `${x},${y}`;
    }).join(' ');

    const ticks = [min, (min + max) / 2, max].map(v => ({
        val: v,
        y: height - padding - ((v - min) / range) * (height - 2 * padding),
    }));

    const labels = data.map((d, i) => {
        const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
        return { x, label: d[xKey] };
    });

    return (
        <div style={{ overflowX: 'auto' }}>
            <svg width={width} height={height} style={{ minWidth: width, display: 'block' }}>
                {/* grid lines */}
                {ticks.map((t, i) => (
                    <line key={i} x1={padding} y1={t.y} x2={width - padding} y2={t.y}
                          stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4 4" />
                ))}
                {/* Y axis labels */}
                {ticks.map((t, i) => (
                    <text key={i} x={8} y={t.y + 4} fontSize="10" fill="#6b7280" style={{ fontFamily: 'monospace' }}>
                        {yLabel === 'Balance' ? `₹${t.val.toFixed(0)}` : t.val.toFixed(0)}
                    </text>
                ))}
                {/* X axis line */}
                <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#9ca3af" strokeWidth="1" />
                {/* Y axis line */}
                <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#9ca3af" strokeWidth="1" />
                {/* data line */}
                <polyline fill="none" stroke="#1a56db" strokeWidth="2" points={points} />
                {/* data points */}
                {data.map((d, i) => {
                    const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
                    const y = height - padding - ((d[yKey] - min) / range) * (height - 2 * padding);
                    return (
                        <circle key={i} cx={x} cy={y} r="4" fill="#1a56db" stroke="#fff" strokeWidth="1">
                            <title>{d[xKey]}: {yKey === 'balance' ? '₹' : ''}{d[yKey].toFixed(0)}</title>
                        </circle>
                    );
                })}
                {/* X axis labels */}
                {labels.map((l, i) => (
                    <text key={i} x={l.x} y={height - padding + 14} fontSize="10" fill="#6b7280" textAnchor="middle">
                        {l.label}
                    </text>
                ))}
            </svg>
        </div>
    );
};

const DashboardPage = () => {
    const { user, isAdmin, isManager, isAccountHolder } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [stats, setStats]   = useState({ accounts: 0, transactions: 0, payments: 0, users: 0 });
    const [recentTx, setRecentTx] = useState([]);
    // Account Holder specific
    const [accounts, setAccounts]           = useState([]);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [recentPayments, setRecentPayments]   = useState([]);
    const [balanceHistory, setBalanceHistory] = useState([]);
    const [chartDateFrom, setChartDateFrom] = useState('');
    const [chartDateTo, setChartDateTo]     = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo,   setDateTo]   = useState('');

    const weeklyData = [
        { value: 45 }, { value: 52 }, { value: 33 }, { value: 62 },
        { value: 58 }, { value: 43 }, { value: 71 },
    ];

    const exportReport = () => {
        const rows = [['Dashboard Report', new Date().toLocaleString()]];
        rows.push([]);
        if (isAccountHolder) {
            rows.push(['Account', 'Type', 'Balance', 'Status']);
        } else {
            rows.push(['Metric', 'Value']);
            rows.push(['Total Accounts', stats.accounts]);
            rows.push(['Total Transactions', stats.transactions]);
            rows.push(['Total Payments', stats.payments]);
            rows.push(['Total Users', stats.users]);
        }
        const csv  = rows.map(r => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a'); a.href = url; a.download = 'dashboard-report.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    // ACCOUNT_HOLDER Exports
    const exportTransactions = async () => {
        try {
            const allTx = [];
            for (const acc of accounts) {
                const res = await TransactionService.getTransactionsByAccount(acc.accountId || acc.id);
                const txs = res.data?.content || res.data || [];
                txs.forEach(tx => allTx.push({ ...tx, accountNumber: acc.accountNumber, accountType: acc.accountType }));
            }
            const headers = ['Date', 'Account Number', 'Account Type', 'Type', 'Amount', 'Status', 'Description'];
            const rows = allTx.map(t => [
                t.createdAt ? new Date(t.createdAt).toLocaleString() : '',
                t.accountNumber || '',
                t.accountType || '',
                t.transactionType || '',
                t.amount || 0,
                t.status || '',
                t.description || '',
            ]);
            downloadCSV([headers, ...rows], 'transactions.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportPayments = async () => {
        try {
            const res = await PaymentService.getPaymentsByUser(user?.id);
            const payments = res.data?.content || res.data || [];
            const headers = ['Date', 'Account ID', 'Method', 'Amount', 'Status', 'Description'];
            const rows = payments.map(p => [
                p.createdAt ? new Date(p.createdAt).toLocaleString() : '',
                p.accountId || '',
                (p.paymentMethod || '').replace(/_/g, ' '),
                p.amount || 0,
                p.paymentStatus || p.status || '',
                p.description || '',
            ]);
            downloadCSV([headers, ...rows], 'payments.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportAccountStatement = async () => {
        try {
            const rows = [
                ['Account Statement', `Generated: ${new Date().toLocaleString()}`, '', ''],
                ['Account Number', 'Type', 'Balance', 'Status']
            ];
            accounts.forEach(acc => {
                rows.push([acc.accountNumber || '', acc.accountType || '', acc.balance || 0, acc.status || '']);
            });
            rows.push([]);
            rows.push(['Transactions included in this statement']);
            const allTx = [];
            for (const acc of accounts) {
                const res = await TransactionService.getTransactionsByAccount(acc.accountId || acc.id);
                const txs = res.data?.content || res.data || [];
                txs.forEach(tx => {
                    allTx.push([
                        tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '',
                        acc.accountNumber,
                        tx.transactionType || '',
                        tx.amount || 0,
                        tx.status || '',
                    ]);
                });
            }
            rows.push(['Date', 'Account', 'Type', 'Amount', 'Status']);
            allTx.forEach(r => rows.push(r));
            downloadCSV(rows, 'account_statement.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    // FINANCE_MANAGER Exports
    const exportCustomerAccounts = async () => {
        try {
            const res = await AccountService.getAllAccounts();
            const accountsData = res.data || [];
            const headers = ['Account ID', 'Account Number', 'Type', 'User ID', 'Balance', 'Currency', 'Status', 'PIN Generated', 'Created At'];
            const rows = accountsData.map(a => [
                a.accountId || a.id || '',
                a.accountNumber || '',
                a.accountType || '',
                a.userId || '',
                a.balance || 0,
                a.currency || 'INR',
                a.status || '',
                a.pinGenerated ? 'Yes' : 'No',
                a.createdAt ? new Date(a.createdAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'customer_accounts.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportPendingTransactions = async () => {
        try {
            const res = await TransactionService.getAllTransactions(0, 1000);
            const allTx = res.data?.content || res.data || [];
            const pending = allTx.filter(t => t.status === 'PENDING');
            const headers = ['ID', 'Account ID', 'Type', 'Amount', 'Status', 'Description', 'Created At'];
            const rows = pending.map(t => [
                t.id || '',
                t.accountId || '',
                t.transactionType || '',
                t.amount || 0,
                t.status || '',
                t.description || '',
                t.createdAt ? new Date(t.createdAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'pending_transactions.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportPaymentSummary = async () => {
        try {
            const res = await PaymentService.getAllPayments(0, 1000);
            const payments = res.data?.content || res.data || [];
            const headers = ['ID', 'Account ID', 'User ID', 'Amount', 'Method', 'Status', 'Description', 'Created At'];
            const rows = payments.map(p => [
                p.id || '',
                p.accountId || '',
                p.userId || '',
                p.amount || 0,
                (p.paymentMethod || '').replace(/_/g, ' '),
                p.paymentStatus || p.status || '',
                p.description || '',
                p.createdAt ? new Date(p.createdAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'payment_summary.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    // ADMIN Exports
    const exportRevenue = async () => {
        try {
            const [payRes, txRes] = await Promise.all([
                PaymentService.getAllPayments(0, 1000),
                TransactionService.getAllTransactions(0, 1000),
            ]);
            const payments = payRes.data?.content || payRes.data || [];
            const txs = txRes.data?.content || txRes.data || [];
            const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
            const totalTxVolume = txs.reduce((sum, t) => sum + (t.amount || 0), 0);
            const headers = ['Metric', 'Value'];
            const rows = [
                ['Total Payments', payments.length],
                ['Total Payment Amount', totalRevenue],
                ['Total Transactions', txs.length],
                ['Total Transaction Volume', totalTxVolume],
                ['Average Payment', payments.length ? totalRevenue / payments.length : 0],
                ['Average Transaction', txs.length ? totalTxVolume / txs.length : 0],
            ];
            downloadCSV([headers, ...rows], 'revenue_report.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportSystemAnalytics = async () => {
        try {
            const [accRes, txRes, payRes, usrRes] = await Promise.all([
                AccountService.getAllAccounts(),
                TransactionService.getAllTransactions(0, 1000),
                PaymentService.getAllPayments(0, 1000),
                UserService.getAllUsers(),
            ]);
            const accs = accRes.data || [];
            const txs = txRes.data?.content || txRes.data || [];
            const pays = payRes.data?.content || payRes.data || [];
            const users = usrRes.data || [];
            const headers = ['Metric', 'Value'];
            const rows = [
                ['Total Users', users.length],
                ['Active Users', users.filter(u => u.isActive).length],
                ['Total Accounts', accs.length],
                ['Active Accounts', accs.filter(a => a.status === 'ACTIVE').length],
                ['Total Transactions', txs.length],
                ['Total Payments', pays.length],
                ['Total Transaction Amount', txs.reduce((s, t) => s + (t.amount || 0), 0)],
                ['Total Payment Amount', pays.reduce((s, p) => s + (p.amount || 0), 0)],
                ['Export Date', new Date().toLocaleString()],
            ];
            downloadCSV([headers, ...rows], 'system_analytics.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportUsers = async () => {
        try {
            const res = await UserService.getAllUsers();
            const users = res.data || [];
            const headers = ['User ID', 'Username', 'First Name', 'Last Name', 'Email', 'Phone', 'Role', 'Active', 'Created At'];
            const rows = users.map(u => [
                u.id || '',
                u.username || '',
                u.firstName || '',
                u.lastName || '',
                u.email || '',
                u.phone || '',
                u.role || '',
                u.isActive ? 'Yes' : 'No',
                u.createdAt ? new Date(u.createdAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'users.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportTransactionAudit = async () => {
        try {
            const res = await TransactionService.getAllTransactions(0, 1000);
            const txs = res.data?.content || res.data || [];
            const headers = ['ID', 'Account ID', 'Type', 'Amount', 'Status', 'Description', 'Created At', 'Updated At'];
            const rows = txs.map(t => [
                t.id || '',
                t.accountId || '',
                t.transactionType || '',
                t.amount || 0,
                t.status || '',
                t.description || '',
                t.createdAt ? new Date(t.createdAt).toLocaleString() : '',
                t.updatedAt ? new Date(t.updatedAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'transaction_audit.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const exportPaymentsReport = async () => {
        try {
            const res = await PaymentService.getAllPayments(0, 1000);
            const payments = res.data?.content || res.data || [];
            const headers = ['ID', 'Account ID', 'User ID', 'Amount', 'Method', 'Status', 'Description', 'Created At'];
            const rows = payments.map(p => [
                p.id || '',
                p.accountId || '',
                p.userId || '',
                p.amount || 0,
                (p.paymentMethod || '').replace(/_/g, ' '),
                p.paymentStatus || p.status || '',
                p.description || '',
                p.createdAt ? new Date(p.createdAt).toLocaleString() : '',
            ]);
            downloadCSV([headers, ...rows], 'payments_report.csv');
        } catch (e) { console.error('Export failed', e); }
    };

    const downloadCSV = (rows, filename) => {
        const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
    };

    // Map dropdown values to export functions
    const exportFunctions = {
        // Common to all roles - Dashboard Summary Report
        report: exportReport,
        // Account Holder specific
        transactions: exportTransactions,
        payments: exportPayments,
        statement: exportAccountStatement,
        // Manager specific
        customerAccounts: exportCustomerAccounts,
        pendingTransactions: exportPendingTransactions,
        paymentSummary: exportPaymentSummary,
        // Admin specific
        revenue: exportRevenue,
        analytics: exportSystemAnalytics,
        users: exportUsers,
        audit: exportTransactionAudit,
        paymentsReport: exportPaymentsReport,
    };

     useEffect(() => { fetchData(); }, [user]);

     useEffect(() => {
         if (selectedAccount) {
             fetchBalanceHistory(selectedAccount.accountId || selectedAccount.id, chartDateFrom, chartDateTo);
         }
     }, [selectedAccount, chartDateFrom, chartDateTo]);

     const fetchData = async () => {
         setLoading(true);
         try {
             if (isAccountHolder) {
                 const [accRes, payRes] = await Promise.all([
                     AccountService.getAccountsByUser(user?.id),
                     PaymentService.getPaymentsByUser(user?.id),
                 ]);
                 const accs = accRes.data || [];
                 setAccounts(accs);
                 if (accs.length > 0) {
                     setSelectedAccount(accs[0]);
                     const txRes = await TransactionService.getTransactionsByAccount(accs[0].accountId || accs[0].id);
                     setRecentTx(txRes.data?.content || txRes.data || []);
                 }
                 setRecentPayments(payRes.data?.content || payRes.data || []);
              } else {
                  // Admin / Manager — load summaries
                  const [accRes, txRes, payRes, userRes] = await Promise.all([
                      AccountService.getAllAccounts(),
                      TransactionService.getAllTransactions(0, 50),
                      PaymentService.getAllPayments(0, 50),
                      UserService.getAllUsers(),
                  ]);
                  const accs  = accRes.data  || [];
                  const txs   = txRes.data?.content || txRes.data   || [];
                  const pays  = payRes.data?.content || payRes.data  || [];
                  const users = userRes.data || [];
                  setStats({
                      accounts:     accs.length,
                      transactions: txs.length,
                      payments:     pays.length,
                      users:        users.length,
                   });
                   setRecentTx(txs.slice(0, 5));
               }
         } catch (err) {
             console.error('Dashboard load error:', err);
         } finally {
             setLoading(false);
         }
     };

      const fetchBalanceHistory = useCallback(async (accountId, fromDate, toDate) => {
          try {
              const res = await TransactionService.getTransactionsByAccount(accountId);
              let txs = res.data?.content || res.data || [];
              // Filter by date range if provided
              if (fromDate || toDate) {
                  const from = fromDate ? new Date(fromDate) : null;
                  const to = toDate ? new Date(toDate) : null;
                  if (to) to.setHours(23, 59, 59, 999);
                  txs = txs.filter(tx => {
                      const d = new Date(tx.createdAt);
                      if (from && d < from) return false;
                      if (to && d > to) return false;
                      return true;
                  });
              }
              // Sort by date ascending
              txs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
              let running = 0;
              const history = txs.map(tx => {
                  const amt = tx.amount || 0;
                  // Match sign logic from transaction display: WITHDRAWAL and PAYMENT are negative; others positive
                  if (tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'PAYMENT') {
                      running -= amt;
                  } else {
                      running += amt;
                  }
                  const d = new Date(tx.createdAt);
                  const label = `${d.getMonth()+1}/${d.getDate()}`;
                  return { date: label, balance: Math.max(0, running) };
              });
              setBalanceHistory(history);
          } catch (e) {
              setBalanceHistory([]);
          }
      }, []);

    if (loading) return <LoadingSpinner full={true} />;

    /* ── Admin / Manager Dashboard ── */
    if (isAdmin || isManager) {
        return (
            <div>
                {/* Welcome banner */}
                <div style={{ marginBottom: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            <h1 className="page-title">Finance Dashboard</h1>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
                                Welcome back, {user?.firstName || user?.username} —
                                <span className={`navbar-role-badge role-${user?.role}`} style={{ marginLeft: 8, fontSize: '0.68rem' }}>
                                    {user?.role === 'FINANCE_MANAGER' ? 'FINANCE MANAGER' : 'ADMIN'}
                                </span>
                            </p>
                        </div>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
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
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Export</label>
                                <select 
                                    value="" 
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            const fn = exportFunctions[e.target.value];
                                            if (fn) fn();
                                            e.target.value = ''; // reset
                                        }
                                    }}
                                    style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem', minWidth: '180px' }}
                                >
                                    <option value="">Choose export...</option>
                                    <option value="report">📊 Dashboard Report</option>
                                    {isAccountHolder && (
                                        <>
                                            <option value="transactions">📄 Transaction History</option>
                                            <option value="payments">💳 Payment History</option>
                                            <option value="statement">📋 Account Statement</option>
                                        </>
                                    )}
                                    {(isAdmin || isManager) && (
                                        <>
                                            <option value="customerAccounts">🏦 Customer Accounts</option>
                                            <option value="pendingTransactions">⏳ Pending Transactions</option>
                                            <option value="paymentSummary">💳 Payment Summary</option>
                                        </>
                                    )}
                                    {isAdmin && (
                                        <>
                                            <option value="revenue">💰 Revenue Report</option>
                                            <option value="analytics">📈 System Analytics</option>
                                            <option value="users">👥 User Reports</option>
                                            <option value="audit">🔍 Transaction Audit</option>
                                            <option value="paymentsReport">🧾 Payments Report</option>
                                        </>
                                    )}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Summary stat cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                    <StatCard label="Total Accounts"     value={stats.accounts}     icon="🏦" color="#1a56db" />
                    <StatCard label="Total Transactions"  value={stats.transactions}  icon="↕"  color="#059669" />
                    <StatCard label="Total Payments"      value={stats.payments}      icon="💳" color="#7c3aed" />
                    <StatCard label="Total Users"         value={stats.users}         icon="👥" color="#d97706" />
                </div>

                {/* Chart + Recent Transactions side by side */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    <div className="card">
                        <div className="card-header">
                            <span className="card-title">Transaction Overview (Last 7 Days)</span>
                        </div>
                        <div className="card-body">
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12 }}>Daily Transactions</p>
                            <BarChart data={weeklyData} />
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header">
                            <span className="card-title">Recent Transactions</span>
                            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/transactions')}>View All</button>
                        </div>
                        <div style={{ padding: '0 4px' }}>
                            {recentTx.length === 0 ? (
                                <div className="empty-state" style={{ padding: '20px 0' }}>
                                    <p>No transactions yet</p>
                                </div>
                            ) : recentTx.map(tx => (
                                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{tx.transactionType}</div>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Account #{tx.accountId}</div>
                                    </div>
                                    <span style={{ fontWeight: 700, color: tx.transactionType === 'WITHDRAWAL' ? 'var(--danger)' : 'var(--success)', fontSize: '0.85rem' }}>
                                        {tx.transactionType === 'WITHDRAWAL' ? '-' : '+'}₹{tx.amount}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                   {/* Quick actions */}
                   <div className="card" style={{ marginTop: 20, padding: '16px 20px' }}>
                       <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: 12 }}>Quick Actions</div>
                       <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                           <button className="btn btn-primary btn-sm" onClick={() => navigate('/accounts')}>View Accounts</button>
                           <button className="btn btn-secondary btn-sm" onClick={() => navigate('/transactions')}>View Transactions</button>
                           <button className="btn btn-secondary btn-sm" onClick={() => navigate('/payments')}>View Payments</button>
                           {isAdmin && <button className="btn btn-secondary btn-sm" onClick={() => navigate('/users')}>Manage Users</button>}
                           <button className="btn btn-secondary btn-sm" onClick={() => navigate('/account-approval')}>Account Approval</button>
                       </div>
                    </div>
                </div>
            );
        }

    /* ── Account Holder Dashboard ── */
    const balance = selectedAccount?.balance ?? 0;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                    <h1 className="page-title">My Dashboard</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
                        Welcome back, {user?.firstName || user?.username}
                    </p>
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Export</label>
                        <select 
                            value="" 
                            onChange={(e) => {
                                if (e.target.value) {
                                    const fn = exportFunctions[e.target.value];
                                    if (fn) fn();
                                    e.target.value = '';
                                }
                            }}
                            style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 5, fontSize: '0.8rem', minWidth: '160px' }}
                        >
                            <option value="">Choose export...</option>
                            <option value="report">📊 Dashboard Report</option>
                            <option value="transactions">📄 Transaction History</option>
                            <option value="payments">💳 Payment History</option>
                            <option value="statement">📋 Account Statement</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Account summary KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 20 }}>
                <StatCard label="Total Accounts"  value={accounts.length}                                       icon="🏦" color="#1a56db" />
                <StatCard label="Active Accounts" value={accounts.filter(a => a.status === 'ACTIVE').length}    icon="✅" color="#059669" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20 }}>
                {/* Left — account list */}
                <div>
                    <h3 style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Your Accounts</h3>
                    {accounts.length === 0 ? (
                        <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            No accounts yet
                        </div>
                    ) : accounts.map(acc => (
                        <div
                            key={acc.id || acc.accountId}
                            className="card"
                            style={{
                                padding: '14px 16px', cursor: 'pointer', marginBottom: 10,
                                border: (selectedAccount?.accountId || selectedAccount?.id) === (acc.accountId || acc.id)
                                    ? '2px solid var(--primary)' : '1px solid var(--border)',
                            }}
                             onClick={async () => {
                                 setSelectedAccount(acc);
                                 try {
                                     const res = await TransactionService.getTransactionsByAccount(acc.accountId || acc.id);
                                     setRecentTx(res.data?.content || res.data || []);
                                     await fetchBalanceHistory(acc.accountId || acc.id, chartDateFrom, chartDateTo);
                                 } catch {}
                             }}
                        >
                            <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{acc.accountType}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{acc.accountNumber}</div>
                            <div style={{ fontWeight: 800, marginTop: 4, color: 'var(--primary)' }}>₹{(acc.balance || 0).toFixed(2)}</div>
                        </div>
                    ))}
                </div>

                {/* Right panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {/* Balance card */}
                    {selectedAccount && (
                        <div className="card" style={{ background: 'var(--primary)', color: '#fff', border: 'none' }}>
                            <div className="card-body">
                                <p style={{ fontSize: '0.78rem', opacity: 0.8, marginBottom: 4 }}>Current Balance — {selectedAccount.accountType}</p>
                                <div style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                                    ₹{balance.toFixed(2)}
                                </div>
                                <div style={{ fontSize: '0.72rem', opacity: 0.7, marginTop: 4 }}>Account · {selectedAccount.accountNumber}</div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                                    <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => navigate('/payments')}>Make Payment</button>
                                    <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => navigate('/transactions')}>New Transaction</button>
                                </div>
                        </div>
                     </div>
                 )}

                  {/* Balance Trend Chart */}
                  {selectedAccount && (
                      <div className="card" style={{ marginTop: 20 }}>
                          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                              <span className="card-title">Balance Trend — {selectedAccount.accountType}</span>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                      <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>From</label>
                                      <input type="date" value={chartDateFrom} onChange={e => setChartDateFrom(e.target.value)}
                                          style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.8rem' }} />
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                      <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>To</label>
                                      <input type="date" value={chartDateTo} onChange={e => setChartDateTo(e.target.value)}
                                          style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.8rem' }} />
                                  </div>
                                  <button className="btn btn-secondary btn-sm" style={{ marginBottom: '1px' }}
                                      onClick={() => { setChartDateFrom(''); setChartDateTo(''); }}>Reset</button>
                              </div>
                          </div>
                          <div className="card-body">
                              <LineChart data={balanceHistory} />
                          </div>
                      </div>
                  )}

                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                        {/* Recent Transactions */}
                        <div className="card">
                            <div className="card-header">
                                <span className="card-title">Recent Transactions</span>
                                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/transactions')}>See all</button>
                            </div>
                            <div>
                                {recentTx.length === 0 ? (
                                    <div className="empty-state" style={{ padding: '16px 0' }}><p>No transactions</p></div>
                                ) : recentTx.slice(0, 5).map(tx => (
                                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 16px', borderBottom: '1px solid var(--border)' }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{tx.transactionType}</div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{tx.description || '—'}</div>
                                        </div>
                                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: (tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'PAYMENT') ? 'var(--danger)' : 'var(--success)' }}>
                                            {(tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'PAYMENT') ? '-' : '+'}₹{tx.amount}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Recent Payments */}
                        <div className="card">
                            <div className="card-header">
                                <span className="card-title">Recent Payments</span>
                                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/payments')}>See all</button>
                            </div>
                            <div>
                                {recentPayments.length === 0 ? (
                                    <div className="empty-state" style={{ padding: '16px 0' }}><p>No payments</p></div>
                                ) : recentPayments.slice(0, 5).map(p => (
                                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 16px', borderBottom: '1px solid var(--border)' }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{p.paymentMethod?.replace(/_/g, ' ') || '—'}</div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.description || '—'}</div>
                                        </div>
                                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--danger)' }}>-₹{p.amount}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
